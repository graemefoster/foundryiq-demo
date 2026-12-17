"""Set up Act 1 (Blob Skills Pipeline) and Act 2 (4 Vector Hyperparameter Benchmark Indexes).

Uses Azure AI Search REST API (2025-09-01) with keyless Entra ID authentication via DefaultAzureCredential.
"""
from __future__ import annotations

import hashlib
import os
import time
from pathlib import Path
from typing import Any

import requests
from azure.identity import DefaultAzureCredential, get_bearer_token_provider
from dotenv import load_dotenv
from openai import AzureOpenAI

ROOT = Path(__file__).resolve().parent.parent
load_dotenv(ROOT / ".env")

SEARCH_ENDPOINT = os.environ["AZURE_SEARCH_ENDPOINT"].rstrip("/")
AOAI_ENDPOINT = os.environ["AZURE_OPENAI_ENDPOINT"].rstrip("/")
EMBEDDING_DEPLOYMENT = os.environ.get("EMBEDDING_MODEL_DEPLOYMENT", "text-embedding-3-large")
EMBEDDING_DIMS = 3072

API_VERSION = "2025-09-01"
PRIMARY_INDEX = "contoso-policies-skills"
SKILLSET_NAME = "contoso-policies-skillset"

BENCHMARK_INDEXES = [
    "vec-exact-knn",
    "vec-hnsw-float32",
    "vec-hnsw-scalar",
    "vec-hnsw-binary",
]

credential = DefaultAzureCredential()
search_token_provider = get_bearer_token_provider(credential, "https://search.azure.com/.default")
aoai_token_provider = get_bearer_token_provider(credential, "https://cognitiveservices.azure.com/.default")


def search_request(method: str, path: str, body: dict[str, Any] | None = None, api_version: str = API_VERSION) -> dict[str, Any]:
    url = f"{SEARCH_ENDPOINT}{path}"
    sep = "&" if "?" in url else "?"
    url = f"{url}{sep}api-version={api_version}"
    headers = {
        "Authorization": f"Bearer {search_token_provider()}",
        "Content-Type": "application/json",
    }
    resp = requests.request(method, url, headers=headers, json=body, timeout=60)
    if not resp.ok:
        raise RuntimeError(f"Search {method} {path} failed ({resp.status_code}): {resp.text}")
    return resp.json() if resp.text.strip() else {}


def chunk_text(text: str, max_len: int = 900, overlap: int = 150) -> list[str]:
    cleaned = text.strip()
    if len(cleaned) <= max_len:
        return [cleaned]
    chunks: list[str] = []
    start = 0
    while start < len(cleaned):
        end = min(start + max_len, len(cleaned))
        if end < len(cleaned):
            split_at = max(cleaned.rfind("\n\n", start, end), cleaned.rfind(". ", start, end))
            if split_at > start + max_len // 2:
                end = split_at + 1
        chunk = cleaned[start:end].strip()
        if chunk:
            chunks.append(chunk)
        if end >= len(cleaned):
            break
        start = max(end - overlap, start + 1)
    return chunks


def build_embedded_chunks() -> list[dict[str, Any]]:
    policies_dir = ROOT / "data" / "policies"
    files = sorted(policies_dir.glob("*.txt"))
    if not files:
        raise RuntimeError(f"No policy files found in {policies_dir}. Run scripts/generate_corpus.py first.")

    raw_chunks: list[dict[str, Any]] = []
    for f in files:
        text = f.read_text(encoding="utf-8")
        first_line = text.splitlines()[0].strip() if text.splitlines() else f.stem
        parent_id = hashlib.sha1(f.name.encode()).hexdigest()[:16]
        for idx, c in enumerate(chunk_text(text, max_len=900, overlap=150)):
            raw_chunks.append({
                "chunk_id": f"{parent_id}_chunk_{idx:03d}",
                "parent_id": parent_id,
                "title": f"{f.name} — {first_line[:64]}",
                "chunk": c,
            })

    print(f"[1/4] Embedding {len(raw_chunks)} chunks across {len(files)} policy docs via '{EMBEDDING_DEPLOYMENT}' (3072d)...")
    client = AzureOpenAI(
        azure_endpoint=AOAI_ENDPOINT,
        azure_ad_token_provider=aoai_token_provider,
        api_version="2024-10-21",
    )

    for i in range(0, len(raw_chunks), 16):
        batch = raw_chunks[i : i + 16]
        resp = client.embeddings.create(
            model=EMBEDDING_DEPLOYMENT,
            input=[b["chunk"] for b in batch],
            dimensions=EMBEDDING_DIMS,
        )
        for item, emb in zip(batch, resp.data):
            item["text_vector"] = emb.embedding

    return raw_chunks


