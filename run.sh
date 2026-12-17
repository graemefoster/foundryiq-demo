#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
export VIRTUAL_ENV="${ROOT}/.venv"
export PYTHONPATH="${ROOT}/.venv/lib/python3.14/site-packages:${ROOT}"
exec "${ROOT}/.venv/bin/python" -m uvicorn app.main:app --host 127.0.0.1 --port "${PORT:-8080}"
