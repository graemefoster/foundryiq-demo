# Foundry IQ — 45-Minute Live Session Presenter Guide

**Audience:** Technical architects, AI engineers, and platform leads  
**Duration:** 45 minutes demo + 15 minutes Q&A (1-hour slot)  
**Scenario:** Contoso corporate policies (Azure Blob → AI Search skills pipeline + 4 vector indexes) + live SharePoint documents (All-Staff vs. Restricted M&A `Project Meridian`) queried via a Foundry IQ Knowledge Base and a two-user security-trimmed Foundry Prompt Agent (`gpt-5.6-luna`).

---

## Pre-Session Checklist (10 minutes before going live)

### 1. Upload the two SharePoint `.docx` files & set permissions
We generated two Word documents in `data/sharepoint/`:

1. **`Contoso_2027_Employee_Benefits_and_Hybrid_Work_Guide.docx`**
   - Upload to your SharePoint site (e.g., `https://<your-tenant>.sharepoint.com/sites/FoundryIQDemo/Shared Documents`).
   - Permissions: **Both User A and User B** have Read (or Member) access.
2. **`CONFIDENTIAL_Project_Meridian_MA_and_Executive_Retention_Plan.docx`**
   - Upload to the same SharePoint site (or a restricted subfolder/library).
   - Permissions: **Break inheritance** (`Manage Access → Advanced → Stop Inheriting Permissions`), keep **User A** (e.g. `admin@<your-tenant>.onmicrosoft.com`), and **remove User B** (and remove "Everyone / Site Members" if User B is in that group).
   - *(Tip: Allow 2–5 minutes after upload for Microsoft 365's hybrid index to pick up the new `.docx` files before going on stage!)*

### 2. Optional: Scope Remote SharePoint to your specific site
If you want the Remote SharePoint knowledge source to only search your demo site, set `SHAREPOINT_FILTER_EXPRESSION` in `.env` (for example `path:"https://<your-tenant>.sharepoint.com/sites/FoundryIQDemo"`) and re-run:
```bash
.venv/bin/python scripts/setup_knowledge_base_and_agent.py
```

### 3. Start the Demo Web UI
```bash
.venv/bin/uvicorn app.main:app --port 8080
```
Open **http://localhost:8080** in your browser.

### 4. Pre-authenticate User A & User B (Tab 3 or Tab 6)
- **User A (Executive / Full Access):** Click **Use Current `az login`** (instant).
- **User B (Standard Employee):** Click **Sign in User B (Device Code)** directly on **Tab 3** or **Tab 6**, open an **InPrivate / Incognito** window to `https://microsoft.com/devicelogin`, enter the code, and sign in as User B. Both badges turn green and stay synced across Tab 3 and Tab 6.

---

## 45-Minute Run-of-Show (Matches Tabs 0–7)

- **Tab 0 (`0. Overview`)** — 60-second roadmap across all 7 sections + 15-min Q&A.
- **Tab 1 (`1. Skills Pipeline`, 0–6 min)** — Keyless Managed Identity Blob → `SplitSkill` (900 chars, 150 overlap) → `text-embedding-3-large` (3072d) → `indexProjections` (`12/12` docs → `29` projected chunks). Note other sources: ADLS Gen2, SQL, Cosmos DB, SharePoint, Push API, and OneLake (including S3/GCS shortcuts; note delete/ACL caveats).
- **Tab 2 (`2. Vector Hyperparameters`, 6–15 min)** — `exhaustiveKnn` (`0 B` vector RAM — streamed sequentially from disk) vs. `HNSW` (`m=4`, `efConstruction=400`, `efSearch=500`) vs. **Scalar `int8`** (`5.16 MB`, up to 4× raw vectors / ~2.8× measured with HNSW overhead) vs. **Binary `1-bit`** (`536 KB`, 3.6% of float32 RAM) + oversampling & disk rescoring + Hybrid (BM25 + Vector + RRF `k=60` + L2 Semantic Ranker) across 1,232 chunks (32 policy chunks + 1,200 synthetic SOPs).
- **Tab 3 (`3. Knowledge Bases & SharePoint`, 15–23 min)** — 1 giant index vs. specialized Knowledge Sources; Fabric IQ / Ontology & ecosystem connectors; Knowledge Base query planning (`gpt-5-mini`, `low` effort in `australiaeast`) + L2 Semantic Ranker; Indexed vs. **Remote SharePoint** (Preview — Copilot Retrieval API, no separate Search-side ACL sync, freshness follows M365 processing, honors SharePoint ACLs + Purview labels, 200 req/user/hr, requires Copilot license or per-user PAYG + ≥1 tenant Copilot license); **Microsoft Retriever 1** concept/roadmap (`auto` vs `medium`: 5.09s → 0.76s median, 83.6% fewer external tokens, 90% of `medium`'s recall; requires Standard Knowledge Retrieval plan in supported regions).
- **Tab 4 (`4. Entity Graph (GQL)`, 23–30 min)** — Schema-first JSON-LD ontology (Blob-only, Native Blob Soft Delete + versioning off; ontology updates require reprocessing cache at creation), 117 live entities / 109 triples, NL → Auto-GQL & Direct GQL (including `COUNT`/`GROUP BY`), live `#kg-svg` query highlighting, and optional edge-level chunk hydration (`provenance: none | ids | hydrate`).
- **Tab 5 (`5. Topic Graph`, 30–34 min)** — Companion Topic Index (`contoso-topics`, 12 topic centroids) linked via `topicGraphProfiles` — live 3-way color-coded comparison of `none` vs. `balanced` (interleaves with top matches, drop-off `0.2`) vs. `diverse` (`diversityFactor`). No ontology required; doc-level ACLs not supported in preview.
- **Tab 6 (`6. 2-User Security-Trimmed Agent`, 34–41 min)** — Single `gpt-5.6-luna` Foundry Prompt Agent (`contoso-enterprise-assistant`) + MCP `knowledge_base_retrieve` (`ProjectManagedIdentity`) + per-request `x-ms-query-source-authorization` — side-by-side User A vs. User B live answers.
- **Tab 7 (`7. Scaling & Serverless`, 41–45 min)** — Dedicated (`SU = Replicas × Partitions`, HNSW sharded per partition, 1R/2R/3R SLA rules, SKU tiers Basic/S1–S3/S3 HD/L1–L2) vs. **Serverless** (`CU/h + GB/mo`, lifetime R/W SLA, idle compute drops to `0 CU/h` after ~10m while storage stays billed + cold start, no in-place migration, no outbound Shared Private Links, 1 Remote SharePoint query at a time).

---

## Post-Session Teardown

When you're done with the demo and want to stop all Azure charges:
```bash
./infra/teardown.sh
```
