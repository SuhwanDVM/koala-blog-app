from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, HTTPException, UploadFile, File
from pydantic import BaseModel

router = APIRouter()


class SettingsRequest(BaseModel):
    gemini_api_key: Optional[str] = None
    blogger_blog_id: Optional[str] = None
    check_interval_minutes: Optional[int] = None
    default_post_status: Optional[str] = None
    auto_generate: Optional[bool] = None
    auto_publish: Optional[bool] = None


@router.get("")
async def get_settings():
    from config import get_config, validate_config
    config = get_config()
    validation = validate_config()
    key = config.get("gemini_api_key", "")
    masked_key = (key[:8] + "..." + key[-4:]) if len(key) > 12 else ("****" if key else "")
    return {
        "gemini_api_key_masked": masked_key,
        "gemini_api_key_set": bool(key),
        "blogger_blog_id": config.get("blogger_blog_id", ""),
        "check_interval_minutes": config.get("check_interval_minutes", 30),
        "default_post_status": config.get("default_post_status", "DRAFT"),
        "auto_generate": config.get("auto_generate", False),
        "auto_publish": config.get("auto_publish", False),
        "validation": validation,
    }


@router.post("")
async def save_settings(req: SettingsRequest):
    from config import get_config, write_env
    from modules.scheduler import restart_scheduler
    current = get_config()
    write_env(
        gemini_api_key=req.gemini_api_key if req.gemini_api_key is not None else current.get("gemini_api_key", ""),
        blogger_blog_id=req.blogger_blog_id if req.blogger_blog_id is not None else current.get("blogger_blog_id", ""),
        check_interval_minutes=req.check_interval_minutes if req.check_interval_minutes is not None else current.get("check_interval_minutes", 30),
        default_post_status=req.default_post_status if req.default_post_status is not None else current.get("default_post_status", "DRAFT"),
        auto_generate=req.auto_generate if req.auto_generate is not None else current.get("auto_generate", False),
        auto_publish=req.auto_publish if req.auto_publish is not None else current.get("auto_publish", False),
    )
    # Restart scheduler to pick up new interval
    restart_scheduler()
    return {"ok": True}


@router.post("/test-gemini")
async def test_gemini():
    from modules.gemini_writer import test_connection
    try:
        ok = test_connection()
        if not ok:
            raise HTTPException(status_code=400, detail="Gemini API 응답 없음")
        return {"ok": True}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/test-blogger")
async def test_blogger():
    from modules.blogger_publisher import get_blog_info, is_oauth_ready
    if not is_oauth_ready():
        raise HTTPException(status_code=400, detail="OAuth 설정이 필요합니다. Setup 페이지를 확인하세요.")
    try:
        info = get_blog_info()
        return {"ok": True, "blog": info}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/upload-secrets")
async def upload_secrets(file: UploadFile = File(...)):
    import json
    from config import CLIENT_SECRETS_PATH
    content = await file.read()
    try:
        json.loads(content)
    except Exception:
        raise HTTPException(status_code=400, detail="유효하지 않은 JSON 파일입니다.")
    CLIENT_SECRETS_PATH.write_bytes(content)
    return {"ok": True}
