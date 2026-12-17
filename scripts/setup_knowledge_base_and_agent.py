"""Set up Act 3-5:
- Foundry IQ Knowledge Source 1: Search Index ('contoso-policies-ks' -> 'contoso-policies-skills')
- Foundry IQ Knowledge Source 2: Remote SharePoint ('contoso-sharepoint-remote-ks')
- Foundry IQ Knowledge Base ('contoso-enterprise-kb') combining both sources with gpt-5-mini planner
- Microsoft Foundry Project MCP Connection ('contoso-kb-mcp-conn') using ProjectManagedIdentity
- Microsoft Foundry Prompt Agent ('contoso-enterprise-assistant', gpt-5.6-luna) with per-user
  security trimming via structured_inputs -> x-ms-query-source-authorization
"""
from __future__ import annotations

import os
from pathlib import Path
from typing import Any

import requests
from azure.ai.projects import AIProjectClient
from azure.ai.projects.models import MCPTool, PromptAgentDefinition, StructuredInputDefinition
from azure.identity import DefaultAzureCredential, get_bearer_token_provider
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parent.parent
load_dotenv(ROOT / ".env")

SEARCH_ENDPOINT = os.environ["AZURE_SEARCH_ENDPOINT"].rstrip("/")
AOAI_ENDPOINT = os.environ["AZURE_OPENAI_ENDPOINT"].rstrip("/")
PROJECT_ID = os.environ["AZURE_FOUNDRY_PROJECT_ID"]
PROJECT_ENDPOINT = os.environ["AZURE_FOUNDRY_PROJECT_ENDPOINT"].rstrip("/")

KB_NAME = os.environ.get("KNOWLEDGE_BASE_NAME", "contoso-enterprise-kb")
SEARCH_KS_NAME = os.environ.get("SEARCH_KS_NAME", "contoso-policies-ks")
SHAREPOINT_KS_NAME = os.environ.get("SHAREPOINT_KS_NAME", "contoso-sharepoint-remote-ks")
MCP_CONNECTION_NAME = os.environ.get("MCP_CONNECTION_NAME", "contoso-kb-mcp-conn")
AGENT_NAME = os.environ.get("PROMPT_AGENT_NAME", "contoso-enterprise-assistant")

KB_MODEL = os.environ.get("KB_MODEL_DEPLOYMENT", "gpt-5-mini")
AGENT_MODEL = os.environ.get("AGENT_MODEL_DEPLOYMENT", "gpt-5.6-luna")
SP_FILTER = os.environ.get("SHAREPOINT_FILTER_EXPRESSION", "").strip() or None

SEARCH_PREVIEW_API = "2026-11-01-preview"
PRIMARY_INDEX = "contoso-policies-skills"

credential = DefaultAzureCredential()
search_token_provider = get_bearer_token_provider(credential, "https://search.azure.com/.default")
arm_token_provider = get_bearer_token_provider(credential, "https://management.azure.com/.default")


def search_put(path: str, body: dict[str, Any]) -> dict[str, Any]:
    url = f"{SEARCH_ENDPOINT}{path}?api-version={SEARCH_PREVIEW_API}"
    headers = {
        "Authorization": f"Bearer {search_token_provider()}",
        "Content-Type": "application/json",
    }
    resp = requests.put(url, headers=headers, json=body, timeout=60)
    if not resp.ok:
        raise RuntimeError(f"Search PUT {path} failed ({resp.status_code}): {resp.text}")
    return resp.json() if resp.text.strip() else {}


def create_knowledge_sources() -> None:
    print(f"[1/4] Creating Search Index Knowledge Source '{SEARCH_KS_NAME}'...")
    search_ks = {
        "name": SEARCH_KS_NAME,
        "kind": "searchIndex",
        "description": (
            "Contoso official corporate policies, HR guides, travel & expense rules, "
            "information security standards, procurement thresholds, incident response runbooks, "
            "and AI architecture standards indexed in Azure AI Search."
        ),
        "searchIndexParameters": {
            "searchIndexName": PRIMARY_INDEX,
            "semanticConfigurationName": "contoso-semantic",
            "sourceDataFields": [
                {"name": "chunk_id"},
                {"name": "title"},
            ],
        },
    }
    search_put(f"/knowledgesources/{SEARCH_KS_NAME}", search_ks)

    print(f"[2/4] Creating Remote SharePoint Knowledge Source '{SHAREPOINT_KS_NAME}'...")
    sp_params: dict[str, Any] = {
        "resourceMetadata": ["Author", "Title"],
    }
    if SP_FILTER:
        sp_params["filterExpression"] = SP_FILTER

    sharepoint_ks = {
        "name": SHAREPOINT_KS_NAME,
        "kind": "remoteSharePoint",
        "description": (
            "Live Microsoft 365 SharePoint documents queried on behalf of the signed-in user "
            "via the Copilot Retrieval API with real-time ACL security trimming and Purview "
            "sensitivity label enforcement. Contains 2027 Employee Benefits guides and "
            "restricted executive / M&A documents such as Project Meridian."
        ),
        "remoteSharePointParameters": sp_params,
    }
    search_put(f"/knowledgesources/{SHAREPOINT_KS_NAME}", sharepoint_ks)


