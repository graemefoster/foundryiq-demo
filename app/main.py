"""Foundry IQ 45-Minute Interactive Demo Server (FastAPI).

Exposes live endpoints for:
- Act 1: Skills pipeline definition, indexer status, and indexed chunks
- Act 2: Vector index hyperparameter comparison (exhaustiveKnn vs HNSW vs Scalar vs Binary)
- Act 3 & 4: Knowledge Sources & Knowledge Base agentic retrieval inspector
- Act 5: Two-User Security-Trimmed Foundry Prompt Agent (with per-user Entra tokens)
"""
from __future__ import annotations

import asyncio
import base64
import json
import os
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Any

import msal
import requests
from azure.ai.projects import AIProjectClient
from azure.identity import DefaultAzureCredential, get_bearer_token_provider
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

ROOT = Path(__file__).resolve().parent.parent
load_dotenv(ROOT / ".env")

TENANT_ID = os.environ.get("AZURE_TENANT_ID", "")
SUBSCRIPTION_ID = os.environ.get("AZURE_SUBSCRIPTION_ID", "")
RESOURCE_GROUP = os.environ.get("AZURE_RESOURCE_GROUP", "rg-foundryiq-demo")
SEARCH_NAME = os.environ.get("AZURE_SEARCH_SERVICE_NAME", "")
SEARCH_ENDPOINT = os.environ.get("AZURE_SEARCH_ENDPOINT", "").rstrip("/")
FOUNDRY_NAME = os.environ.get("AZURE_FOUNDRY_ACCOUNT_NAME", "")
PROJECT_NAME = os.environ.get("AZURE_FOUNDRY_PROJECT_NAME", "")
PROJECT_ENDPOINT = os.environ.get("AZURE_FOUNDRY_PROJECT_ENDPOINT", "").rstrip("/")

KB_NAME = os.environ.get("KNOWLEDGE_BASE_NAME", "contoso-enterprise-kb")
SEARCH_KS_NAME = os.environ.get("SEARCH_KS_NAME", "contoso-policies-ks")
SHAREPOINT_KS_NAME = os.environ.get("SHAREPOINT_KS_NAME", "contoso-sharepoint-remote-ks")
GRAPH_KS_NAME = os.environ.get("GRAPH_KS_NAME", "contoso-policy-graph-ks")
GRAPH_KB_NAME = os.environ.get("GRAPH_KB_NAME", "contoso-graph-kb")
GRAPH_INDEX_NAME = os.environ.get("GRAPH_INDEX_NAME", "")
AGENT_NAME = os.environ.get("PROMPT_AGENT_NAME", "contoso-enterprise-assistant")
AGENT_MODEL = os.environ.get("AGENT_MODEL_DEPLOYMENT", "gpt-5.6-luna")
KB_MODEL = os.environ.get("KB_MODEL_DEPLOYMENT", "gpt-5-mini")
EMBEDDING_MODEL = os.environ.get("EMBEDDING_MODEL_DEPLOYMENT", "text-embedding-3-large")

SEARCH_API = "2025-09-01"
SEARCH_PREVIEW_API = "2026-11-01-preview"
PRIMARY_INDEX = "contoso-policies-skills"
SKILLSET_NAME = "contoso-policies-skillset"
INDEXER_NAME = "contoso-policies-indexer"

BENCHMARK_INDEXES = [
    {"name": "vec-exact-knn", "label": "Exhaustive kNN (Exact Baseline)", "algo": "exhaustiveKnn", "compression": "None (float32)"},
    {"name": "vec-hnsw-float32", "label": "HNSW Uncompressed", "algo": "hnsw (m=4, efC=400, efS=500)", "compression": "None (float32)"},
    {"name": "vec-hnsw-scalar", "label": "HNSW + Scalar Quantization", "algo": "hnsw (m=4, efC=400, efS=500)", "compression": "Scalar int8 (up to 4x raw; ~2.8x w/ HNSW)"},
    {"name": "vec-hnsw-binary", "label": "HNSW + Binary Quantization", "algo": "hnsw (m=4, efC=400, efS=500)", "compression": "Binary 1-bit (~28x smaller)"},
]

# Azure CLI well-known public client ID — allows clean per-user Device Code login for https://search.azure.com/user_impersonation
AZURE_CLI_CLIENT_ID = "04b07795-8ddb-461a-bbee-02f9e1bf7b46"
SEARCH_SCOPES = ["https://search.azure.com/user_impersonation"]

credential = DefaultAzureCredential()
search_token_provider = get_bearer_token_provider(credential, "https://search.azure.com/.default")
executor = ThreadPoolExecutor(max_workers=8)

