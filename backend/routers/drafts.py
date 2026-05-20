from __future__ import annotations

from fastapi import APIRouter, HTTPException

router = APIRouter()


@router.get("")
async def list_drafts():
    from modules.storage import load_drafts
    return load_drafts()


@router.post("/{draft_id}/blogger-draft")
async def save_blogger_draft(draft_id: str):
    from modules.storage import load_drafts, save_drafts
    from modules.blogger_publisher import create_post

    drafts = load_drafts()
    draft = next((d for d in drafts if d.get("draft_id") == draft_id), None)
    if not draft:
        raise HTTPException(status_code=404, detail="초안을 찾을 수 없습니다.")
    try:
        result = create_post(draft, status="DRAFT")
        draft["blogger_post_id"] = result.get("post_id")
        draft["blogger_url"] = result.get("url", "")
        draft["status"] = "blogger_draft"
        save_drafts(drafts)
        return {"ok": True, "post_id": result.get("post_id"), "url": result.get("url")}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/{draft_id}/publish")
async def publish_draft(draft_id: str):
    from modules.storage import load_drafts, save_drafts, now_iso
    from modules.blogger_publisher import create_post, publish_draft as do_publish

    drafts = load_drafts()
    draft = next((d for d in drafts if d.get("draft_id") == draft_id), None)
    if not draft:
        raise HTTPException(status_code=404, detail="초안을 찾을 수 없습니다.")
    try:
        if draft.get("blogger_post_id"):
            do_publish(draft["blogger_post_id"])
            url = draft.get("blogger_url", "")
        else:
            result = create_post(draft, status="LIVE")
            draft["blogger_post_id"] = result.get("post_id")
            url = result.get("url", "")
            draft["blogger_url"] = url
        draft["status"] = "published"
        draft["published_at"] = now_iso()
        save_drafts(drafts)
        return {"ok": True, "url": url}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/{draft_id}")
async def delete_draft(draft_id: str):
    from modules.storage import load_drafts, save_drafts
    drafts = load_drafts()
    drafts = [d for d in drafts if d.get("draft_id") != draft_id]
    save_drafts(drafts)
    return {"ok": True}
