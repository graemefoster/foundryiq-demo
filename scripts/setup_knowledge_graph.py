"""Create and verify the Foundry IQ Entity Graph Knowledge Source and Knowledge Base.

- Uses `2026-11-01-preview` REST API with keyless Entra ID auth
- Extracts entities & relationships from the 12 Contoso policy docs in the configured Azure Blob container
- Uses `gpt-5.6-luna` for graph extraction & natural-language GQL query planning
- Persists GRAPH_KS_NAME, GRAPH_KB_NAME, and GRAPH_INDEX_NAME into `.env`
"""
from __future__ import annotations

import json
import os
import time
from pathlib import Path
from typing import Any

import requests
from azure.identity import DefaultAzureCredential, get_bearer_token_provider
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parent.parent
ENV_PATH = ROOT / ".env"
load_dotenv(ENV_PATH)

SEARCH_ENDPOINT = os.environ["AZURE_SEARCH_ENDPOINT"].rstrip("/")
AOAI_ENDPOINT = os.environ["AZURE_OPENAI_ENDPOINT"].rstrip("/")
CHAT_MODEL = os.environ.get("AGENT_MODEL_DEPLOYMENT", "gpt-5.6-luna")
EMBEDDING_MODEL = os.environ.get("EMBEDDING_MODEL_DEPLOYMENT", "text-embedding-3-large")
STORAGE_ID = os.environ["AZURE_STORAGE_ACCOUNT_ID"]
CONTAINER_NAME = os.environ.get("AZURE_STORAGE_CONTAINER", "contoso-policies")

GRAPH_KS_NAME = "contoso-policy-graph-ks"
GRAPH_KB_NAME = "contoso-graph-kb"
API_VERSION = "2026-11-01-preview"

credential = DefaultAzureCredential()
search_token_provider = get_bearer_token_provider(credential, "https://search.azure.com/.default")


def search_req(method: str, path: str, body: dict[str, Any] | None = None) -> dict[str, Any]:
    url = f"{SEARCH_ENDPOINT}{path}{'&' if '?' in path else '?'}api-version={API_VERSION}"
    headers = {
        "Authorization": f"Bearer {search_token_provider()}",
        "Content-Type": "application/json",
    }
    resp = requests.request(method, url, headers=headers, json=body, timeout=90)
    if not resp.ok:
        raise RuntimeError(f"Search {method} {path} failed ({resp.status_code}): {resp.text}")
    return resp.json() if resp.text.strip() else {}


def upsert_env(updates: dict[str, str]) -> None:
    lines = ENV_PATH.read_text(encoding="utf-8").splitlines() if ENV_PATH.exists() else []
    existing_keys = set()
    new_lines: list[str] = []
    for line in lines:
        if "=" in line and not line.lstrip().startswith("#"):
            k = line.split("=", 1)[0].strip()
            if k in updates:
                new_lines.append(f"{k}={updates[k]}")
                existing_keys.add(k)
                continue
        new_lines.append(line)
    for k, v in updates.items():
        if k not in existing_keys:
            new_lines.append(f"{k}={v}")
    ENV_PATH.write_text("\n".join(new_lines) + "\n", encoding="utf-8")


