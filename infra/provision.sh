#!/usr/bin/env bash
set -euo pipefail

# Idempotent Azure provisioning for the Foundry IQ 45-minute demo
# Resources created in rg-foundryiq-demo (australiaeast):
# - Storage Account + contoso-policies blob container
# - Azure AI Search (Basic, Semantic Ranker, SystemAssigned MI, Entra + API Key auth)
# - Microsoft Foundry AI Services account + Project (SystemAssigned MI)
# - Model deployments: gpt-5.6-luna (agent), gpt-5-mini (KB planner), text-embedding-3-large
# - Keyless RBAC role assignments across Storage, Search, Foundry, and signed-in admin

LOCATION="${AZURE_LOCATION:-australiaeast}"
RG_NAME="${AZURE_RESOURCE_GROUP:-rg-foundryiq-demo}"
SUFFIX="${DEMO_SUFFIX:-demo01}"

STORAGE_NAME="stfoundryiq${SUFFIX}"
SEARCH_NAME="srch-foundryiq-${SUFFIX}"
FOUNDRY_NAME="aif-foundryiq-${SUFFIX}"
PROJECT_NAME="foundryiq-project"
CONTAINER_NAME="contoso-policies"

SUB_ID=$(az account show --query id -o tsv)
TENANT_ID=$(az account show --query tenantId -o tsv)
USER_OID=$(az ad signed-in-user show --query id -o tsv)
USER_UPN=$(az ad signed-in-user show --query userPrincipalName -o tsv)

echo "=== Foundry IQ Demo Provisioning ==="
echo "Subscription : ${SUB_ID}"
echo "Tenant       : ${TENANT_ID}"
echo "Signed-in    : ${USER_UPN} (${USER_OID})"
echo "Location     : ${LOCATION}"
echo "Resource Grp : ${RG_NAME}"
echo ""

echo "[1/7] Creating resource group ${RG_NAME}..."
az group create --name "${RG_NAME}" --location "${LOCATION}" -o none

echo "[2/7] Creating Storage Account ${STORAGE_NAME} and container ${CONTAINER_NAME}..."
az storage account create \
  --name "${STORAGE_NAME}" \
  --resource-group "${RG_NAME}" \
  --location "${LOCATION}" \
  --sku Standard_LRS \
  --kind StorageV2 \
  --allow-blob-public-access false \
  --min-tls-version TLS1_2 \
  -o none

STORAGE_ID=$(az storage account show --name "${STORAGE_NAME}" --resource-group "${RG_NAME}" --query id -o tsv)

# Assign current user Storage Blob Data Contributor before creating container with Entra auth
az role assignment create \
  --assignee-object-id "${USER_OID}" \
  --assignee-principal-type User \
  --role "Storage Blob Data Contributor" \
  --scope "${STORAGE_ID}" \
  -o none 2>/dev/null || true

echo "  Creating blob container ${CONTAINER_NAME} via ARM..."
az storage container-rm create \
  --storage-account "${STORAGE_NAME}" \
  --resource-group "${RG_NAME}" \
  --name "${CONTAINER_NAME}" \
  -o none

echo "  Enabling 7-day native Blob soft delete (required for Foundry IQ Entity Graph)..."
az storage account blob-service-properties update \
  --account-name "${STORAGE_NAME}" \
  --resource-group "${RG_NAME}" \
  --enable-delete-retention true \
  --delete-retention-days 7 \
  -o none || true

echo "[3/7] Creating Azure AI Search (Foundry IQ) ${SEARCH_NAME}..."
if ! az search service show --name "${SEARCH_NAME}" --resource-group "${RG_NAME}" &>/dev/null; then
  az search service create \
    --name "${SEARCH_NAME}" \
    --resource-group "${RG_NAME}" \
    --location "${LOCATION}" \
    --sku basic \
    --semantic-search standard \
    --identity-type SystemAssigned \
    --auth-options aadOrApiKey \
    --aad-auth-failure-mode http401WithBearerChallenge \
    -o none
else
  echo "  Search service ${SEARCH_NAME} already exists; ensuring semantic search and Entra auth..."
  az search service update \
    --name "${SEARCH_NAME}" \
    --resource-group "${RG_NAME}" \
    --semantic-search standard \
    --identity-type SystemAssigned \
    --auth-options aadOrApiKey \
    --aad-auth-failure-mode http401WithBearerChallenge \
    -o none
fi

SEARCH_ID=$(az search service show --name "${SEARCH_NAME}" --resource-group "${RG_NAME}" --query id -o tsv)
SEARCH_MI_OID=$(az search service show --name "${SEARCH_NAME}" --resource-group "${RG_NAME}" --query identity.principalId -o tsv)
SEARCH_ENDPOINT="https://${SEARCH_NAME}.search.windows.net"

