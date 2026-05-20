from __future__ import annotations

import asyncio
import uuid
from typing import Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

router = APIRouter()


class KeywordRequest(BaseModel):
    keyword: str
    extra_context: Optional[str] = ""


class SaveDraftRequest(BaseModel):
    keyword: str
    title: str
    permalink: str
    meta_description: str
    labels: list[str]
    html_content: str


@router.post("/generate")
async def generate_from_keyword(req: KeywordRequest):
    from modules.gemini_writer import generate_from_keyword

    def _run():
        return generate_from_keyword(req.keyword, req.extra_context or "")

    try:
        result = await asyncio.to_thread(_run)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/save")
async def save_keyword_draft(req: SaveDraftRequest):
    from modules.storage import load_drafts, save_drafts, now_iso

    draft = {
        "draft_id": str(uuid.uuid4()),
        "source_video_id": None,
        "source_title": req.keyword,
        "source_channel": None,
        "source_type": "keyword",
        "title": req.title,
        "permalink": req.permalink,
        "meta_description": req.meta_description,
        "labels": req.labels,
        "html_content": req.html_content,
        "created_at": now_iso(),
        "blogger_post_id": None,
        "blogger_url": None,
        "published_at": None,
        "status": "draft",
    }
    drafts = load_drafts()
    drafts.insert(0, draft)
    save_drafts(drafts)
    return {"ok": True, "draft_id": draft["draft_id"]}
