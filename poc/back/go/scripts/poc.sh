#!/usr/bin/env bash
# Builds, tests and runs the Go workflow PoC natively (no container).
#
#   scripts/poc.sh setup   download modules and build bin/server
#   scripts/poc.sh test    gofmt, go vet and go test
#   scripts/poc.sh serve   start the API on http://127.0.0.1:8000 (Ctrl+C to stop)
#   scripts/poc.sh bench   start the binary on a throwaway database and run the k6 benchmark
#   scripts/poc.sh all     setup, test, then bench
#
# Variables: PORT (default 8000), STAGE_DURATION (default 15s),
#            RESULT_FILE (k6 summary path).
# Go 1.25 or newer is required: "go" from the PATH, else ~/.local/opt/go/bin/go.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
PORT="${PORT:-8000}"
BASE_URL="http://127.0.0.1:${PORT}"
BIN="$ROOT/bin/server"
GO=""
SERVER_PID=""
TMP_DIR=""
log() { printf '\n==> %s\n' "$*"; }
die() { printf 'error: %s\n' "$*" >&2; exit 1; }
need() {
    command -v "$1" >/dev/null 2>&1 || die "'$1' is required. $2"
}

# True when the given go binary reports go1.25 or newer.
go_ok() {
    local v major minor
    v="$("$1" env GOVERSION 2>/dev/null)" || return 1
    v="${v#go}"
    major="${v%%.*}"
    minor="${v#*.}"
    minor="${minor%%[!0-9]*}"
    [[ "$major" =~ ^[0-9]+$ && "$minor" =~ ^[0-9]+$ ]] || return 1
    [ "$major" -gt 1 ] || { [ "$major" -eq 1 ] && [ "$minor" -ge 25 ]; }
}
find_go() {
    local candidate
    if candidate="$(command -v go 2>/dev/null)" && go_ok "$candidate"; then
        GO="$candidate"
    elif [ -x "$HOME/.local/opt/go/bin/go" ] && go_ok "$HOME/.local/opt/go/bin/go"; then
        GO="$HOME/.local/opt/go/bin/go"
    else
        die "Go 1.25 or newer is required (not in PATH, not in ~/.local/opt/go). Install it from https://go.dev/dl/."
    fi
    # gofmt lives next to go.
    PATH="$(dirname "$GO"):$PATH"
    export PATH
}

build() {
    find_go
    log "Building bin/server ($("$GO" version))"
    "$GO" build -trimpath -ldflags="-s -w" -o "$BIN" ./cmd/server
}
setup() {
    find_go
    log "Downloading Go modules"
    "$GO" mod download
    build
}
run_tests() {
    find_go
    log "gofmt, go vet and go test"
    local unformatted
    unformatted="$(gofmt -l .)"
    if [ -n "$unformatted" ]; then
        printf 'gofmt: these files are not formatted:\n%s\n' "$unformatted" >&2
        exit 1
    fi
    "$GO" vet ./...
    "$GO" test -count=1 ./...
}
ensure_binary() { [ -x "$BIN" ] || build; }
port_in_use() { curl -s -o /dev/null "${BASE_URL}/up" 2>/dev/null; }
cleanup() {
    if [ -n "$SERVER_PID" ] && kill -0 "$SERVER_PID" 2>/dev/null; then
        kill "$SERVER_PID" 2>/dev/null || true
        wait "$SERVER_PID" 2>/dev/null || true
    fi
    [ -z "$TMP_DIR" ] || rm -rf "$TMP_DIR"
}
serve() {
    need curl "Install curl."
    ensure_binary
    port_in_use && die "Something already answers on ${BASE_URL}. Set PORT to another value."
    mkdir -p "$ROOT/.data"
    log "API ready soon: POST ${BASE_URL}/api/poc/orders (Ctrl+C to stop, database in .data/)"
    printf 'Try:\n  curl -s -X POST %s/api/poc/orders -H "Content-Type: application/json" -d '\''{"order_id":"ORD-1","amount":1500}'\''\n' "$BASE_URL"
    PORT="$PORT" DB_PATH="$ROOT/.data/poc.sqlite" exec "$BIN"
}
bench() {
    need k6 "Install it from https://grafana.com/docs/k6/latest/set-up/install-k6/."
    need curl "Install curl."
    build
    port_in_use && die "Something already answers on ${BASE_URL}. Set PORT to another value."
    trap cleanup EXIT INT TERM
    TMP_DIR="$(mktemp -d)"
    log "Starting the server on a throwaway database"
    PORT="$PORT" DB_PATH="$TMP_DIR/poc.sqlite" "$BIN" >"$TMP_DIR/server.log" 2>&1 &
    SERVER_PID=$!
    local ready=""
    for _ in $(seq 1 50); do
        if curl -s -o /dev/null "${BASE_URL}/up"; then
            ready=1
            break
        fi
        kill -0 "$SERVER_PID" 2>/dev/null \
            || { cat "$TMP_DIR/server.log" >&2 || true; die "The server stopped right after starting."; }
        sleep 0.2
    done
    [ -n "$ready" ] || die "The server did not answer on ${BASE_URL} within 10 seconds."
    # The committed reference result (benchmark/results/go.json) comes from the
    # default 15s stages. A custom duration writes to go-<duration>.json instead.
    local result="${RESULT_FILE:-benchmark/results/go.json}"
    if [ -n "${STAGE_DURATION:-}" ] && [ -z "${RESULT_FILE:-}" ]; then
        # Not in /tmp: k6 installed with snap has a private /tmp.
        result="benchmark/results/go-${STAGE_DURATION}.json"
    fi
    log "Running k6 (summary: ${result})"
    mkdir -p "$(dirname "$result")"
    # k6 exits with 99 when a latency threshold is crossed: expected, not an error.
    k6 run --quiet --summary-export="$result" \
        -e BASE_URL="$BASE_URL" -e STAGE_DURATION="${STAGE_DURATION:-15s}" \
        benchmark/orders.k6.js || {
        code=$?
        [ "$code" -eq 99 ] && log "k6 thresholds crossed (exit 99), results are still valid" || exit "$code"
    }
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
        sed -n '2,13p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'
        exit 1
        ;;
esac
