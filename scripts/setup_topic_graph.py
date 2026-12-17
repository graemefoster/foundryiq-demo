"""Create a real companion Topic Index ('contoso-topics') and link it to 'vec-hnsw-float32'
(1,232 chunks) using Azure AI Search 2026-11-01-preview Topic Graph profiles!

Note: Sets defaultKind='none' so Act 2's existing vector benchmarks remain 100% unchanged,
while Act 5's Topic Graph Live Demo explicitly passes topicGraph={kind: none|balanced|diverse}.
"""
from __future__ import annotations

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
API_VERSION = "2026-11-01-preview"

TOPIC_INDEX = "contoso-topics"
CONTENT_INDEX = "vec-hnsw-float32"
PROFILE_NAME = "contoso-topics-profile"

TOPICS = [
    ("topic_travel", "Travel, Airfare, Hotel Caps & Expense Reimbursement", "Business travel policy, airfare cabin class, Sydney London New York Tier 1 hotel nightly caps, meal per diem, rail, rideshare, Concur receipts and expense audits."),
    ("topic_hybrid", "Hybrid Work, Hub Offices & Home Stipend", "Structured hybrid work schedule Tuesday Wednesday Thursday in-office hub days, remote focus days, Work From Anywhere 4 weeks, home office ergonomic stipend, async norms."),
    ("topic_parental", "Parental, Caregiver & Bereavement Leave", "20 weeks paid parental leave, birthing parent recovery leave, gradual return-to-work ramp, caregiver leave, bereavement leave, fertility and family-building reimbursement."),
    ("topic_security", "Information Security, Zero Trust & Purview", "Zero Trust identity, FIDO2 phishing-resistant MFA, Microsoft Purview sensitivity labels, generative AI governance, Intune MDM, BitLocker, incident reporting."),
    ("topic_rewards", "Total Rewards, Salary Bands, Bonus & Equity", "Compensation philosophy, base salary benchmarks, annual performance bonus targets, RSU 4-year vesting schedule, ESPP 15% discount, executive retention grants."),
    ("topic_procurement", "Vendor Procurement, SaaS Onboarding & Spend Thresholds", "Purchase order spend approval thresholds, VP and CFO sign-off, competitive RFP, SOC 2 Type II review, Privacy Impact Assessment, Net 45 payment terms."),
    ("topic_sre", "Cloud Incident Response & Severity Runbook", "SEV-0 catastrophic and SEV-1 critical outage SLAs, 5-minute acknowledgement, Incident Commander roles, communications lead, blameless postmortems within 3 days."),
    ("topic_learning", "Learning, Conferences & Tuition Assistance", "Annual learning and wellness budget, Azure certifications, conference speaker sponsorship, Ignite Build KubeCon, degree tuition reimbursement."),
    ("topic_ai_arch", "Enterprise RAG, Vector Quantization & Foundry IQ", "Index topology one index vs specialized knowledge sources, HNSW scalar int8 and binary 1-bit quantization, oversampling rescoring, per-user security trimming."),
    ("topic_perf", "Performance Reviews & Dual-Track Career Ladders", "Semi-annual review cadence, mid-year growth check-in, annual merit review, 360 peer feedback, dual-track IC and manager levels, coaching plans."),
    ("topic_legal", "Code of Conduct, Insider Trading & Anti-Bribery", "Material non-public information MNPI, quarterly trading blackout windows, M&A deal team blackouts, FCPA anti-bribery gift limits, conflicts of interest."),
    ("topic_ops", "Workplace Operations, Visitor Access & Net-Zero", "Badge-controlled office access, Envoy visitor pre-registration and NDA, catered lunches, Green Commuter transit subsidy, 2030 carbon neutrality net-zero."),
]

credential = DefaultAzureCredential()
search_tok = get_bearer_token_provider(credential, "https://search.azure.com/.default")
aoai_tok = get_bearer_token_provider(credential, "https://cognitiveservices.azure.com/.default")


