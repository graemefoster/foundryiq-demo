#!/usr/bin/env bash
set -euo pipefail

RG_NAME="${AZURE_RESOURCE_GROUP:-rg-foundryiq-demo}"

echo "Deleting resource group ${RG_NAME} (no-wait)..."
az group delete --name "${RG_NAME}" --yes --no-wait
echo "Deletion initiated. Run 'az group show -n ${RG_NAME}' to verify completion."
