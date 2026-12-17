#!/usr/bin/env bash
set -euo pipefail

# End-to-end bootstrap for all Foundry IQ demo artifacts (run after ./infra/provision.sh)
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PY="${ROOT}/.venv/bin/python"

if [[ ! -x "${PY}" ]]; then
  echo "Creating Python virtual environment at ${ROOT}/.venv..."
  python3 -m venv "${ROOT}/.venv"
  "${ROOT}/.venv/bin/pip" install --upgrade pip
  "${ROOT}/.venv/bin/pip" install --pre -e "${ROOT}"
fi

export VIRTUAL_ENV="${ROOT}/.venv"
SITE_PKGS="$(${PY} -c 'import sysconfig; print(sysconfig.get_paths()["purelib"])')"
export PYTHONPATH="${SITE_PKGS}:${ROOT}"

echo "[1/5] Generating Contoso policy corpus & SharePoint .docx files..."
"${PY}" "${ROOT}/scripts/generate_corpus.py"

echo "[2/5] Setting up Skills Pipeline & 4 Vector Benchmark Indexes..."
"${PY}" "${ROOT}/scripts/setup_search_and_vectors.py"

echo "[3/5] Scaling Vector Benchmark Indexes to 1,232 chunks (triggers Scalar int8 & Binary 1-bit)..."
"${PY}" "${ROOT}/scripts/scale_vector_benchmarks.py"

echo "[4/5] Setting up Knowledge Sources, Knowledge Base, MCP Connection & Foundry Prompt Agent..."
"${PY}" "${ROOT}/scripts/setup_knowledge_base_and_agent.py"

echo "[5/5] Setting up Entity Graph (JSON-LD + GQL) & Companion Topic Graph Index..."
"${PY}" "${ROOT}/scripts/setup_knowledge_graph.py"
"${PY}" "${ROOT}/scripts/setup_topic_graph.py"

echo ""
echo "=== All Foundry IQ Demo Artifacts Ready! ==="
echo "Start the interactive demo UI with: ./run.sh"
