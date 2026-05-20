from __future__ import annotations

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import HTMLResponse

router = APIRouter()

_pending_flow = None


@router.get("/blogger/status")
async def oauth_status():
    from modules.blogger_publisher import is_oauth_ready
    return {"ready": is_oauth_ready()}


@router.get("/blogger/start")
async def start_oauth(request: Request):
    global _pending_flow
    from config import CLIENT_SECRETS_PATH
    from google_auth_oauthlib.flow import Flow

    if not CLIENT_SECRETS_PATH.exists():
        raise HTTPException(status_code=400, detail="client_secrets.json이 없습니다. Settings에서 업로드하세요.")

    SCOPES = ["https://www.googleapis.com/auth/blogger"]
    base_url = str(request.base_url).rstrip("/")
    redirect_uri = f"{base_url}/api/auth/blogger/callback"

    _pending_flow = Flow.from_client_secrets_file(
        str(CLIENT_SECRETS_PATH),
        scopes=SCOPES,
        redirect_uri=redirect_uri,
    )
    auth_url, _ = _pending_flow.authorization_url(prompt="consent", access_type="offline")
    return {"auth_url": auth_url, "redirect_uri": redirect_uri}


@router.get("/blogger/callback")
async def oauth_callback(code: str, state: str = ""):
    global _pending_flow
    from config import TOKEN_PATH

    if not _pending_flow:
        raise HTTPException(status_code=400, detail="OAuth 세션이 만료되었습니다. 다시 시도하세요.")
    try:
        _pending_flow.fetch_token(code=code)
        creds = _pending_flow.credentials
        TOKEN_PATH.write_text(creds.to_json(), encoding="utf-8")
        _pending_flow = None
        return HTMLResponse("""
<!DOCTYPE html>
<html lang="ko">
<head><meta charset="UTF-8"><title>인증 완료</title>
<style>body{font-family:sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;background:#f0fdf4}
.box{text-align:center;padding:2rem;background:white;border-radius:1rem;box-shadow:0 4px 20px rgba(0,0,0,.1)}
h2{color:#16a34a;margin-bottom:.5rem}p{color:#555}</style></head>
<body><div class="box">
<h2>✅ Blogger 인증 완료!</h2>
<p>이 창을 닫고 앱으로 돌아가세요.</p>
<p style="font-size:.85rem;color:#888;margin-top:1rem">token.json이 저장되었습니다.</p>
</div></body></html>
        """)
    except Exception as e:
        _pending_flow = None
        raise HTTPException(status_code=400, detail=f"인증 실패: {e}")