# In-memory per-user token store for the 2-user finale (slots "userA" and "userB")
USER_SESSIONS: dict[str, dict[str, Any]] = {
    "userA": {"status": "signed_out", "upn": None, "name": None, "token": None, "device_flow": None},
    "userB": {"status": "signed_out", "upn": None, "name": None, "token": None, "device_flow": None},
}

app = FastAPI(title="Foundry IQ Live Demo")
app.mount("/static", StaticFiles(directory=str(ROOT / "app" / "static")), name="static")


def decode_jwt_claims(token: str) -> dict[str, Any]:
    try:
        parts = token.split(".")
        if len(parts) < 2:
            return {}
        payload = parts[1] + "=" * (-len(parts[1]) % 4)
        return json.loads(base64.urlsafe_b64decode(payload).decode("utf-8"))
    except Exception:
        return {}


def search_req(
    method: str,
    path: str,
    *,
    body: dict[str, Any] | None = None,
    api_version: str = SEARCH_API,
    extra_headers: dict[str, str] | None = None,
    bearer_token: str | None = None,
) -> dict[str, Any]:
    url = f"{SEARCH_ENDPOINT}{path}"
    sep = "&" if "?" in url else "?"
    url = f"{url}{sep}api-version={api_version}"
    token = bearer_token or search_token_provider()
    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json",
    }
    if extra_headers:
        headers.update(extra_headers)
    resp = requests.request(method, url, headers=headers, json=body, timeout=90)
    if not resp.ok:
        raise HTTPException(status_code=resp.status_code, detail=f"Search {method} {path}: {resp.text}")
    return resp.json() if resp.text.strip() else {}


@app.get("/")
def root() -> FileResponse:
    return FileResponse(ROOT / "app" / "static" / "index.html")


@app.get("/api/config")
def get_config() -> dict[str, Any]:
    search_base = (
        f"https://portal.azure.com/#@{TENANT_ID}/resource/subscriptions/{SUBSCRIPTION_ID}"
        f"/resourceGroups/{RESOURCE_GROUP}/providers/Microsoft.Search/searchServices/{SEARCH_NAME}"
    )
    rg_url = (
        f"https://portal.azure.com/#@{TENANT_ID}/resource/subscriptions/{SUBSCRIPTION_ID}"
        f"/resourceGroups/{RESOURCE_GROUP}/overview"
    )
    foundry_arm_url = (
        f"https://portal.azure.com/#@{TENANT_ID}/resource/subscriptions/{SUBSCRIPTION_ID}"
        f"/resourceGroups/{RESOURCE_GROUP}/providers/Microsoft.CognitiveServices/accounts/{FOUNDRY_NAME}/overview"
    )
    return {
        "tenantId": TENANT_ID,
        "subscriptionId": SUBSCRIPTION_ID,
        "resourceGroup": RESOURCE_GROUP,
        "searchServiceName": SEARCH_NAME,
        "searchEndpoint": SEARCH_ENDPOINT,
        "foundryAccountName": FOUNDRY_NAME,
        "foundryProjectName": PROJECT_NAME,
        "foundryProjectEndpoint": PROJECT_ENDPOINT,
        "knowledgeBaseName": KB_NAME,
        "graphKnowledgeBaseName": GRAPH_KB_NAME,
        "graphIndexName": GRAPH_INDEX_NAME or _RESOLVED_GRAPH_INDEX or "",
        "searchKnowledgeSource": SEARCH_KS_NAME,
        "sharepointKnowledgeSource": SHAREPOINT_KS_NAME,
        "promptAgentName": AGENT_NAME,
        "agentModel": AGENT_MODEL,
        "kbModel": KB_MODEL,
        "embeddingModel": EMBEDDING_MODEL,
        "portalUrls": {
            "search": f"{search_base}/overview",
            "searchIndexes": f"{search_base}/indexes",
            "searchIndexers": f"{search_base}/indexers",
            "searchSkillsets": f"{search_base}/skillsets",
            "searchDataSources": f"{search_base}/datasources",
            "resourceGroup": rg_url,
            "foundryResource": foundry_arm_url,
            "foundry": f"https://ai.azure.com/?tid={TENANT_ID}",
        },
    }


