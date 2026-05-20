from __future__ import annotations

from typing import Any
from uuid import uuid4

from modules.gemini_writer import generate_post
from modules.storage import load_drafts, load_queue, now_iso, save_drafts, save_queue
from modules.transcript import get_transcript
from modules.youtube_monitor import mark_as_seen


def generate_draft_from_queue(video_id: str, extra_instruction: str = "") -> tuple[bool, str, dict[str, Any] | None]:
    queue = load_queue()
    item = next((x for x in queue if x.get("video_id") == video_id), None)
    if not item:
        return False, "대기열에서 영상을 찾지 못했습니다.", None
    item["status"] = "processing"
    save_queue(queue)
    transcript, error = get_transcript(video_id)
    if not transcript:
        item["status"] = "error"
        item["no_transcript"] = True
        item["error_message"] = error or "자막 없음"
        save_queue(queue)
        return False, item["error_message"], None
    try:
        post = generate_post(item.get("title", ""), transcript, extra_instruction)
        draft = {
            "draft_id": str(uuid4()),
            "source_video_id": video_id,
            "source_title": item.get("title"),
            "source_channel": item.get("channel_name"),
            "source_type": "youtube",
            **post,
            "created_at": now_iso(),
            "blogger_post_id": None,
            "blogger_url": None,
            "published_at": None,
            "status": "draft",
        }
        drafts = load_drafts()
        drafts.insert(0, draft)
        save_drafts(drafts)
        item["status"] = "done"
        item["error_message"] = None
        save_queue(queue)
        mark_as_seen(video_id)
        return True, "초안을 생성했습니다.", draft
    except Exception as exc:
        item["status"] = "error"
        item["error_message"] = str(exc)
        save_queue(queue)
        return False, str(exc), None