def build_index_schema(
    name: str,
    *,
    algorithm_kind: str,
    compression_kind: str | None = None,
    m: int = 4,
    ef_construction: int = 400,
    ef_search: int = 500,
    oversampling: float | None = None,
) -> dict[str, Any]:
    algo_name = f"algo-{algorithm_kind}"
    if algorithm_kind == "exhaustiveKnn":
        algorithm = {
            "name": algo_name,
            "kind": "exhaustiveKnn",
            "exhaustiveKnnParameters": {"metric": "cosine"},
        }
    else:
        algorithm = {
            "name": algo_name,
            "kind": "hnsw",
            "hnswParameters": {
                "metric": "cosine",
                "m": m,
                "efConstruction": ef_construction,
                "efSearch": ef_search,
            },
        }

    compressions: list[dict[str, Any]] = []
    profile: dict[str, Any] = {
        "name": "vec-profile",
        "algorithm": algo_name,
        "vectorizer": "aoai-vectorizer",
    }

    if compression_kind == "scalarQuantization":
        comp_name = "comp-scalar-int8"
        compressions.append({
            "name": comp_name,
            "kind": "scalarQuantization",
            "rescoringOptions": {
                "enableRescoring": True,
                "defaultOversampling": oversampling or 4.0,
                "rescoreStorageMethod": "preserveOriginals",
            },
            "scalarQuantizationParameters": {"quantizedDataType": "int8"},
        })
        profile["compression"] = comp_name
    elif compression_kind == "binaryQuantization":
        comp_name = "comp-binary-1bit"
        compressions.append({
            "name": comp_name,
            "kind": "binaryQuantization",
            "rescoringOptions": {
                "enableRescoring": True,
                "defaultOversampling": oversampling or 10.0,
                "rescoreStorageMethod": "preserveOriginals",
            },
        })
        profile["compression"] = comp_name

    return {
        "name": name,
        "fields": [
            {"name": "chunk_id", "type": "Edm.String", "key": True, "searchable": True, "filterable": True, "sortable": True, "analyzer": "keyword"},
            {"name": "parent_id", "type": "Edm.String", "searchable": False, "filterable": True},
            {"name": "title", "type": "Edm.String", "searchable": True, "filterable": True, "sortable": True},
            {"name": "chunk", "type": "Edm.String", "searchable": True},
            {
                "name": "text_vector",
                "type": "Collection(Edm.Single)",
                "searchable": True,
                "retrievable": True,
                "dimensions": EMBEDDING_DIMS,
                "vectorSearchProfile": "vec-profile",
            },
        ],
        "vectorSearch": {
            "algorithms": [algorithm],
            "compressions": compressions,
            "profiles": [profile],
            "vectorizers": [
                {
                    "name": "aoai-vectorizer",
                    "kind": "azureOpenAI",
                    "azureOpenAIParameters": {
                        "resourceUri": AOAI_ENDPOINT,
                        "deploymentId": EMBEDDING_DEPLOYMENT,
                        "modelName": EMBEDDING_DEPLOYMENT,
                    },
                }
            ],
        },
        "semantic": {
            "defaultConfiguration": "contoso-semantic",
            "configurations": [
                {
                    "name": "contoso-semantic",
                    "prioritizedFields": {
                        "titleField": {"fieldName": "title"},
                        "prioritizedContentFields": [{"fieldName": "chunk"}],
                    },
                }
            ],
        },
    }