# ---------------------------------------------------------------------------
# ACT 1: Skills Pipeline & Chunks
# ---------------------------------------------------------------------------
@app.get("/api/skills/overview")
def skills_overview() -> dict[str, Any]:
    skillset = search_req("GET", f"/skillsets/{SKILLSET_NAME}")
    try:
        indexer_status = search_req("GET", f"/indexers/{INDEXER_NAME}/status")
    except HTTPException:
        indexer_status = {"lastResult": {"status": "ready (push-projected)", "itemsProcessed": 12}}
    index_stats = search_req("GET", f"/indexes/{PRIMARY_INDEX}/stats")
    chunks_resp = search_req(
        "POST",
        f"/indexes/{PRIMARY_INDEX}/docs/search",
        body={"search": "*", "top": 24, "select": "chunk_id,parent_id,title,chunk", "orderby": "title asc"},
    )
    return {
        "skillset": skillset,
        "indexerStatus": indexer_status,
        "indexStats": index_stats,
        "sampleChunks": chunks_resp.get("value", []),
    }


# ---------------------------------------------------------------------------
# ACT 2: Vector Index Hyperparameters Lab
# ---------------------------------------------------------------------------
@app.get("/api/vectors/stats")
def vectors_stats() -> dict[str, Any]:
    rows = []
    baseline_vec_bytes = 0
    for meta in BENCHMARK_INDEXES:
        stats = search_req("GET", f"/indexes/{meta['name']}/stats")
        vec_bytes = stats.get("vectorIndexSize", 0)
        if meta["name"] == "vec-hnsw-float32":
            baseline_vec_bytes = vec_bytes
        rows.append({
            **meta,
            "documentCount": stats.get("documentCount", 0),
            "storageSize": stats.get("storageSize", 0),
            "vectorIndexSize": vec_bytes,
        })
    for row in rows:
        if baseline_vec_bytes > 0:
            row["vectorPctOfFloat32"] = round((row["vectorIndexSize"] / baseline_vec_bytes) * 100.0, 1)
        else:
            row["vectorPctOfFloat32"] = None
    return {"indexes": rows}


class VectorCompareRequest(BaseModel):
    query: str = Field(..., min_length=2)
    k: int = Field(default=5, ge=1, le=20)
    oversampling: float = Field(default=4.0, ge=1.0, le=20.0)
    useHybrid: bool = Field(default=False)


def _query_one_vector_index(meta: dict[str, str], req: VectorCompareRequest) -> dict[str, Any]:
    vq: dict[str, Any] = {
        "kind": "text",
        "text": req.query,
        "fields": "text_vector",
        "k": req.k,
    }
    if meta["name"] in ("vec-hnsw-scalar", "vec-hnsw-binary"):
        vq["oversampling"] = req.oversampling
    if meta["name"] == "vec-exact-knn":
        vq["exhaustive"] = True

    body: dict[str, Any] = {
        "top": req.k,
        "select": "chunk_id,title,chunk",
        "vectorQueries": [vq],
    }
    if req.useHybrid:
        body["search"] = req.query

    t0 = time.perf_counter()
    resp = search_req("POST", f"/indexes/{meta['name']}/docs/search", body=body)
    latency_ms = round((time.perf_counter() - t0) * 1000.0, 1)

    hits = [
        {
            "chunk_id": doc["chunk_id"],
            "title": doc.get("title", ""),
            "score": round(float(doc.get("@search.score", 0.0)), 4),
            "snippet": (doc.get("chunk", "")[:220] + "...") if len(doc.get("chunk", "")) > 220 else doc.get("chunk", ""),
        }
        for doc in resp.get("value", [])
    ]
    return {
        **meta,
        "latencyMs": latency_ms,
        "hits": hits,
    }


@app.post("/api/vectors/compare")
async def vectors_compare(req: VectorCompareRequest) -> dict[str, Any]:
    loop = asyncio.get_running_loop()
    tasks = [
        loop.run_in_executor(executor, _query_one_vector_index, meta, req)
        for meta in BENCHMARK_INDEXES
    ]
    results = await asyncio.gather(*tasks)

    # Compute Recall@K against exhaustiveKnn exact baseline
    exact_ids = {h["chunk_id"] for h in results[0]["hits"]}
    for res in results:
        ids = {h["chunk_id"] for h in res["hits"]}
        if exact_ids:
            res["recallAtK"] = round(len(ids & exact_ids) / len(exact_ids) * 100.0, 1)
        else:
            res["recallAtK"] = 100.0

    return {
        "query": req.query,
        "k": req.k,
        "oversampling": req.oversampling,
        "useHybrid": req.useHybrid,
        "results": results,
        "azureCall": {
            "method": "POST",
            "url": f"{SEARCH_ENDPOINT}/indexes/vec-hnsw-binary/docs/search?api-version={SEARCH_API}",
            "headers": {"Authorization": "Bearer <entra-token>", "Content-Type": "application/json"},
            "body": {
                "top": req.k,
                "select": "chunk_id,title,chunk",
                **({"search": req.query} if req.useHybrid else {}),
                "vectorQueries": [{
                    "kind": "text",
                    "text": req.query,
                    "fields": "text_vector",
                    "k": req.k,
                    "oversampling": req.oversampling,
                }],
            },
        },
    }


