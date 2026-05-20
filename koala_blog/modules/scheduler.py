from __future__ import annotations

from datetime import datetime, timedelta
from typing import Any

from apscheduler.schedulers.background import BackgroundScheduler

from config import get_config
from modules.youtube_monitor import check_all_channels
from modules.storage import load_last_check


def scheduled_check() -> None:
    try:
        check_all_channels()
    except Exception:
        pass


def start_scheduler(session_state: Any) -> BackgroundScheduler:
    cfg = get_config()
    interval = max(10, int(cfg.get("check_interval_minutes") or 30))
    scheduler = session_state.get("koala_scheduler")
    current_interval = session_state.get("koala_scheduler_interval")
    if scheduler and getattr(scheduler, "running", False) and current_interval == interval:
        return scheduler
    if scheduler and getattr(scheduler, "running", False):
        scheduler.shutdown(wait=False)
    scheduler = BackgroundScheduler(timezone="Asia/Seoul")
    scheduler.add_job(scheduled_check, "interval", minutes=interval, id="youtube_check", replace_existing=True, next_run_time=datetime.now() + timedelta(seconds=10))
    scheduler.start()
    session_state["koala_scheduler"] = scheduler
    session_state["koala_scheduler_interval"] = interval
    return scheduler


def get_next_run_time(session_state: Any) -> str | None:
    scheduler = session_state.get("koala_scheduler")
    if not scheduler:
        return None
    job = scheduler.get_job("youtube_check")
    if not job or not job.next_run_time:
        return None
    return job.next_run_time.strftime("%Y-%m-%d %H:%M:%S")


def get_last_check_time() -> str | None:
    return load_last_check().get("last_check")