echo "[4/7] Creating Microsoft Foundry AI Services account ${FOUNDRY_NAME}..."
FOUNDRY_ID="/subscriptions/${SUB_ID}/resourceGroups/${RG_NAME}/providers/Microsoft.CognitiveServices/accounts/${FOUNDRY_NAME}"
az rest --method PUT \
  --uri "https://management.azure.com${FOUNDRY_ID}?api-version=2025-06-01" \
  --body "{
    \"location\": \"${LOCATION}\",
    \"kind\": \"AIServices\",
    \"sku\": { \"name\": \"S0\" },
    \"identity\": { \"type\": \"SystemAssigned\" },
    \"properties\": {
      \"customSubDomainName\": \"${FOUNDRY_NAME}\",
      \"allowProjectManagement\": true,
      \"publicNetworkAccess\": \"Enabled\"
    }
  }" -o none

echo "  Waiting for Foundry account provisioning..."
for i in $(seq 1 30); do
  STATE=$(az cognitiveservices account show --name "${FOUNDRY_NAME}" --resource-group "${RG_NAME}" --query properties.provisioningState -o tsv 2>/dev/null || echo "Creating")
  if [[ "${STATE}" == "Succeeded" ]]; then
    break
  fi
  sleep 5
done

echo "[5/7] Creating Microsoft Foundry Project ${PROJECT_NAME}..."
PROJECT_ID="${FOUNDRY_ID}/projects/${PROJECT_NAME}"
az rest --method PUT \
  --uri "https://management.azure.com${PROJECT_ID}?api-version=2025-06-01" \
  --body "{
    \"location\": \"${LOCATION}\",
    \"identity\": { \"type\": \"SystemAssigned\" },
    \"properties\": {
      \"displayName\": \"Foundry IQ Demo Project\",
      \"description\": \"45-minute Foundry IQ vector, knowledge base, and security-trimmed agent demo\"
    }
  }" -o none

echo "  Waiting for Foundry project provisioning..."
for i in $(seq 1 30); do
  PSTATE=$(az rest --method GET --uri "https://management.azure.com${PROJECT_ID}?api-version=2025-06-01" --query properties.provisioningState -o tsv 2>/dev/null || echo "Creating")
  if [[ "${PSTATE}" == "Succeeded" ]]; then
    break
  fi
  sleep 5
done

PROJECT_MI_OID=$(az rest --method GET --uri "https://management.azure.com${PROJECT_ID}?api-version=2025-06-01" --query identity.principalId -o tsv)
PROJECT_ENDPOINT="https://${FOUNDRY_NAME}.services.ai.azure.com/api/projects/${PROJECT_NAME}"
AOAI_ENDPOINT="https://${FOUNDRY_NAME}.openai.azure.com"

echo "[6/7] Deploying models (gpt-5.6-luna, gpt-5-mini, text-embedding-3-large)..."
AGENT_MODEL="gpt-5.6-luna"
if ! az cognitiveservices account deployment create \
  --name "${FOUNDRY_NAME}" \
  --resource-group "${RG_NAME}" \
  --deployment-name "gpt-5.6-luna" \
  --model-name "gpt-5.6-luna" \
  --model-version "2026-07-09" \
  --model-format OpenAI \
  --sku-name GlobalStandard \
  --sku-capacity 30 \
  -o none 2>/dev/null; then
  echo "  gpt-5.6-luna deployment unavailable or quota-constrained; falling back to gpt-5.4..."
  AGENT_MODEL="gpt-5.4"
  az cognitiveservices account deployment create \
    --name "${FOUNDRY_NAME}" \
    --resource-group "${RG_NAME}" \
    --deployment-name "gpt-5.4" \
    --model-name "gpt-5.4" \
    --model-version "2026-03-05" \
    --model-format OpenAI \
    --sku-name GlobalStandard \
    --sku-capacity 30 \
    -o none
fi

az cognitiveservices account deployment create \
  --name "${FOUNDRY_NAME}" \
  --resource-group "${RG_NAME}" \
  --deployment-name "gpt-5-mini" \
  --model-name "gpt-5-mini" \
  --model-version "2025-08-07" \
  --model-format OpenAI \
  --sku-name GlobalStandard \
  --sku-capacity 50 \
  -o none

az cognitiveservices account deployment create \
  --name "${FOUNDRY_NAME}" \
  --resource-group "${RG_NAME}" \
  --deployment-name "text-embedding-3-large" \
  --model-name "text-embedding-3-large" \
  --model-version "1" \
  --model-format OpenAI \
  --sku-name GlobalStandard \
  --sku-capacity 50 \
  -o none