def create_knowledge_base() -> None:
    print(f"[3/4] Creating Foundry IQ Knowledge Base '{KB_NAME}' (planner model: {KB_MODEL})...")
    kb_def = {
        "name": KB_NAME,
        "description": (
            "Unified Contoso enterprise knowledge base combining indexed corporate policies "
            "(Azure AI Search) and live permission-trimmed SharePoint documents (Remote SharePoint)."
        ),
        "retrievalInstructions": (
            "Use contoso-policies-ks for general corporate policies, travel, security, procurement, "
            "and engineering runbooks. Use contoso-sharepoint-remote-ks for 2027 benefits updates, "
            "intranet SharePoint documents, M&A projects (e.g. Project Meridian), and executive "
            "compensation or retention documents. Query both sources when a question spans both."
        ),
        "answerInstructions": (
            "Provide a clear, concise, grounded answer citing the exact source documents. "
            "Never speculate about restricted or missing documents."
        ),
        "outputMode": "extractiveData",
        "retrievalReasoningEffort": {"kind": "low"},
        "models": [
            {
                "kind": "azureOpenAI",
                "azureOpenAIParameters": {
                    "resourceUri": AOAI_ENDPOINT,
                    "deploymentId": KB_MODEL,
                    "modelName": KB_MODEL,
                },
            }
        ],
        "knowledgeSources": [
            {"name": SEARCH_KS_NAME},
            {"name": SHAREPOINT_KS_NAME},
        ],
    }
    search_put(f"/knowledgebases/{KB_NAME}", kb_def)


def create_mcp_connection_and_prompt_agent() -> None:
    mcp_endpoint = f"{SEARCH_ENDPOINT}/knowledgebases/{KB_NAME}/mcp?api-version={SEARCH_PREVIEW_API}"

    print(f"[4/4] Creating Foundry Project MCP Connection '{MCP_CONNECTION_NAME}' & Prompt Agent '{AGENT_NAME}' ({AGENT_MODEL})...")
    arm_url = f"https://management.azure.com{PROJECT_ID}/connections/{MCP_CONNECTION_NAME}?api-version=2026-11-01"
    conn_resp = requests.put(
        arm_url,
        headers={
            "Authorization": f"Bearer {arm_token_provider()}",
            "Content-Type": "application/json",
        },
        json={
            "name": MCP_CONNECTION_NAME,
            "type": "Microsoft.MachineLearningServices/workspaces/connections",
            "properties": {
                "authType": "ProjectManagedIdentity",
                "category": "RemoteTool",
                "target": mcp_endpoint,
                "isSharedToAll": True,
                "audience": "https://search.azure.com/",
                "metadata": {"ApiType": "Azure"},
            },
        },
        timeout=60,
    )
    if not conn_resp.ok:
        raise RuntimeError(f"Creating MCP connection failed ({conn_resp.status_code}): {conn_resp.text}")
    print(f"  MCP connection '{MCP_CONNECTION_NAME}' ready -> {mcp_endpoint}")

    instructions = (
        "You are the Contoso Enterprise Knowledge Assistant.\n"
        "You MUST always call the `knowledge_base_retrieve` MCP tool to answer every user question. "
        "Never answer from prior knowledge or fabricate details.\n"
        "Cite the exact source document titles/URLs returned by the knowledge base.\n"
        "If the knowledge base returns no authorized documents for part of the user's question "
        "(for example, a confidential project the user cannot access), explicitly state that you "
        "found no accessible information on that topic, while still answering any parts you DO have "
        "authorized sources for."
    )

    project_client = AIProjectClient(endpoint=PROJECT_ENDPOINT, credential=credential)
    mcp_kb_tool = MCPTool(
        server_label="contoso-knowledge-base",
        server_url=mcp_endpoint,
        require_approval="never",
        allowed_tools=["knowledge_base_retrieve"],
        project_connection_id=MCP_CONNECTION_NAME,
        headers={
            "x-ms-query-source-authorization": "{{search_auth_token}}",
        },
    )

    agent = project_client.agents.create_version(
        agent_name=AGENT_NAME,
        definition=PromptAgentDefinition(
            model=AGENT_MODEL,
            instructions=instructions,
            tools=[mcp_kb_tool],
            structured_inputs={
                "search_auth_token": StructuredInputDefinition(
                    description="Per-user Microsoft Entra bearer token for Foundry IQ security trimming",
                    required=True,
                    schema={"type": "string"},
                )
            },
        ),
    )
    print(f"  Prompt Agent '{AGENT_NAME}' (version {getattr(agent, 'version', 'latest')}) ready with model '{AGENT_MODEL}'.")


if __name__ == "__main__":
    create_knowledge_sources()
    create_knowledge_base()
    create_mcp_connection_and_prompt_agent()
    print("\nDone! Knowledge Sources, Knowledge Base, MCP Connection, and Prompt Agent are ready.")