# ---------------------------------------------------------------------------
# ACT 3 & 4: Knowledge Sources & Knowledge Base Inspector
# ---------------------------------------------------------------------------
@app.get("/api/kb/overview")
def kb_overview() -> dict[str, Any]:
    kb = search_req("GET", f"/knowledgebases/{KB_NAME}", api_version=SEARCH_PREVIEW_API)
    ks_list = []
    for ks_name in (SEARCH_KS_NAME, SHAREPOINT_KS_NAME):
        try:
            ks_list.append(search_req("GET", f"/knowledgesources/{ks_name}", api_version=SEARCH_PREVIEW_API))
        except HTTPException as exc:
            ks_list.append({"name": ks_name, "error": exc.detail})
    return {"knowledgeBase": kb, "knowledgeSources": ks_list}


class KBRetrieveRequest(BaseModel):
    query: str = Field(..., min_length=2)
    reasoningEffort: str = Field(default="low", pattern="^(minimal|low|medium)$")
    includeSearchIndex: bool = True
    includeSharePoint: bool = True
    userSlot: str = Field(default="default", pattern="^(default|userA|userB)$")


@app.post("/api/kb/retrieve")
def kb_retrieve(req: KBRetrieveRequest) -> dict[str, Any]:
    ks_params: list[dict[str, Any]] = []
    if req.includeSearchIndex:
        ks_params.append({
            "knowledgeSourceName": SEARCH_KS_NAME,
            "kind": "searchIndex",
            "includeReferences": True,
            "includeReferenceSourceData": True,
        })
    if req.includeSharePoint:
        ks_params.append({
            "knowledgeSourceName": SHAREPOINT_KS_NAME,
            "kind": "remoteSharePoint",
            "includeReferences": True,
            "includeReferenceSourceData": True,
        })
    if not ks_params:
        raise HTTPException(status_code=400, detail="Select at least one knowledge source.")

    # Resolve per-user token for x-ms-query-source-authorization
    user_token: str | None = None
    if req.userSlot in ("userA", "userB"):
        user_token = USER_SESSIONS[req.userSlot].get("token")
        if not user_token:
            raise HTTPException(status_code=400, detail=f"{req.userSlot} is not signed in yet.")
    else:
        user_token = search_token_provider()

    body = {
        "messages": [
            {"role": "user", "content": [{"type": "text", "text": req.query}]}
        ],
        "retrievalReasoningEffort": {"kind": req.reasoningEffort},
        "includeActivity": True,
        "knowledgeSourceParams": ks_params,
    }

    t0 = time.perf_counter()
    resp = search_req(
        "POST",
        f"/knowledgebases/{KB_NAME}/retrieve",
        body=body,
        api_version=SEARCH_PREVIEW_API,
        extra_headers={"x-ms-query-source-authorization": user_token},
    )
    latency_ms = round((time.perf_counter() - t0) * 1000.0, 1)
    return {
        "latencyMs": latency_ms,
        "raw": resp,
        "azureCall": {
            "method": "POST",
            "url": f"{SEARCH_ENDPOINT}/knowledgebases/{KB_NAME}/retrieve?api-version={SEARCH_PREVIEW_API}",
            "headers": {
                "Authorization": "Bearer <entra-token>",
                "x-ms-query-source-authorization": f"<{req.userSlot}-entra-jwt>",
                "Content-Type": "application/json",
            },
            "body": body,
        },
    }


# ---------------------------------------------------------------------------
# ACT 5: Two-User Entra Sign-in & Foundry Prompt Agent Finale
# ---------------------------------------------------------------------------
def _public_user_state(slot: str) -> dict[str, Any]:
    s = USER_SESSIONS[slot]
    flow = s.get("device_flow") or {}
    return {
        "slot": slot,
        "status": s["status"],
        "upn": s.get("upn"),
        "name": s.get("name"),
        "verificationUri": flow.get("verification_uri"),
        "userCode": flow.get("user_code"),
        "message": flow.get("message"),
    }


@app.get("/api/auth/users")
def get_auth_users() -> dict[str, Any]:
    return {
        "userA": _public_user_state("userA"),
        "userB": _public_user_state("userB"),
    }


