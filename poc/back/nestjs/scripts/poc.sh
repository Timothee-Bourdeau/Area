#!/usr/bin/env bash
# Installs and runs the NestJS workflow PoC.
#
#   scripts/poc.sh setup   install dependencies (npm ci) and build
#   scripts/poc.sh test    lint (tsc + eslint) and tests (jest)
#   scripts/poc.sh serve   start the API on http://127.0.0.1:8000 (Ctrl+C to stop)
#   scripts/poc.sh bench   start a server on a throwaway database and run the k6 benchmark
#   scripts/poc.sh all     setup, test, then bench
#
# Variables: PORT (default 8000), STAGE_DURATION (default 15s),
#            RESULT_FILE (k6 summary path).
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
PORT="${PORT:-8000}"
BASE_URL="http://127.0.0.1:${PORT}"
BENCH_DB="${TMPDIR:-/tmp}/poc_nestjs_bench.sqlite"
SERVER_PID=""
log() { printf '\n==> %s\n' "$*"; }
die() { printf 'error: %s\n' "$*" >&2; exit 1; }
need() {
    command -v "$1" >/dev/null 2>&1 || die "'$1' is required. $2"
}
check_node() {
    need node "Install Node.js 24 or newer."
    need npm "Install npm (bundled with Node.js)."
    node -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 24 ? 0 : 1)' \
        || die "Node.js 24 or newer is required (found $(node -v))."
}
setup() {
    check_node
    log "Installing dependencies (npm ci)"
    npm ci
    log "Building"
    npm run build
}
run_tests() {
    check_node
    [ -d node_modules ] || die "Dependencies are missing. Run: scripts/poc.sh setup"
    log "Lint (tsc --noEmit, eslint)"
    npm run lint
    log "Tests (jest)"
    npm test
}
# Runs the production build (node dist/main.js), one process, not `nest start --watch`.
start_server() {
    check_node
    [ -d node_modules ] || die "Dependencies are missing. Run: scripts/poc.sh setup"
    if curl -s -o /dev/null "${BASE_URL}/up" 2>/dev/null; then
        die "Something already answers on ${BASE_URL}. Set PORT to another value."
    fi
    log "Building (production)"
    npm run build >/dev/null
    PORT="$PORT" node dist/main.js &
    SERVER_PID=$!
    for _ in $(seq 1 50); do
        if curl -s -o /dev/null "${BASE_URL}/up"; then
            return 0
        fi
        kill -0 "$SERVER_PID" 2>/dev/null || die "The server stopped right after starting."
        sleep 0.2
    done
    die "The server did not answer on ${BASE_URL} within 10 seconds."
}
stop_server() {
    if [ -n "$SERVER_PID" ] && kill -0 "$SERVER_PID" 2>/dev/null; then
        kill "$SERVER_PID" 2>/dev/null || true
        wait "$SERVER_PID" 2>/dev/null || true
    fi
}
serve() {
    trap stop_server EXIT INT TERM
    export NODE_ENV="${NODE_ENV:-production}"
    export DB_PATH="${DB_PATH:-$ROOT/poc.sqlite}"
    start_server
    log "API ready: POST ${BASE_URL}/api/poc/orders (Ctrl+C to stop)"
    printf 'Try:\n  curl -s -X POST %s/api/poc/orders -H "Content-Type: application/json" -d '\''{"order_id":"ORD-1","amount":50}'\''\n' "$BASE_URL"
    wait "$SERVER_PID"
}
bench() {
    need k6 "Install it from https://grafana.com/docs/k6/latest/set-up/install-k6/."
    log "Preparing a throwaway database (${BENCH_DB})"
    rm -f "$BENCH_DB" "$BENCH_DB-wal" "$BENCH_DB-shm"
    # NODE_ENV=production: Nest logs only errors and warnings.
    export NODE_ENV=production DB_PATH="$BENCH_DB"
    trap 'stop_server; rm -f "$BENCH_DB" "$BENCH_DB-wal" "$BENCH_DB-shm"' EXIT INT TERM
    log "Starting the server (1 Node process)"
    start_server
    # The committed reference result (benchmark/results/nestjs.json) comes from the
    # default 15s stages. A custom duration writes to nestjs-<duration>.json instead.
    local result="${RESULT_FILE:-benchmark/results/nestjs.json}"
    if [ -n "${STAGE_DURATION:-}" ] && [ -z "${RESULT_FILE:-}" ]; then
        # Not in /tmp: k6 installed with snap has a private /tmp.
        result="benchmark/results/nestjs-${STAGE_DURATION}.json"
    fi
    log "Running k6 (summary: ${result})"
    mkdir -p "$(dirname "$result")"
    # k6 exits with 99 when a latency threshold is crossed. That is a result, not a failure.
    local code=0
    k6 run --quiet --summary-export="$result" \
        -e BASE_URL="$BASE_URL" -e STAGE_DURATION="${STAGE_DURATION:-15s}" \
        benchmark/orders.k6.js || code=$?
    if [ "$code" -ne 0 ] && [ "$code" -ne 99 ]; then
        die "k6 failed with exit code ${code}."
    fi
    if [ "$code" -eq 99 ]; then
        log "k6 finished: some latency thresholds were crossed (exit code 99)."
    fi
}
case "${1:-}" in
    setup) setup ;;
    test) run_tests ;;
    serve) serve ;;
    bench) bench ;;
    all)
        setup
        run_tests
        bench
        ;;
    *)
        sed -n '2,11p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'
        exit 1
        ;;
esac
