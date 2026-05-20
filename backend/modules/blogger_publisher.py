from __future__ import annotations

from typing import Any

from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build

from config import CLIENT_SECRETS_PATH, TOKEN_PATH, get_config

SCOPES = ["https://www.googleapis.com/auth/blogger"]


def is_oauth_ready() -> bool:
    return CLIENT_SECRETS_PATH.exists() and TOKEN_PATH.exists()


def get_credentials() -> Credentials:
    if not TOKEN_PATH.exists():
        raise FileNotFoundError("token.json이 없습니다. /setup 페이지에서 OAuth 인증을 완료하세요.")
    creds = Credentials.from_authorized_user_file(str(TOKEN_PATH), SCOPES)
    if creds and creds.expired and creds.refresh_token:
        creds.refresh(Request())
        TOKEN_PATH.write_text(creds.to_json(), encoding="utf-8")
    if not creds or not creds.valid:
        raise RuntimeError("토큰이 유효하지 않습니다. /setup 페이지에서 재인증하세요.")
    return creds


def get_blogger_service():
    creds = get_credentials()
    return build("blogger", "v3", credentials=creds)


def create_post(post_data: dict[str, Any], status: str = "DRAFT") -> dict[str, Any]:
    cfg = get_config()
    blog_id = cfg.get("blogger_blog_id")
    if not blog_id:
        raise RuntimeError("BLOGGER_BLOG_ID가 설정되지 않았습니다.")
    service = get_blogger_service()
    is_draft = status.upper() != "LIVE"
    body = {
        "kind": "blogger#post",
        "blog": {"id": blog_id},
        "title": post_data.get("title", "제목 없음"),
        "content": post_data.get("html_content", ""),
        "labels": post_data.get("labels", []),
        "customMetaData": post_data.get("meta_description", ""),
    }
    result = service.posts().insert(blogId=blog_id, body=body, isDraft=is_draft, fetchBody=False).execute()
    return {
        "post_id": result.get("id"),
        "url": result.get("url"),
        "status": "DRAFT" if is_draft else "LIVE",
        "raw": result,
    }


def publish_draft(post_id: str) -> bool:
    cfg = get_config()
    blog_id = cfg.get("blogger_blog_id")
    if not blog_id:
        raise RuntimeError("BLOGGER_BLOG_ID가 설정되지 않았습니다.")
    service = get_blogger_service()
    service.posts().publish(blogId=blog_id, postId=post_id).execute()
    return True


def get_blog_info() -> dict[str, Any]:
    cfg = get_config()
    blog_id = cfg.get("blogger_blog_id")
    if not blog_id:
        raise RuntimeError("BLOGGER_BLOG_ID가 설정되지 않았습니다.")
    service = get_blogger_service()
    info = service.blogs().get(blogId=blog_id).execute()
    return {
        "name": info.get("name"),
        "url": info.get("url"),
        "posts": info.get("posts", {}).get("totalItems"),
        "id": info.get("id"),
    }