@app.post("/api/auth/{slot}/use-az-cli")
def auth_use_az_cli(slot: str) -> dict[str, Any]:
    if slot not in USER_SESSIONS:
        raise HTTPException(status_code=400, detail="Invalid user slot.")
    token = search_token_provider()
    claims = decode_jwt_claims(token)
    USER_SESSIONS[slot] = {
        "status": "signed_in",
        "upn": claims.get("upn") or claims.get("preferred_username") or "az-cli-user",
        "name": claims.get("name") or claims.get("upn") or "Signed-in Admin",
        "token": token,
        "device_flow": None,
    }
    return _public_user_state(slot)


@app.post("/api/auth/{slot}/device-code")
def auth_start_device_code(slot: str) -> dict[str, Any]:
    if slot not in USER_SESSIONS:
        raise HTTPException(status_code=400, detail="Invalid user slot.")
    pca = msal.PublicClientApplication(
        client_id=AZURE_CLI_CLIENT_ID,
        authority=f"https://login.microsoftonline.com/{TENANT_ID}",
    )
    flow = pca.initiate_device_flow(scopes=SEARCH_SCOPES)
    if "user_code" not in flow:
        raise HTTPException(status_code=500, detail=f"Failed to initiate device flow: {flow}")

    USER_SESSIONS[slot] = {
        "status": "pending",
        "upn": None,
        "name": None,
        "token": None,
        "device_flow": {
            "verification_uri": flow.get("verification_uri"),
            "user_code": flow.get("user_code"),
            "message": flow.get("message"),
        },
    }

    def _poll() -> None:
        result = pca.acquire_token_by_device_flow(flow)
        if "access_token" in result:
            token = result["access_token"]
            claims = decode_jwt_claims(token)
            USER_SESSIONS[slot] = {
                "status": "signed_in",
                "upn": claims.get("upn") or claims.get("preferred_username") or "entra-user",
                "name": claims.get("name") or claims.get("upn") or "Entra User",
                "token": token,
                "device_flow": None,
            }
        else:
            USER_SESSIONS[slot] = {
                "status": "error",
                "upn": None,
                "name": result.get("error_description") or result.get("error") or "Sign-in failed",
                "token": None,
                "device_flow": None,
            }

    threading.Thread(target=_poll, daemon=True).start()
    return _public_user_state(slot)


class PasteTokenRequest(BaseModel):
    token: str = Field(..., min_length=20)


@app.post("/api/auth/{slot}/paste-token")
def auth_paste_token(slot: str, req: PasteTokenRequest) -> dict[str, Any]:
    if slot not in USER_SESSIONS:
        raise HTTPException(status_code=400, detail="Invalid user slot.")
    tok = req.token.strip().removeprefix("Bearer ").strip()
    claims = decode_jwt_claims(tok)
    USER_SESSIONS[slot] = {
        "status": "signed_in",
        "upn": claims.get("upn") or claims.get("preferred_username") or "custom-user",
        "name": claims.get("name") or claims.get("upn") or "Custom Token User",
        "token": tok,
        "device_flow": None,
    }
    return _public_user_state(slot)


@app.post("/api/auth/{slot}/sign-out")
def auth_sign_out(slot: str) -> dict[str, Any]:
    if slot not in USER_SESSIONS:
        raise HTTPException(status_code=400, detail="Invalid user slot.")
    USER_SESSIONS[slot] = {"status": "signed_out", "upn": None, "name": None, "token": None, "device_flow": None}
    return _public_user_state(slot)


def _invoke_prompt_agent_for_slot(slot: str, prompt: str) -> dict[str, Any]:
    user = USER_SESSIONS[slot]
    token = user.get("token")
    if not token:
        return {
            "slot": slot,
            "upn": None,
            "name": None,
            "error": f"{slot} is not signed in. Sign in above to test security trimming.",
        }

    t0 = time.perf_counter()
    try:
        project_client = AIProjectClient(endpoint=PROJECT_ENDPOINT, credential=credential)
        openai_client = project_client.get_openai_client()
        response = openai_client.responses.create(
            input=prompt,
            extra_body={
                "agent_reference": {"type": "agent_reference", "name": AGENT_NAME},
                "structured_inputs": {"search_auth_token": token},
            },
        )
        latency_ms = round((time.perf_counter() - t0) * 1000.0, 1)

        # Extract MCP tool calls and citations if present in response.output
        tool_calls: list[dict[str, Any]] = []
        for item in getattr(response, "output", []) or []:
            item_type = getattr(item, "type", "")
            if "mcp" in str(item_type).lower():
                tool_calls.append({
                    "type": item_type,
                    "name": getattr(item, "name", None),
                    "serverLabel": getattr(item, "server_label", None),
                    "arguments": getattr(item, "arguments", None),
                    "error": getattr(item, "error", None),
                })

        return {
            "slot": slot,
            "upn": user.get("upn"),
            "name": user.get("name"),
            "latencyMs": latency_ms,
            "answer": getattr(response, "output_text", "") or "",
            "toolCalls": tool_calls,
            "responseId": getattr(response, "id", None),
        }
    except Exception as exc:
        return {
            "slot": slot,
            "upn": user.get("upn"),
            "name": user.get("name"),
            "latencyMs": round((time.perf_counter() - t0) * 1000.0, 1),
            "error": str(exc),
        }