echo "[7/7] Configuring keyless RBAC role assignments..."
assign_role() {
  local OID="$1"
  local PTYPE="$2"
  local ROLE="$3"
  local SCOPE="$4"
  az role assignment create \
    --assignee-object-id "${OID}" \
    --assignee-principal-type "${PTYPE}" \
    --role "${ROLE}" \
    --scope "${SCOPE}" \
    -o none 2>/dev/null || true
}

# Signed-in admin user
assign_role "${USER_OID}" "User" "Search Service Contributor" "${SEARCH_ID}"
assign_role "${USER_OID}" "User" "Search Index Data Contributor" "${SEARCH_ID}"
assign_role "${USER_OID}" "User" "Storage Blob Data Contributor" "${STORAGE_ID}"
assign_role "${USER_OID}" "User" "Cognitive Services OpenAI User" "${FOUNDRY_ID}"
assign_role "${USER_OID}" "User" "Cognitive Services User" "${FOUNDRY_ID}"
assign_role "${USER_OID}" "User" "53ca6127-db72-4b80-b1b0-d745d6d5456d" "${FOUNDRY_ID}" # Azure AI User / Foundry User
assign_role "${USER_OID}" "User" "eadc314b-1a2d-4efa-be10-5d325db5065e" "${FOUNDRY_ID}" # Azure AI Project Manager / Foundry Project Manager

# Search managed identity -> Storage & Foundry
assign_role "${SEARCH_MI_OID}" "ServicePrincipal" "Storage Blob Data Reader" "${STORAGE_ID}"
assign_role "${SEARCH_MI_OID}" "ServicePrincipal" "Cognitive Services OpenAI User" "${FOUNDRY_ID}"
assign_role "${SEARCH_MI_OID}" "ServicePrincipal" "Cognitive Services User" "${FOUNDRY_ID}"

# Foundry Project managed identity -> Search
assign_role "${PROJECT_MI_OID}" "ServicePrincipal" "Search Index Data Reader" "${SEARCH_ID}"
assign_role "${PROJECT_MI_OID}" "ServicePrincipal" "Search Service Contributor" "${SEARCH_ID}"

ENV_FILE="$(cd "$(dirname "$0")/.." && pwd)/.env"
cat > "${ENV_FILE}" <<EOF
# Auto-generated by infra/provision.sh
AZURE_SUBSCRIPTION_ID=${SUB_ID}
AZURE_TENANT_ID=${TENANT_ID}
AZURE_LOCATION=${LOCATION}
AZURE_RESOURCE_GROUP=${RG_NAME}

AZURE_STORAGE_ACCOUNT_NAME=${STORAGE_NAME}
AZURE_STORAGE_ACCOUNT_ID=${STORAGE_ID}
AZURE_STORAGE_CONTAINER=${CONTAINER_NAME}

AZURE_SEARCH_SERVICE_NAME=${SEARCH_NAME}
AZURE_SEARCH_ENDPOINT=${SEARCH_ENDPOINT}
AZURE_SEARCH_RESOURCE_ID=${SEARCH_ID}

AZURE_FOUNDRY_ACCOUNT_NAME=${FOUNDRY_NAME}
AZURE_FOUNDRY_ACCOUNT_ID=${FOUNDRY_ID}
AZURE_FOUNDRY_PROJECT_NAME=${PROJECT_NAME}
AZURE_FOUNDRY_PROJECT_ID=${PROJECT_ID}
AZURE_FOUNDRY_PROJECT_ENDPOINT=${PROJECT_ENDPOINT}
AZURE_OPENAI_ENDPOINT=${AOAI_ENDPOINT}

AGENT_MODEL_DEPLOYMENT=${AGENT_MODEL}
KB_MODEL_DEPLOYMENT=gpt-5-mini
EMBEDDING_MODEL_DEPLOYMENT=text-embedding-3-large

KNOWLEDGE_BASE_NAME=contoso-enterprise-kb
SEARCH_KS_NAME=contoso-policies-ks
SHAREPOINT_KS_NAME=contoso-sharepoint-remote-ks
MCP_CONNECTION_NAME=contoso-kb-mcp-conn
PROMPT_AGENT_NAME=contoso-enterprise-assistant

# Optional: set to narrow Remote SharePoint queries to a specific site URL
# Example: path:"https://<your-tenant>.sharepoint.com/sites/FoundryIQDemo"
SHAREPOINT_FILTER_EXPRESSION=
EOF

echo ""
echo "=== Provisioning Complete! ==="
echo "Wrote configuration to ${ENV_FILE}"
echo "Search Endpoint  : ${SEARCH_ENDPOINT}"
echo "Foundry Project  : ${PROJECT_ENDPOINT}"
echo "Agent Model      : ${AGENT_MODEL}"
echo "KB Planner Model : gpt-5-mini"
echo "Embedding Model  : text-embedding-3-large"
