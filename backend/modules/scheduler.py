from __future__ import annotations

import threading
from datetime import datetime, timedelta

from apscheduler.schedulers.background import BackgroundScheduler

from modules.storage import load_last_check

_scheduler: BackgroundScheduler | None = None
_lock = threading.Lock()


def scheduled_check() -> None:
    """Run channel check. If AUTO_GENERATE is on, generate drafts for new videos.
    If AUTO_PUBLISH is also on, immediately publish each generated draft."""
    try:
        from config import get_config
        from modules.youtube_monitor import check_all_channels
        from modules.storage import load_queue

        cfg = get_config()
        new_count = check_all_channels()

        if not cfg.get("auto_generate") or new_count == 0:
            return

        # Auto-generate drafts for newly added pending items
        queue = load_queue()
        pending = [v for v in queue if v.get("status") == "pending"]
        # Only process the newest `new_count` items (they were inserted at the front)
        targets = pending[:new_count]

        for item in targets:
            _auto_process_item(item["video_id"], cfg)

    except Exception as exc:
        print(f"[scheduler] scheduled_check error: {exc}")


def _auto_process_item(video_id: str, cfg: dict) -> None:
    try:
        from modules.workflows import generate_draft_from_queue
        from modules.blogger_publisher import create_post, is_oauth_ready
        from modules.storage import load_drafts, save_drafts, now_iso

        success, message, draft = generate_draft_from_queue(video_id)
        if not success or draft is None:
            print(f"[auto] draft generation failed for {video_id}: {message}")
            return

        print(f"[auto] draft generated: {draft.get('title')}")

        if cfg.get("auto_publish") and is_oauth_ready():
            try:
                result = create_post(draft, status="LIVE")
                drafts = load_drafts()
                for d in drafts:
                    if d.get("draft_id") == draft["draft_id"]:
                        d["blogger_post_id"] = result.get("post_id")
                        d["blogger_url"] = result.get("url", "")
                        d["status"] = "published"
                        d["published_at"] = now_iso()
                        break
                save_drafts(drafts)
                print(f"[auto] published: {result.get('url')}")
            except Exception as pub_exc:
                print(f"[auto] publish failed for {video_id}: {pub_exc}")
    except Exception as exc:
        print(f"[auto] _auto_process_item error for {video_id}: {exc}")


def start_scheduler() -> None:
    global _scheduler
    with _lock:
        if _scheduler and _scheduler.running:
            return
        from config import get_config
        cfg = get_config()
        interval = max(10, int(cfg.get("check_interval_minutes") or 30))
        _scheduler = BackgroundScheduler(timezone="Asia/Seoul")
        _scheduler.add_job(
            scheduled_check,
            "interval",
            minutes=interval,
            id="youtube_check",
            replace_existing=True,
            next_run_time=datetime.now() + timedelta(seconds=30),
        )
        _scheduler.start()
        print(f"[scheduler] started | interval={interval}m auto_generate={cfg.get('auto_generate')} auto_publish={cfg.get('auto_publish')}")


def stop_scheduler() -> None:
    global _scheduler
    with _lock:
        if _scheduler and _scheduler.running:
            _scheduler.shutdown(wait=False)
            _scheduler = None


def restart_scheduler() -> None:
    stop_scheduler()
    start_scheduler()


def trigger_check() -> None:
    t = threading.Thread(target=scheduled_check, daemon=True)
    t.start()


def get_next_run_time() -> str | None:
    if not _scheduler or not _scheduler.running:
        return None
    job = _scheduler.get_job("youtube_check")
    if not job or not job.next_run_time:
        return None
    return job.next_run_time.strftime("%Y-%m-%d %H:%M:%S")


def get_last_check_time() -> str | None:
    return load_last_check().get("last_check")