class AgentCompareRequest(BaseModel):
    prompt: str = Field(..., min_length=2)
    slots: list[str] = Field(default_factory=lambda: ["userA", "userB"])


@app.post("/api/agent/compare")
async def agent_compare(req: AgentCompareRequest) -> dict[str, Any]:
    loop = asyncio.get_running_loop()
    valid_slots = [s for s in req.slots if s in USER_SESSIONS]
    tasks = [
        loop.run_in_executor(executor, _invoke_prompt_agent_for_slot, slot, req.prompt)
        for slot in valid_slots
    ]
    results = await asyncio.gather(*tasks)
    return {
        "agentName": AGENT_NAME,
        "agentModel": AGENT_MODEL,
        "prompt": req.prompt,
        "results": {r["slot"]: r for r in results},
        "azureCall": {
            "method": "POST",
            "url": f"{PROJECT_ENDPOINT}/openai/v1/responses",
            "headers": {"Authorization": "Bearer <foundry-entra-token>", "Content-Type": "application/json"},
            "body": {
                "input": req.prompt,
                "agent_reference": {"type": "agent_reference", "name": AGENT_NAME},
                "structured_inputs": {"search_auth_token": "<per-user-entra-jwt>"},
            },
        },
    }


# ---------------------------------------------------------------------------
# ACT 3.5: Foundry IQ Knowledge Graph (Entity Graph + GQL + Multi-hop KB)
# ---------------------------------------------------------------------------
_RESOLVED_GRAPH_INDEX: str | None = None


def _get_graph_index_name() -> str:
    global _RESOLVED_GRAPH_INDEX
    if _RESOLVED_GRAPH_INDEX:
        return _RESOLVED_GRAPH_INDEX
    if GRAPH_INDEX_NAME:
        _RESOLVED_GRAPH_INDEX = GRAPH_INDEX_NAME
        return _RESOLVED_GRAPH_INDEX
    ks = search_req("GET", f"/knowledgesources('{GRAPH_KS_NAME}')", api_version=SEARCH_PREVIEW_API)
    idx = ((ks.get("azureBlobParameters") or {}).get("createdResources") or {}).get("graphIndex")
    if not idx:
        raise HTTPException(status_code=503, detail="Entity Graph index is still provisioning.")
    _RESOLVED_GRAPH_INDEX = idx
    return idx


@app.get("/api/graph/overview")
def graph_overview() -> dict[str, Any]:
    ontology_path = ROOT / "data" / "ontology.json"
    ontology = json.loads(ontology_path.read_text(encoding="utf-8")) if ontology_path.exists() else {}
    status = search_req("GET", f"/knowledgesources('{GRAPH_KS_NAME}')/status", api_version=SEARCH_PREVIEW_API)
    graph_index = _get_graph_index_name()

    # Fetch typed edges per ontology hop so every node has an exact class label for visual coloring
    hop_queries = [
        ("Department", "ownsPolicy", "Policy", "MATCH (a:Department)-[r]->(b:Policy) WHERE r.predicate = 'ownsPolicy' RETURN a.name AS source, b.name AS target LIMIT 50"),
        ("Policy", "definesRule", "ProgramOrRule", "MATCH (a:Policy)-[r]->(b:ProgramOrRule) WHERE r.predicate = 'definesRule' RETURN a.name AS source, b.name AS target LIMIT 60"),
        ("ProgramOrRule", "appliesToRole", "Role", "MATCH (a:ProgramOrRule)-[r]->(b:Role) WHERE r.predicate = 'appliesToRole' RETURN a.name AS source, b.name AS target LIMIT 50"),
        ("ProgramOrRule", "appliesInLocation", "Location", "MATCH (a:ProgramOrRule)-[r]->(b:Location) WHERE r.predicate = 'appliesInLocation' RETURN a.name AS source, b.name AS target LIMIT 50"),
    ]

    nodes_map: dict[str, dict[str, str]] = {}
    edges: list[dict[str, str]] = []
    seen_edges: set[tuple[str, str, str]] = set()

    for src_type, pred, tgt_type, gql in hop_queries:
        try:
            res = search_req(
                "POST",
                f"/indexes('{graph_index}')/docs/search.graph",
                body={"gql": gql},
                api_version=SEARCH_PREVIEW_API,
            )
            for row in res.get("value", []):
                s = row.get("source")
                t = row.get("target")
                if not s or not t:
                    continue
                nodes_map.setdefault(s, {"id": s, "label": s, "type": src_type})
                nodes_map.setdefault(t, {"id": t, "label": t, "type": tgt_type})
                key = (s, pred, t)
                if key not in seen_edges:
                    seen_edges.add(key)
                    edges.append({"source": s, "predicate": pred, "target": t})
        except HTTPException:
            continue

    return {
        "knowledgeSourceName": GRAPH_KS_NAME,
        "knowledgeBaseName": GRAPH_KB_NAME,
        "graphIndexName": graph_index,
        "status": status,
        "ontology": ontology,
        "nodes": list(nodes_map.values()),
        "edges": edges,
    }


