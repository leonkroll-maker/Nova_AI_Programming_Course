"""Shared helpers for the scraper scripts (no third-party imports)."""
import os
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent

# Identifying User-Agent for every outgoing request (polite scraping).
USER_AGENT = ("nova-course-scraper/0.1 (educational; "
              "+https://github.com/leonkroll-maker/Nova_AI_Programming_Course)")


def load_env(path: Path = PROJECT_ROOT / ".env") -> None:
    """Load KEY=VALUE lines from .env; real environment variables take precedence."""
    if not path.exists():
        return
    for line in path.read_text().splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            key, value = line.split("=", 1)
            os.environ.setdefault(key.strip(), value.strip())
