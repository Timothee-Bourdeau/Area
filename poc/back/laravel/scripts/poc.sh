#!/usr/bin/env bash
# Installs and runs the Laravel workflow PoC.
#
#   scripts/poc.sh setup   install dependencies, create .env and the app key, migrate
#   scripts/poc.sh test    lint, static analysis and tests
#   scripts/poc.sh serve   start the API on http://127.0.0.1:8000 (Ctrl+C to stop)
#   scripts/poc.sh bench   start a server on a throwaway database and run the k6 benchmark
#   scripts/poc.sh all     setup, test, then bench
#
# Variables: PORT (default 8000), WORKERS (default 4), STAGE_DURATION (default 15s),
#            RESULT_FILE (k6 summary path).

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

PORT="${PORT:-8000}"
WORKERS="${WORKERS:-4}"
BASE_URL="http://127.0.0.1:${PORT}"
BENCH_DB="${TMPDIR:-/tmp}/poc_bench.sqlite"
SERVER_PID=""

log() { printf '\n==> %s\n' "$*"; }
die() { printf 'error: %s\n' "$*" >&2; exit 1; }

need() {
    command -v "$1" >/dev/null 2>&1 || die "'$1' is required. $2"
}

check_php() {
    need php "Install PHP 8.3 or newer."
    need composer "See https://getcomposer.org/download/."
    php -r 'exit(version_compare(PHP_VERSION, "8.3.0", ">=") ? 0 : 1);' \
        || die "PHP 8.3 or newer is required (found $(php -r 'echo PHP_VERSION;'))."
}

setup() {
    check_php
    log "Installing PHP dependencies"
    composer install --no-interaction --prefer-dist

    if [ ! -f .env ]; then
        log "Creating .env"
        cp .env.example .env
    fi

    if ! grep -q '^APP_KEY=.\+' .env; then
        log "Generating the application key"
        php artisan key:generate --no-interaction
    fi

    if [ ! -f database/database.sqlite ]; then
        touch database/database.sqlite
    fi

    log "Running migrations"
    php artisan migrate --force --no-interaction
}

run_tests() {
    check_php
    [ -d vendor ] || die "Dependencies are missing. Run: scripts/poc.sh setup"

    log "Lint (pint)"
    vendor/bin/pint --test

    log "Static analysis (phpstan)"
    vendor/bin/phpstan analyse --no-progress --memory-limit=1G

    log "Tests"
    php artisan config:clear >/dev/null
    php artisan test
}

# Runs the PHP built-in server from public/. `php artisan serve` does not pass
# DB_DATABASE through to the server, so the benchmark could hit the wrong database.
start_server() {
    check_php
    [ -d vendor ] || die "Dependencies are missing. Run: scripts/poc.sh setup"

    if curl -s -o /dev/null "${BASE_URL}/up" 2>/dev/null; then
        die "Something already answers on ${BASE_URL}. Set PORT to another value."
    fi

    ( cd public && exec env PHP_CLI_SERVER_WORKERS="$WORKERS" \
        php -S "127.0.0.1:${PORT}" ../vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php \
        >/dev/null 2>&1 ) &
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
    [ -f .env ] || die "Missing .env. Run: scripts/poc.sh setup"
    trap stop_server EXIT INT TERM
    start_server
    log "API ready: POST ${BASE_URL}/api/poc/orders (Ctrl+C to stop)"
    printf 'Try:\n  curl -s -X POST %s/api/poc/orders -H "Content-Type: application/json" -H "Accept: application/json" -d '\''{"order_id":"ORD-1","amount":1500}'\''\n' "$BASE_URL"
    wait "$SERVER_PID"
}

bench() {
    need k6 "Install it from https://grafana.com/docs/k6/latest/set-up/install-k6/."
    [ -f .env ] || die "Missing .env. Run: scripts/poc.sh setup"

    log "Preparing a throwaway database (${BENCH_DB})"
    rm -f "$BENCH_DB"
    touch "$BENCH_DB"
    export APP_ENV=production APP_DEBUG=false LOG_LEVEL=error DB_DATABASE="$BENCH_DB"
    php artisan migrate --force --no-interaction >/dev/null

    trap stop_server EXIT INT TERM
    log "Starting the server (${WORKERS} workers)"
    start_server

    # The committed reference result (benchmark/results/laravel.json) comes from the
    # default 15s stages. A custom duration writes to laravel-<duration>.json instead.
    local result="${RESULT_FILE:-benchmark/results/laravel.json}"
    if [ -n "${STAGE_DURATION:-}" ] && [ -z "${RESULT_FILE:-}" ]; then
        # Not in /tmp: k6 installed with snap has a private /tmp.
        result="benchmark/results/laravel-${STAGE_DURATION}.json"
    fi

    log "Running k6 (summary: ${result})"
    mkdir -p "$(dirname "$result")"
    k6 run --quiet --summary-export="$result" \
        -e BASE_URL="$BASE_URL" -e STAGE_DURATION="${STAGE_DURATION:-15s}" \
        benchmark/orders.k6.js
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