class GraphGQLRequest(BaseModel):
    gql: str = Field(..., min_length=5)
    hydrate: bool = True


@app.post("/api/graph/gql")
def graph_gql(req: GraphGQLRequest) -> dict[str, Any]:
    graph_index = _get_graph_index_name()
    body: dict[str, Any] = {
        "gql": req.gql,
        "includeStatistics": True,
        "includeDiagnostics": True,
    }
    if req.hydrate:
        body["provenance"] = {
            "kind": "hydrate",
            "maxEvidencePerRow": 3,
            "hydrateDocuments": {"select": "uid,snippet,snippet_parent_id,blob_url"},
        }
    t0 = time.perf_counter()
    resp = search_req(
        "POST",
        f"/indexes('{graph_index}')/docs/search.graph",
        body=body,
        api_version=SEARCH_PREVIEW_API,
    )
    return {
        "latencyMs": round((time.perf_counter() - t0) * 1000.0, 1),
        "graphIndexName": graph_index,
        "raw": resp,
        "azureCall": {
            "method": "POST",
            "url": f"{SEARCH_ENDPOINT}/indexes('{graph_index}')/docs/search.graph?api-version={SEARCH_PREVIEW_API}",
            "headers": {"Authorization": "Bearer <entra-token>", "Content-Type": "application/json"},
            "body": body,
        },
    }


class GraphRetrieveRequest(BaseModel):
    query: str = Field(..., min_length=2)


@app.post("/api/graph/retrieve")
def graph_retrieve(req: GraphRetrieveRequest) -> dict[str, Any]:
    body = {
        "messages": [
            {"role": "user", "content": [{"type": "text", "text": req.query}]}
        ],
        "includeActivity": True,
        "outputMode": "extractiveData",
        "maxRuntimeInSeconds": 60,
        "knowledgeSourceParams": [
            {
                "kind": "azureBlob",
                "knowledgeSourceName": GRAPH_KS_NAME,
                "includeReferences": True,
                "includeReferenceSourceData": True,
                "failOnError": True,
                "graphParameters": {
                    "includeQuery": True,
                    "provenance": {
                        "kind": "hydrate",
                        "hydrateDocuments": {
                            "select": "uid,snippet,snippet_parent_id,blob_url",
                            "top": 8,
                        },
                    },
                },
            }
        ],
    }
    t0 = time.perf_counter()
    resp = search_req(
        "POST",
        f"/knowledgebases('{GRAPH_KB_NAME}')/retrieve",
        body=body,
        api_version=SEARCH_PREVIEW_API,
    )
    return {
        "latencyMs": round((time.perf_counter() - t0) * 1000.0, 1),
        "raw": resp,
        "azureCall": {
            "method": "POST",
            "url": f"{SEARCH_ENDPOINT}/knowledgebases('{GRAPH_KB_NAME}')/retrieve?api-version={SEARCH_PREVIEW_API}",
            "headers": {"Authorization": "Bearer <entra-token>", "Content-Type": "application/json"},
            "body": body,
        },
    }


# ---------------------------------------------------------------------------
# ACT 5 (Tab 5): Live Topic Graph Diversity Comparison (none vs balanced vs diverse)
# ---------------------------------------------------------------------------
class TopicGraphCompareRequest(BaseModel):
    query: str = Field(..., min_length=2)
    k: int = Field(default=6, ge=3, le=15)
    diversityFactor: float = Field(default=0.6, ge=0.05, le=1.0)
    minDiversityPoolSize: int = Field(default=250, ge=250, le=2000)