def setup_skills_pipeline(chunks: list[dict[str, Any]]) -> None:
    print(f"[2/4] Creating primary index '{PRIMARY_INDEX}' and declarative Skillset '{SKILLSET_NAME}'...")
    primary_schema = build_index_schema(
        PRIMARY_INDEX,
        algorithm_kind="hnsw",
        compression_kind="scalarQuantization",
        m=4,
        ef_construction=400,
        ef_search=500,
        oversampling=4.0,
    )
    search_request("PUT", f"/indexes/{PRIMARY_INDEX}", primary_schema)

    skillset_def = {
        "name": SKILLSET_NAME,
        "description": "Contoso policy chunking + text-embedding-3-large skills pipeline",
        "skills": [
            {
                "@odata.type": "#Microsoft.Skills.Text.SplitSkill",
                "name": "chunk-policy-text",
                "description": "Split corporate policy documents into overlapping semantic chunks",
                "context": "/document",
                "defaultLanguageCode": "en",
                "textSplitMode": "pages",
                "maximumPageLength": 900,
                "pageOverlapLength": 150,
                "inputs": [{"name": "text", "source": "/document/content"}],
                "outputs": [{"name": "textItems", "targetName": "pages"}],
            },
            {
                "@odata.type": "#Microsoft.Skills.Text.AzureOpenAIEmbeddingSkill",
                "name": "embed-policy-chunks",
                "description": "Generate 3072-dim text-embedding-3-large vectors via Managed Identity",
                "context": "/document/pages/*",
                "resourceUri": AOAI_ENDPOINT,
                "deploymentId": EMBEDDING_DEPLOYMENT,
                "modelName": EMBEDDING_DEPLOYMENT,
                "dimensions": EMBEDDING_DIMS,
                "inputs": [{"name": "text", "source": "/document/pages/*"}],
                "outputs": [{"name": "embedding", "targetName": "text_vector"}],
            },
        ],
        "indexProjections": {
            "selectors": [
                {
                    "targetIndexName": PRIMARY_INDEX,
                    "parentKeyFieldName": "parent_id",
                    "sourceContext": "/document/pages/*",
                    "mappings": [
                        {"name": "chunk", "source": "/document/pages/*"},
                        {"name": "text_vector", "source": "/document/pages/*/text_vector"},
                        {"name": "title", "source": "/document/metadata_storage_name"},
                    ],
                }
            ],
            "parameters": {"projectionMode": "skipIndexingParentDocuments"},
        },
    }
    search_request("PUT", f"/skillsets/{SKILLSET_NAME}", skillset_def)

    actions = [{"@search.action": "mergeOrUpload", **c} for c in chunks]
    search_request("POST", f"/indexes/{PRIMARY_INDEX}/docs/index", {"value": actions})
    print(f"  Uploaded {len(actions)} projected chunks into '{PRIMARY_INDEX}'.")


def populate_benchmark_indexes(chunks: list[dict[str, Any]]) -> None:
    print("[3/4] Populating 4 Vector Hyperparameter Benchmark Indexes with identical chunks & embeddings...")
    configs = [
        ("vec-exact-knn", dict(algorithm_kind="exhaustiveKnn", compression_kind=None)),
        ("vec-hnsw-float32", dict(algorithm_kind="hnsw", compression_kind=None, m=4, ef_construction=400, ef_search=500)),
        ("vec-hnsw-scalar", dict(algorithm_kind="hnsw", compression_kind="scalarQuantization", m=4, ef_construction=400, ef_search=500, oversampling=4.0)),
        ("vec-hnsw-binary", dict(algorithm_kind="hnsw", compression_kind="binaryQuantization", m=4, ef_construction=400, ef_search=500, oversampling=10.0)),
    ]

    upload_actions = [{"@search.action": "mergeOrUpload", **c} for c in chunks]

    for idx_name, kwargs in configs:
        schema = build_index_schema(idx_name, **kwargs)
        search_request("PUT", f"/indexes/{idx_name}", schema)
        search_request("POST", f"/indexes/{idx_name}/docs/index", {"value": upload_actions})
        print(f"  Created & populated '{idx_name}' ({len(upload_actions)} chunks).")

    time.sleep(3)
    print("\n[4/4] === Vector Benchmark Index Stats ===")
    for idx_name, _ in configs:
        stats = search_request("GET", f"/indexes/{idx_name}/stats")
        print(
            f"  {idx_name:18s} | docs={stats.get('documentCount')} | "
            f"storage={stats.get('storageSize', 0):,} B | vectorMemory={stats.get('vectorIndexSize', 0):,} B"
        )


if __name__ == "__main__":
    embedded_chunks = build_embedded_chunks()
    setup_skills_pipeline(embedded_chunks)
    populate_benchmark_indexes(embedded_chunks)
    print("\nDone! Act 1 (Skills Pipeline) and Act 2 (4 Vector Benchmark Indexes) are ready.")