def search_req(method: str, path: str, body: dict[str, Any] | None = None) -> dict[str, Any]:
    url = f"{SEARCH_ENDPOINT}{path}{'&' if '?' in path else '?'}api-version={API_VERSION}"
    r = requests.request(
        method,
        url,
        headers={"Authorization": f"Bearer {search_tok()}", "Content-Type": "application/json"},
        json=body,
        timeout=60,
    )
    if not r.ok:
        raise RuntimeError(f"Search {method} {path} failed ({r.status_code}): {r.text}")
    return r.json() if r.text.strip() else {}


def main() -> None:
    print(f"[1/4] Embedding {len(TOPICS)} Contoso topic centroids via '{EMBEDDING_DEPLOYMENT}' (3072d)...")
    client = AzureOpenAI(azure_endpoint=AOAI_ENDPOINT, azure_ad_token_provider=aoai_tok, api_version="2024-10-21")
    resp = client.embeddings.create(
        model=EMBEDDING_DEPLOYMENT,
        input=[f"{label}: {desc}" for _, label, desc in TOPICS],
        dimensions=EMBEDDING_DIMS,
    )

    print(f"[2/4] Creating companion Topic Index '{TOPIC_INDEX}' (subject_id + object_vector)...")
    topic_schema = {
        "name": TOPIC_INDEX,
        "fields": [
            {"name": "subject_id", "type": "Edm.String", "key": True, "searchable": False, "filterable": True},
            {"name": "label", "type": "Edm.String", "searchable": True, "filterable": True},
            {
                "name": "object_vector",
                "type": "Collection(Edm.Single)",
                "searchable": True,
                "retrievable": True,
                "stored": True,
                "dimensions": EMBEDDING_DIMS,
                "vectorSearchProfile": "topic-vec-profile",
            },
        ],
        "vectorSearch": {
            "algorithms": [{"name": "topic-hnsw", "kind": "hnsw", "hnswParameters": {"metric": "cosine"}}],
            "profiles": [{"name": "topic-vec-profile", "algorithm": "topic-hnsw"}],
        },
    }
    search_req("PUT", f"/indexes/{TOPIC_INDEX}", topic_schema)

    docs = [
        {"@search.action": "mergeOrUpload", "subject_id": tid, "label": label, "object_vector": emb.embedding}
        for (tid, label, _), emb in zip(TOPICS, resp.data)
    ]
    search_req("POST", f"/indexes/{TOPIC_INDEX}/docs/index", {"value": docs})
    time.sleep(2)
    print(f"  Uploaded {len(docs)} topic centroids to '{TOPIC_INDEX}'.")

    print(f"[3/4] Linking '{CONTENT_INDEX}.text_vector' -> '{TOPIC_INDEX}' (defaultKind='none')...")
    idx_def = search_req("GET", f"/indexes/{CONTENT_INDEX}")
    idx_def.pop("@odata.context", None)
    idx_def.pop("@odata.etag", None)

    vs = idx_def.setdefault("vectorSearch", {})
    vs["topicGraphProfiles"] = [
        {"name": PROFILE_NAME, "indexName": TOPIC_INDEX, "defaultKind": "none"}
    ]
    for f in idx_def["fields"]:
        if f["name"] == "text_vector":
            f["topicGraphProfile"] = PROFILE_NAME

    search_req("PUT", f"/indexes/{CONTENT_INDEX}", idx_def)
    print("  Topic graph profile linked cleanly!")

    print("[4/4] Running 3-way live smoke test (none vs balanced vs diverse)...")
    q = "What are the main compliance, audit, and operational rules across Contoso?"
    for kind, extra in [("none", {}), ("balanced", {"minDiversityPoolSize": 250}), ("diverse", {"diversityFactor": 0.6, "minDiversityPoolSize": 250})]:
        res = search_req("POST", f"/indexes/{CONTENT_INDEX}/docs/search", {
            "top": 6,
            "select": "chunk_id,title",
            "vectorQueries": [{
                "kind": "text",
                "text": q,
                "fields": "text_vector",
                "k": 6,
                "topicGraph": {"kind": kind, **extra},
            }],
        })
        titles = [d["title"][:48] for d in res.get("value", [])]
        print(f"  [{kind:8s}] -> {len(titles)} hits: {titles[:3]}")


if __name__ == "__main__":
    main()
