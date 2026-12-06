#!/bin/sh
set -eu
cd /workspace/Jornal-de-Vagas
mkdir -p agent/data collector/pdfs collector/results "$CODEX_HOME"
if [ ! -f agent/data/history.json ]; then
  printf '%s\n' '{"sent_jobs":[]}' > agent/data/history.json
fi
exec "$@"
