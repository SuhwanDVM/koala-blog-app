from __future__ import annotations

import os
from pathlib import Path
from typing import Any

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
PROMPTS_DIR = BASE_DIR / "prompts"
ENV_PATH = BASE_DIR / ".env"
ENV_EXAMPLE_PATH = BASE_DIR / ".env.example"
CLIENT_SECRETS_PATH = BASE_DIR / "client_secrets.json"
TOKEN_PATH = BASE_DIR / "token.json"

DEFAULT_CHANNEL = {
    "handle_url": "https://www.youtube.com/@새벽에온주호",
    "channel_id": None,
    "channel_name": "새벽에온주호",
    "active": True,
    "added_at": None,
    "last_checked": None,
}


def safe_int(value: str | None, default: int) -> int:
    try:
        return int(value) if value not in (None, "") else default
    except ValueError:
        return default


def get_config() -> dict[str, Any]:
    load_dotenv(ENV_PATH)
    default_status = os.getenv("DEFAULT_POST_STATUS", "DRAFT").upper().strip()
    if default_status not in {"DRAFT", "LIVE"}:
        default_status = "DRAFT"
    return {
        "base_dir": BASE_DIR,
        "data_dir": DATA_DIR,
        "prompts_dir": PROMPTS_DIR,
        "gemini_api_key": os.getenv("GEMINI_API_KEY", "").strip(),
        "blogger_blog_id": os.getenv("BLOGGER_BLOG_ID", "").strip(),
        "check_interval_minutes": safe_int(os.getenv("CHECK_INTERVAL_MINUTES"), 30),
        "default_post_status": default_status,
        "client_secrets_path": CLIENT_SECRETS_PATH,
        "token_path": TOKEN_PATH,
        "env_path": ENV_PATH,
        "env_example_path": ENV_EXAMPLE_PATH,
    }


def validate_config() -> dict[str, bool]:
    cfg = get_config()
    return {
        "gemini_api_key": bool(cfg["gemini_api_key"]),
        "blogger_blog_id": bool(cfg["blogger_blog_id"]),
        "client_secrets_json": CLIENT_SECRETS_PATH.exists(),
        "token_json": TOKEN_PATH.exists(),
        "env_file": ENV_PATH.exists(),
    }


def write_env(gemini_api_key: str, blogger_blog_id: str, check_interval_minutes: int, default_post_status: str) -> None:
    default_post_status = default_post_status.upper()
    if default_post_status not in {"DRAFT", "LIVE"}:
        default_post_status = "DRAFT"
    content = f"""# Google Gemini API 키 (aistudio.google.com에서 발급)\nGEMINI_API_KEY={gemini_api_key.strip()}\n\n# Blogger 블로그 ID\nBLOGGER_BLOG_ID={blogger_blog_id.strip()}\n\n# 자동 체크 주기 (분 단위)\nCHECK_INTERVAL_MINUTES={int(check_interval_minutes)}\n\n# 포스트 기본 발행 상태: DRAFT 또는 LIVE\nDEFAULT_POST_STATUS={default_post_status}\n"""
    ENV_PATH.write_text(content, encoding="utf-8")
