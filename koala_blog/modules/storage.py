from __future__ import annotations

import json
from datetime import datetime
from pathlib import Path
from typing import Any

from config import DATA_DIR, DEFAULT_CHANNEL, ENV_EXAMPLE_PATH, PROMPTS_DIR


def now_iso() -> str:
    return datetime.now().replace(microsecond=0).isoformat()


def ensure_directories() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    PROMPTS_DIR.mkdir(parents=True, exist_ok=True)


def read_json(path: Path, default: Any) -> Any:
    try:
        if not path.exists():
            return default
        text = path.read_text(encoding="utf-8").strip()
        if not text:
            return default
        return json.loads(text)
    except Exception:
        return default


def write_json(path: Path, data: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    tmp.replace(path)


def init_data_files() -> None:
    ensure_directories()
    channels_path = DATA_DIR / "channels.json"
    seen_path = DATA_DIR / "seen_videos.json"
    queue_path = DATA_DIR / "queue.json"
    drafts_path = DATA_DIR / "drafts.json"
    last_check_path = DATA_DIR / "last_check.json"

    if not channels_path.exists():
        ch = dict(DEFAULT_CHANNEL)
        ch["added_at"] = now_iso()
        write_json(channels_path, [ch])
    if not seen_path.exists():
        write_json(seen_path, {"video_ids": [], "updated_at": now_iso()})
    if not queue_path.exists():
        write_json(queue_path, [])
    if not drafts_path.exists():
        write_json(drafts_path, [])
    if not last_check_path.exists():
        write_json(last_check_path, {"last_check": None, "last_result": None})


def load_channels() -> list[dict[str, Any]]:
    init_data_files()
    data = read_json(DATA_DIR / "channels.json", [])
    return data if isinstance(data, list) else []


def save_channels(channels: list[dict[str, Any]]) -> None:
    write_json(DATA_DIR / "channels.json", channels)


def load_queue() -> list[dict[str, Any]]:
    init_data_files()
    data = read_json(DATA_DIR / "queue.json", [])
    return data if isinstance(data, list) else []


def save_queue(queue: list[dict[str, Any]]) -> None:
    write_json(DATA_DIR / "queue.json", queue)


def load_drafts() -> list[dict[str, Any]]:
    init_data_files()
    data = read_json(DATA_DIR / "drafts.json", [])
    return data if isinstance(data, list) else []


def save_drafts(drafts: list[dict[str, Any]]) -> None:
    write_json(DATA_DIR / "drafts.json", drafts)


def load_seen() -> dict[str, Any]:
    init_data_files()
    data = read_json(DATA_DIR / "seen_videos.json", {"video_ids": [], "updated_at": now_iso()})
    if not isinstance(data, dict) or "video_ids" not in data:
        data = {"video_ids": [], "updated_at": now_iso()}
    return data


def save_seen(seen: dict[str, Any]) -> None:
    seen["video_ids"] = list(dict.fromkeys(seen.get("video_ids", [])))[-500:]
    seen["updated_at"] = now_iso()
    write_json(DATA_DIR / "seen_videos.json", seen)


def save_last_check(result: Any = None) -> None:
    write_json(DATA_DIR / "last_check.json", {"last_check": now_iso(), "last_result": result})


def load_last_check() -> dict[str, Any]:
    init_data_files()
    return read_json(DATA_DIR / "last_check.json", {"last_check": None, "last_result": None})