_TOPIC_CENTROIDS_CACHE: list[dict[str, Any]] | None = None
_TOPIC_PALETTE = [
    "#2563eb", "#7c3aed", "#15803d", "#b45309", "#be185d", "#0891b2",
    "#4f46e5", "#059669", "#d97706", "#e11d48", "#0284c7", "#9333ea",
]


def _get_topic_centroids() -> list[dict[str, Any]]:
    global _TOPIC_CENTROIDS_CACHE
    if _TOPIC_CENTROIDS_CACHE is not None:
        return _TOPIC_CENTROIDS_CACHE
    import numpy as np
    resp = search_req(
        "POST",
        "/indexes/contoso-topics/docs/search",
        body={"search": "*", "top": 50, "select": "subject_id,label,object_vector"},
        api_version=SEARCH_PREVIEW_API,
    )
    out = []
    for idx, d in enumerate(resp.get("value", [])):
        vec = np.array(d["object_vector"], dtype=np.float32)
        norm = float(np.linalg.norm(vec)) or 1.0
        short_label = (d.get("label") or d["subject_id"]).split(",")[0].split("&")[0].strip()
        out.append({
            "id": d["subject_id"],
            "label": short_label,
            "color": _TOPIC_PALETTE[idx % len(_TOPIC_PALETTE)],
            "unit": vec / norm,
        })
    _TOPIC_CENTROIDS_CACHE = out
    return out


def _run_topic_mode(req: TopicGraphCompareRequest, kind: str) -> dict[str, Any]:
    import numpy as np
    centroids = _get_topic_centroids()
    tg: dict[str, Any] = {"kind": kind}
    if kind == "balanced":
        tg["minDiversityPoolSize"] = req.minDiversityPoolSize
    elif kind == "diverse":
        tg["diversityFactor"] = req.diversityFactor
        tg["minDiversityPoolSize"] = req.minDiversityPoolSize

    body = {
        "top": req.k,
        "select": "chunk_id,title,chunk,text_vector",
        "vectorQueries": [{
            "kind": "text",
            "text": req.query,
            "fields": "text_vector",
            "k": req.k,
            "topicGraph": tg,
        }],
    }
    t0 = time.perf_counter()
    resp = search_req("POST", "/indexes/vec-hnsw-float32/docs/search", body=body, api_version=SEARCH_PREVIEW_API)
    latency_ms = round((time.perf_counter() - t0) * 1000.0, 1)

    hits = []
    seen_topics: set[str] = set()
    for d in resp.get("value", []):
        topic_info = {"id": "unknown", "label": "General", "color": "#64748b"}
        if centroids and d.get("text_vector"):
            v = np.array(d["text_vector"], dtype=np.float32)
            vn = float(np.linalg.norm(v)) or 1.0
            vu = v / vn
            best = max(centroids, key=lambda c: float(np.dot(vu, c["unit"])))
            topic_info = {"id": best["id"], "label": best["label"], "color": best["color"]}
            seen_topics.add(best["id"])
        hits.append({
            "chunk_id": d["chunk_id"],
            "title": d.get("title", ""),
            "score": round(float(d.get("@search.score", 0.0)), 4),
            "snippet": (d.get("chunk", "")[:180] + "…") if len(d.get("chunk", "")) > 180 else d.get("chunk", ""),
            "topic": topic_info,
        })
    return {"kind": kind, "latencyMs": latency_ms, "uniqueTopics": len(seen_topics), "hits": hits}


@app.post("/api/topic-graph/compare")
async def topic_graph_compare(req: TopicGraphCompareRequest) -> dict[str, Any]:
    loop = asyncio.get_running_loop()
    tasks = [loop.run_in_executor(executor, _run_topic_mode, req, kind) for kind in ("none", "balanced", "diverse")]
    results = await asyncio.gather(*tasks)
    return {
        "query": req.query,
        "k": req.k,
        "diversityFactor": req.diversityFactor,
        "results": results,
        "azureCall": {
            "method": "POST",
            "url": f"{SEARCH_ENDPOINT}/indexes/vec-hnsw-float32/docs/search?api-version={SEARCH_PREVIEW_API}",
            "headers": {"Authorization": "Bearer <entra-token>", "Content-Type": "application/json"},
            "body": {
                "top": req.k,
                "select": "chunk_id,title,chunk",
                "vectorQueries": [{
                    "kind": "text",
                    "text": req.query,
                    "fields": "text_vector",
                    "k": req.k,
                    "topicGraph": {
                        "kind": "diverse",
                        "diversityFactor": req.diversityFactor,
                        "minDiversityPoolSize": req.minDiversityPoolSize,
                    },
                }],
            },
        },
    }
