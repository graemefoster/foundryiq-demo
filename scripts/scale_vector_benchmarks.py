"""Scale the 4 Vector Hyperparameter Benchmark Indexes to ~1,232 chunks
so Azure AI Search Scalar Quantization (int8) calibrates its histogram and shows
genuine ~4x memory reduction alongside Binary Quantization's ~28x reduction!
"""
from __future__ import annotations

import os
import time
from concurrent.futures import ThreadPoolExecutor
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

BENCHMARK_INDEXES = [
    "vec-exact-knn",
    "vec-hnsw-float32",
    "vec-hnsw-scalar",
    "vec-hnsw-binary",
]

credential = DefaultAzureCredential()
search_token_provider = get_bearer_token_provider(credential, "https://search.azure.com/.default")
aoai_token_provider = get_bearer_token_provider(credential, "https://cognitiveservices.azure.com/.default")

REGIONS = [
    "Sydney (AU)", "Melbourne (AU)", "Brisbane (AU)", "Auckland (NZ)",
    "Seattle (US)", "New York (US)", "Austin (US)", "San Francisco (US)",
    "London (UK)", "Dublin (IE)", "Amsterdam (NL)", "Munich (DE)",
    "Singapore (SG)", "Tokyo (JP)", "Toronto (CA)", "Zurich (CH)",
]
DEPARTMENTS = [
    "Engineering", "Finance & Treasury", "People & HR", "Information Security",
    "Legal & Compliance", "Workplace Operations", "Product Management", "Customer Success",
    "Sales Operations", "Procurement", "Data Platform", "Site Reliability",
]
TOPICS = [
    ("Quarterly Compliance Audit Checklist", "Mandatory evidence retention, access log review, quarterly attestation sign-off, and exception tracking procedures for regional controllers."),
    ("Regional Cloud Cost Allocation & Tagging", "FinOps chargeback tags, budget anomaly alerts at 80% forecast, reserved-instance commitments, and idle GPU reclamation rules."),
    ("Third-Party API Rate Limit & Security Standard", "OAuth 2.0 client credentials rotation, TLS 1.3 enforcement, mutual TLS for partner webhooks, and circuit-breaker retry policies."),
    ("Onboarding Hardware & Asset Return Protocol", "Laptop provisioning SLAs, Intune enrollment verification, YubiKey issuance, and offboarding courier retrieval within 5 business days."),
    ("Customer Data Residency & Backup Policy", "Regional storage pinning, 35-day point-in-time recovery, quarterly disaster-recovery failover drills, and encryption-at-rest key rotation."),
    ("Internal Knowledge Base Curation Standard", "Document freshness reviews every 180 days, owner attribution, Purview label verification, and deprecation banners for archived SOPs."),
    ("Accessibility & Inclusive Design Checklist", "WCAG 2.2 AA contrast ratios, keyboard navigation parity, screen-reader landmarks, and captioned internal town-hall recordings."),
]


def generate_synthetic_chunks(target_count: int = 1200) -> list[dict[str, Any]]:
    docs: list[dict[str, Any]] = []
    idx = 0
    for region in REGIONS:
        for dept in DEPARTMENTS:
            for topic_title, topic_desc in TOPICS:
                if len(docs) >= target_count:
                    return docs
                idx += 1
                doc_id = f"synth_chunk_{idx:04d}"
                docs.append({
                    "chunk_id": doc_id,
                    "parent_id": f"synth_parent_{idx:04d}",
                    "title": f"SOP-{idx:04d} | {dept} — {topic_title} ({region})",
                    "chunk": (
                        f"Contoso Regional Operating Procedure SOP-{idx:04d} for {dept} in {region}. "
                        f"Topic: {topic_title}. {topic_desc} "
                        f"Local compliance window: Q{(idx % 4) + 1} FY2027. "
                        f"Escalation contact: {dept.lower().replace(' ', '-')}-{region.split()[0].lower()}@contoso.com."
                    ),
                })
    return docs


def embed_batch(batch: list[dict[str, Any]]) -> list[dict[str, Any]]:
    client = AzureOpenAI(
        azure_endpoint=AOAI_ENDPOINT,
        azure_ad_token_provider=aoai_token_provider,
        api_version="2024-10-21",
    )
    resp = client.embeddings.create(
        model=EMBEDDING_DEPLOYMENT,
        input=[d["chunk"] for d in batch],
        dimensions=EMBEDDING_DIMS,
    )
    for item, emb in zip(batch, resp.data):
        item["text_vector"] = emb.embedding
    return batch


def upload_to_index(index_name: str, docs: list[dict[str, Any]]) -> None:
    headers = {
        "Authorization": f"Bearer {search_token_provider()}",
        "Content-Type": "application/json",
    }
    url = f"{SEARCH_ENDPOINT}/indexes/{index_name}/docs/index?api-version={API_VERSION}"
    for i in range(0, len(docs), 100):
        batch = [{"@search.action": "mergeOrUpload", **d} for d in docs[i : i + 100]]
        r = requests.post(url, headers=headers, json={"value": batch}, timeout=120)
        if not r.ok:
            raise RuntimeError(f"Upload to {index_name} failed ({r.status_code}): {r.text[:400]}")


def main() -> None:
    docs = generate_synthetic_chunks(1200)
    print(f"[1/3] Embedding {len(docs)} synthetic Contoso SOP chunks via '{EMBEDDING_DEPLOYMENT}' (3072d)...")
    batches = [docs[i : i + 50] for i in range(0, len(docs), 50)]
    t0 = time.perf_counter()
    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(embed_batch, batches))
    print(f"  Embedded {len(docs)} chunks in {time.perf_counter() - t0:.1f}s.")

    print("[2/3] Uploading 1,200 chunks to all 4 vector benchmark indexes...")
    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(lambda name: upload_to_index(name, docs), BENCHMARK_INDEXES))

    print("[3/3] Waiting 10s for HNSW & Scalar Quantization segment merge, then reading stats...")
    time.sleep(10)
    headers = {"Authorization": f"Bearer {search_token_provider()}"}
    for name in BENCHMARK_INDEXES:
        r = requests.get(f"{SEARCH_ENDPOINT}/indexes/{name}/stats?api-version={API_VERSION}", headers=headers, timeout=30)
        st = r.json()
        print(
            f"  {name:18s} | docs={st.get('documentCount'):4d} | "
            f"storage={st.get('storageSize', 0):10,d} B | vectorMemory={st.get('vectorIndexSize', 0):10,d} B"
        )


if __name__ == "__main__":
    main()