def main() -> None:
    ontology_path = ROOT / "data" / "ontology.json"
    ontology_obj = json.loads(ontology_path.read_text(encoding="utf-8"))
    ontology_str = json.dumps(ontology_obj, separators=(",", ":"))

    print(f"[1/4] Creating graph-enabled Blob Knowledge Source '{GRAPH_KS_NAME}' (model: {CHAT_MODEL})...")
    ks_body = {
        "name": GRAPH_KS_NAME,
        "kind": "azureBlob",
        "description": (
            "Contoso corporate policy entity graph capturing Departments, Policies, "
            "Programs/Rules, Employee Roles, and Hub Locations and their multi-hop relationships."
        ),
        "resultsProcessing": "none",
        "azureBlobParameters": {
            "connectionString": f"ResourceId={STORAGE_ID}",
            "containerName": CONTAINER_NAME,
            "ingestionParameters": {
                "contentExtractionMode": "minimal",
                "disableImageVerbalization": True,
                "chatCompletionModel": {
                    "kind": "azureOpenAI",
                    "azureOpenAIParameters": {
                        "resourceUri": AOAI_ENDPOINT,
                        "deploymentId": CHAT_MODEL,
                        "modelName": CHAT_MODEL,
                    },
                },
                "embeddingModel": {
                    "kind": "azureOpenAI",
                    "azureOpenAIParameters": {
                        "resourceUri": AOAI_ENDPOINT,
                        "deploymentId": EMBEDDING_MODEL,
                        "modelName": EMBEDDING_MODEL,
                    },
                },
            },
            "graphExtraction": {
                "graphName": "contoso_policies",
                "pageDegreeOfParallelism": 2,
                "ontology": {
                    "kind": "inline",
                    "name": "contoso-policies-v1",
                    "value": ontology_str,
                },
            },
        },
    }
    search_req("PUT", f"/knowledgesources('{GRAPH_KS_NAME}')", ks_body)

    print("[2/4] Waiting for managed graphIndex provisioning & entity extraction to finish...")
    graph_index_name = None
    for attempt in range(60):
        ks_read = search_req("GET", f"/knowledgesources('{GRAPH_KS_NAME}')")
        created = (ks_read.get("azureBlobParameters") or {}).get("createdResources") or {}
        graph_index_name = created.get("graphIndex")

        status = search_req("GET", f"/knowledgesources('{GRAPH_KS_NAME}')/status")
        last_sync = status.get("lastSynchronizationState") or {}
        curr_sync = status.get("currentSynchronizationState") or {}
        stats = status.get("statistics") or {}
        print(
            f"  [{attempt+1:02d}] syncStatus={status.get('synchronizationStatus')} "
            f"graphIndex={graph_index_name} "
            f"processed={last_sync.get('itemsUpdatesProcessed')} failed={last_sync.get('itemsUpdatesFailed')} "
            f"inProgress={bool(curr_sync)}"
        )
        if graph_index_name and last_sync.get("endTime") and not curr_sync:
            if (last_sync.get("itemsUpdatesFailed") or 0) > 0:
                raise RuntimeError(f"Graph extraction had failures: {json.dumps(status, indent=2)}")
            print(f"  Graph extraction complete! stats={json.dumps(stats)}")
            break
        time.sleep(8)
    else:
        raise RuntimeError("Timed out waiting for Entity Graph extraction to finish.")

    print(f"[3/4] Creating Graph Knowledge Base '{GRAPH_KB_NAME}' (model: {CHAT_MODEL})...")
    kb_body = {
        "name": GRAPH_KB_NAME,
        "description": "Foundry IQ Entity Graph Knowledge Base for multi-hop Contoso policy traversal via GQL.",
        "knowledgeSources": [{"name": GRAPH_KS_NAME}],
        "models": [
            {
                "kind": "azureOpenAI",
                "azureOpenAIParameters": {
                    "resourceUri": AOAI_ENDPOINT,
                    "deploymentId": CHAT_MODEL,
                    "modelName": CHAT_MODEL,
                },
            }
        ],
        "retrievalReasoningEffort": {"kind": "low"},
        "outputMode": "extractiveData",
        "retrievalInstructions": (
            "Use graph_search for entity relationship and multi-hop questions across "
            "Departments, Policies, Programs/Rules, Roles, and Locations. Prefer graph "
            "traversal over plain text search whenever relationships are asked."
        ),
    }
    search_req("PUT", f"/knowledgebases('{GRAPH_KB_NAME}')", kb_body)

    upsert_env({
        "GRAPH_KS_NAME": GRAPH_KS_NAME,
        "GRAPH_KB_NAME": GRAPH_KB_NAME,
        "GRAPH_INDEX_NAME": graph_index_name,
    })
    print(f"  Saved GRAPH_INDEX_NAME={graph_index_name} to {ENV_PATH}")

    print("[4/4] Running smoke GQL query against managed graph index...")
    gql = "MATCH (a)-[r]->(b) RETURN a.name AS source, r.predicate AS predicate, b.name AS target LIMIT 15"
    gql_res = search_req("POST", f"/indexes('{graph_index_name}')/docs/search.graph", {"gql": gql, "includeStatistics": True})
    rows = gql_res.get("value", [])
    print(f"  Sample GQL returned {len(rows)} triples:")
    for row in rows[:8]:
        print(f"    ({row.get('source')}) --[{row.get('predicate')}]--> ({row.get('target')})")


if __name__ == "__main__":
    main()
