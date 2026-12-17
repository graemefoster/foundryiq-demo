# Foundry IQ — Interactive 45-Minute Technical Demo

A self-contained, reproducible demo covering **Foundry IQ (Azure AI Search)** and **Microsoft Foundry**:

1. **Skills Pipeline** — Keyless Blob ingestion, `SplitSkill`, `text-embedding-3-large` (3,072d), and 1-to-many `indexProjections`
2. **Vector Hyperparameters & Quantization Lab** — Live 4-way benchmark (`exhaustiveKnn`, `HNSW float32`, `HNSW Scalar int8`, `HNSW Binary 1-bit`) with oversampling, disk rescoring, and Hybrid (BM25 + RRF)
3. **Knowledge Bases & Remote SharePoint (Preview)** — Multi-source agentic retrieval combining indexed policies + live Remote SharePoint ACLs, plus Microsoft Retriever 1 architecture
4. **Entity Graph & GQL (Preview)** — Schema-first JSON-LD ontology (`data/ontology.json`), NL → Auto-GQL & Direct GQL (`search.graph`), live subgraph highlighting, and optional edge-level chunk hydration (`provenance: none | ids | hydrate`)
5. **Topic Graph (Preview)** — Companion Topic Index (`contoso-topics`) with live color-coded 3-way diversity sampling (`none` vs. `balanced` vs. `diverse`)
6. **2-User Security-Trimmed Foundry Prompt Agent (Preview)** — Single `gpt-5.6-luna` Prompt Agent connected via MCP (`knowledge_base_retrieve`) with per-user `x-ms-query-source-authorization` passthrough
7. **Scaling & Serverless** — Interactive Dedicated (`SU = Replicas × Partitions`, HNSW sharding, HA SLAs) vs. Serverless (`CU/h + GB/mo`) explainer

---

## Prerequisites

- **Azure CLI** (`az login`) with **Owner** or **Contributor + User Access Administrator** on an Azure subscription
- **Python 3.11+**
- **For Remote SharePoint (Tabs 3 & 6):**
  - SharePoint in the **same Microsoft Entra ID tenant** as your Azure subscription
  - Each querying demo user has a **Microsoft 365 Copilot license** (or Retrieval API pay-as-you-go enabled per user, with ≥1 Copilot license on the tenant)

---

## Quick Start (Customer Self-Service Setup)

### 1. Provision Azure Resources (Keyless RBAC)
```bash
# Optional overrides: AZURE_LOCATION (default: australiaeast), AZURE_RESOURCE_GROUP, DEMO_SUFFIX
DEMO_SUFFIX=demo01 ./infra/provision.sh
```
This creates the Resource Group, Storage Account (with 7-day Blob soft delete), Azure AI Search (Basic, Semantic Ranker, Managed Identity), Microsoft Foundry AI Services Account + Project, model deployments (`gpt-5.6-luna`, `gpt-5-mini`, `text-embedding-3-large`), and keyless RBAC assignments, and writes `.env`.

> **Note for locked-down subscriptions:** If an Azure Policy enforces `publicNetworkAccess: Disabled` on new Storage Accounts, set `AZURE_STORAGE_ACCOUNT_NAME` and `AZURE_STORAGE_ACCOUNT_ID` in `.env` to a Storage Account reachable by your Search service (with 7-day Blob soft delete enabled) before running Step 2.

### 2. Build All Demo Indexes, Graphs, Knowledge Bases & Prompt Agent
```bash
./scripts/setup_all.sh
```

### 3. Upload the Two SharePoint Demo Files (for Tabs 3 & 6)
Upload the generated `.docx` files from `data/sharepoint/` to any SharePoint Document Library in the same Entra tenant:
- `Contoso_2027_Employee_Benefits_and_Hybrid_Work_Guide.docx` → Grant **Read** to both **User A** and **User B**
- `CONFIDENTIAL_Project_Meridian_MA_and_Executive_Retention_Plan.docx` → Break inheritance, keep **User A**, remove **User B**

Wait ~5–15 minutes for Microsoft 365 search indexing.

### 4. Run the Interactive Demo UI
```bash
./run.sh
```
Open **http://127.0.0.1:8080** in your browser. See [PRESENTER_GUIDE.md](./PRESENTER_GUIDE.md) for the minute-by-minute run-of-show.

### 5. Cleanup / Teardown
```bash
./infra/teardown.sh
```
