#!/bin/sh
set -eu

REPOSITORY=git@github.com:MouraCtrlSF6/Jornal-de-Vagas.git
BRANCH=${JORNAL_BRANCH:-master}

PROJECT=/workspace/Jornal-de-Vagas
RUNTIME=/workspace/.runtime
DATA=/var/lib/jornal-de-vagas
PREPARED_COMMIT=$RUNTIME/prepared-commit

SSH_KEY=${JORNAL_SSH_KEY:-/run/secrets/deploy_key}
KNOWN_HOSTS=${JORNAL_KNOWN_HOSTS:-/run/secrets/known_hosts}

export GIT_SSH_COMMAND="ssh -i \"$SSH_KEY\" \
  -o IdentitiesOnly=yes \
  -o StrictHostKeyChecking=yes \
  -o UserKnownHostsFile=\"$KNOWN_HOSTS\" \
  -o BatchMode=yes"

as_node() {
  runuser -u node -- "$@"
}

fail() {
  printf '%s\n' "$*" >&2
  exit 1
}

mkdir -p "$RUNTIME"
chown node:node "$RUNTIME"

clone_repository() {
  as_node git clone \
    --branch "$BRANCH" \
    --single-branch \
    --no-checkout \
    "$REPOSITORY" "$PROJECT"

  cd "$PROJECT"

  printf '%s\n' \
    '/*' \
    '!/agent/data/' \
    '!/collector/pdfs/' \
    '!/collector/results/' |
    as_node git sparse-checkout set --no-cone --stdin

  as_node git checkout "$BRANCH"
}

link_directory() {
  source=$1
  target=$2

  if [ -L "$target" ]; then
    [ "$(readlink "$target")" = "$source" ] ||
      fail "Link inválido: $target"
  elif [ -e "$target" ]; then
    fail "Diretório já existente: $target"
  else
    as_node ln -s "$source" "$target"
  fi
}

prepare_data() {
  as_node mkdir -p \
    "$DATA/data" \
    "$DATA/pdfs" \
    "$DATA/results" \
    "$CODEX_HOME"

  link_directory "$DATA/data" "$PROJECT/agent/data"
  link_directory "$DATA/pdfs" "$PROJECT/collector/pdfs"
  link_directory "$DATA/results" "$PROJECT/collector/results"

  if [ ! -f "$DATA/data/history.json" ]; then
    as_node sh -c \
      'printf "%s\n" "{\"sent_jobs\":[]}" > "$1"' \
      sh "$DATA/data/history.json"
  fi
}

install_system_dependencies() {
  cd "$PROJECT/collector"
  ./node_modules/.bin/playwright install-deps chromium
}

prepare_dependencies() {
  cd "$PROJECT"

  as_node npm ci --prefix agent
  as_node npm ci --prefix collector

  install_system_dependencies

  cd "$PROJECT/collector"

  as_node ./node_modules/.bin/playwright install chromium
}

record_commit() {
  cd "$PROJECT"
  as_node git rev-parse HEAD > "$PREPARED_COMMIT.tmp"
  mv "$PREPARED_COMMIT.tmp" "$PREPARED_COMMIT"
}

if [ ! -d "$PROJECT/.git" ]; then
  clone_repository
fi

cd "$PROJECT"

if [ "${1:-}" = "update-code" ]; then
  rm -f "$PREPARED_COMMIT"

  for directory in agent/data collector/pdfs collector/results; do
    if [ -L "$directory" ]; then
      as_node unlink "$directory"
    fi
  done

  as_node git pull --ff-only origin "$BRANCH"

  prepare_dependencies
  prepare_data
  record_commit

  echo "Código atualizado: $(cat "$PREPARED_COMMIT")"
  exit 0
fi

CURRENT_COMMIT=$(as_node git rev-parse HEAD)

if [ ! -f "$PREPARED_COMMIT" ] ||
   [ "$(cat "$PREPARED_COMMIT")" != "$CURRENT_COMMIT" ]; then

  rm -f "$PREPARED_COMMIT"

  prepare_dependencies
  prepare_data
  record_commit
else
  prepare_data
  install_system_dependencies
fi

cd "$PROJECT"

echo "Commit em execução: $(cat "$PREPARED_COMMIT")"

exec runuser -u node -- "$@"