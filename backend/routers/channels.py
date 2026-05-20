from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

router = APIRouter()


class AddChannelRequest(BaseModel):
    handle_url: str
    channel_id_override: Optional[str] = None


@router.get("")
async def list_channels():
    from modules.storage import load_channels
    return load_channels()


@router.post("")
async def add_channel(req: AddChannelRequest):
    from modules.youtube_monitor import add_channel
    success, message = add_channel(req.handle_url, req.channel_id_override)
    if not success:
        raise HTTPException(status_code=400, detail=message)
    return {"ok": True, "message": message}


@router.delete("/{channel_id}")
async def remove_channel(channel_id: str):
    from modules.storage import load_channels, save_channels
    channels = load_channels()
    channels = [c for c in channels if c.get("channel_id") != channel_id]
    save_channels(channels)
    return {"ok": True}


@router.patch("/{channel_id}/toggle")
async def toggle_channel(channel_id: str):
    from modules.storage import load_channels, save_channels
    channels = load_channels()
    for c in channels:
        if c.get("channel_id") == channel_id:
            c["active"] = not c.get("active", True)
            break
    save_channels(channels)
    return {"ok": True}


@router.post("/check")
async def check_channels():
    from modules.scheduler import trigger_check
    trigger_check()
    return {"ok": True, "message": "채널 체크를 시작했습니다."}
