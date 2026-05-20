from __future__ import annotations

import asyncio
from typing import Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

router = APIRouter()


class GenerateRequest(BaseModel):
    extra_instruction: Optional[str] = ""


@router.get("")
async def list_queue():
    from modules.storage import load_queue
    return load_queue()


@router.post("/{video_id}/generate")
async def generate_draft(video_id: str, req: GenerateRequest):
    from modules.workflows import generate_draft_from_queue

    def _run():
        return generate_draft_from_queue(video_id, req.extra_instruction or "")

    success, message, draft = await asyncio.to_thread(_run)
    if not success:
        raise HTTPException(status_code=400, detail=message)
    return {"ok": True, "message": message, "draft": draft}


@router.delete("/{video_id}")
async def remove_from_queue(video_id: str):
    from modules.storage import load_queue, save_queue
    queue = load_queue()
    queue = [v for v in queue if v.get("video_id") != video_id]
    save_queue(queue)
    return {"ok": True}
