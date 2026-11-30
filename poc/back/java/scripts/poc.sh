#!/usr/bin/env bash
# Builds, tests and runs the Java (Spring Boot) workflow PoC natively (no Docker).
# Needs a JDK 21: the one on the PATH, or JAVA_HOME, or ~/.local/opt/jdk.
# Maven is not needed: ./mvnw downloads it (version pinned in .mvn/wrapper).
#
#   scripts/poc.sh setup   build the jar (./mvnw package, tests skipped)
#   scripts/poc.sh test    compile with -Xlint:all -Werror, then run all tests
#   scripts/poc.sh serve   start the API on http://127.0.0.1:8000 (Ctrl+C to stop)
#   scripts/poc.sh bench   start a server on a throwaway database and run the k6 benchmark
#   scripts/poc.sh all     setup, test, then bench
#
# Variables: PORT (default 8000), STAGE_DURATION (default 15s), RESULT_FILE (k6 summary path).

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

PORT="${PORT:-8000}"
BASE_URL="http://127.0.0.1:${PORT}"
JAR="target/poc.jar"
JAVA_OPTS="${JAVA_OPTS:--XX:MaxRAMPercentage=75}"
SERVER_PID=""
TMP_DIR=""

log() { printf '\n==> %s\n' "$*"; }
die() { printf 'error: %s\n' "$*" >&2; exit 1; }

need() {
    command -v "$1" >/dev/null 2>&1 || die "'$1' is required. $2"
}

java_major() {
    "$1" -version 2>&1 | awk -F'"' '/version/ { split($2, v, "."); print v[1]; exit }'
}

# Picks a JDK 21 or newer and exports JAVA_HOME for ./mvnw.
find_java() {
    local candidate
    for candidate in "${JAVA_HOME:+$JAVA_HOME/bin/java}" "$(command -v java 2>/dev/null || true)" "$HOME/.local/opt/jdk/bin/java"; do
        [ -n "$candidate" ] && [ -x "$candidate" ] || continue
        if [ "$(java_major "$candidate")" -ge 21 ] 2>/dev/null && [ -x "$(dirname "$candidate")/javac" ]; then
            JAVA_BIN="$candidate"
            JAVA_HOME="$(cd "$(dirname "$candidate")/.." && pwd)"
            export JAVA_HOME
            return 0
        fi
    done
    die "A JDK 21 or newer is required (java and javac). See https://adoptium.net/temurin/releases/?version=21"
}

setup() {
    find_java
    log "Building the jar with $("$JAVA_BIN" -version 2>&1 | head -1)"
    ./mvnw -B -q -DskipTests package
    ls -l "$JAR"
}

run_tests() {
    find_java
    log "Compile (-Xlint:all -Werror) and tests"
    ./mvnw -B verify
}

stop_server() {
    if [ -n "$SERVER_PID" ] && kill -0 "$SERVER_PID" 2>/dev/null; then
        kill "$SERVER_PID" 2>/dev/null || true
        wait "$SERVER_PID" 2>/dev/null || true
    fi
    SERVER_PID=""
    if [ -n "$TMP_DIR" ]; then
        rm -rf "$TMP_DIR"
        TMP_DIR=""
    fi
}

# Starts the jar in the background with DB_PATH=$1 and waits for GET /up.
start_server() {
    find_java
    [ -f "$JAR" ] || setup
    if curl -s -o /dev/null "${BASE_URL}/up" 2>/dev/null; then
        die "Something already answers on ${BASE_URL}. Set PORT to another value."
    fi

    local log_file="$2" begin
    begin="$(date +%s%N)"
    # shellcheck disable=SC2086 # JAVA_OPTS holds several options on purpose.
    PORT="$PORT" DB_PATH="$1" "$JAVA_BIN" $JAVA_OPTS -jar "$JAR" >"$log_file" 2>&1 &
    SERVER_PID=$!

    # JVM start-up is slower than the other stacks: allow 60 s.
    for _ in $(seq 1 300); do
        if curl -s -o /dev/null -f "${BASE_URL}/up"; then
            local end
            end="$(date +%s%N)"
            printf 'Server ready %d ms after start (GET /up answers 200)\n' $(( (end - begin) / 1000000 ))
            grep -m1 'Started PocApplication' "$log_file" || true
            return 0
        fi
        kill -0 "$SERVER_PID" 2>/dev/null || {
            tail -n 30 "$log_file" >&2 || true
            die "The server stopped right after starting."
        }
        sleep 0.2
    done
    die "The server did not answer on ${BASE_URL} within 60 seconds."
}

serve() {
    trap stop_server EXIT INT TERM
    mkdir -p .data
    start_server "$ROOT/.data/poc.sqlite" "$ROOT/.data/server.log"
    log "API ready: POST ${BASE_URL}/api/poc/orders (Ctrl+C to stop, database and log in .data/)"
    printf 'Try:\n  curl -s -X POST %s/api/poc/orders -H "Content-Type: application/json" -H "Accept: application/json" -d '\''{"order_id":"ORD-1","amount":50}'\''\n' "$BASE_URL"
    wait "$SERVER_PID"
}

bench() {
    need k6 "Install it from https://grafana.com/docs/k6/latest/set-up/install-k6/."
    need curl "Install curl."
    trap stop_server EXIT INT TERM
    find_java
    log "Building the jar"
    ./mvnw -B -q -DskipTests package

    TMP_DIR="$(mktemp -d)"
    log "Starting the server on a throwaway database (${TMP_DIR})"
    start_server "$TMP_DIR/poc.sqlite" "$TMP_DIR/server.log"

    # The committed reference result (benchmark/results/java.json) comes from the default 15s
    # stages. A custom duration writes to java-<duration>.json instead.
    local result="${RESULT_FILE:-benchmark/results/java.json}"
    if [ -n "${STAGE_DURATION:-}" ] && [ -z "${RESULT_FILE:-}" ]; then
        # Not in /tmp: k6 installed with snap has a private /tmp.
        result="benchmark/results/java-${STAGE_DURATION}.json"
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
        sed -n '2,12p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'
        exit 1
        ;;
esac
