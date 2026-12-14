"""Render entrypoint that adapts Neon DATABASE_URL to the current Django settings."""

import os
import subprocess
import sys
from urllib.parse import unquote, urlparse


def configure_database_from_url() -> None:
    database_url = os.getenv("DATABASE_URL")
    if not database_url:
        return

    parsed = urlparse(database_url)
    if not parsed.hostname or not parsed.path:
        raise RuntimeError("DATABASE_URL must be a PostgreSQL connection URL")

    os.environ.setdefault("DATABASE_ENGINE", "django.db.backends.postgresql")
    os.environ["DATABASE_NAME"] = parsed.path.lstrip("/")
    os.environ["DATABASE_USER"] = unquote(parsed.username or "")
    os.environ["DATABASE_PASSWORD"] = unquote(parsed.password or "")
    os.environ["DATABASE_HOST"] = parsed.hostname
    os.environ["DATABASE_PORT"] = str(parsed.port or 5432)


def main() -> int:
    configure_database_from_url()
    mode = sys.argv[1] if len(sys.argv) > 1 else "web"
    if mode == "web":
        command = [
            "sh",
            "-c",
            "python manage.py migrate --noinput && python manage.py collectstatic --noinput && gunicorn config.wsgi:application --bind 0.0.0.0:$PORT",
        ]
    elif mode == "worker":
        command = ["celery", "-A", "config", "worker", "--loglevel=info"]
    else:
        raise SystemExit(f"Unknown Render mode: {mode}")
    return subprocess.call(command)


if __name__ == "__main__":
    raise SystemExit(main())
