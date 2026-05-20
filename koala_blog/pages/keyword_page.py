from __future__ import annotations

from uuid import uuid4

import streamlit as st
import streamlit.components.v1 as components

from config import get_config
from modules.blogger_publisher import create_post, is_oauth_ready
from modules.gemini_writer import generate_from_keyword
from modules.storage import load_drafts, now_iso, save_drafts


def _to_draft(post, keyword):
    return {
        "draft_id": str(uuid4()),
        "source_video_id": None,
        "source_title": keyword,
        "source_channel": "키워드 리서치",
        "source_type": "keyword",
        **post,
        "created_at": now_iso(),
        "blogger_post_id": None,
        "blogger_url": None,
        "published_at": None,
        "status": "draft",
    }


def render() -> None:
    st.title("키워드 리서치")
    keyword = st.text_input("키워드", placeholder="비트코인 반감기 2024")
    extra = st.text_area("추가 지시사항", placeholder="입문자 관점에서 쉽게", height=100)
    if st.button("포스트 생성", type="primary"):
        if not keyword.strip():
            st.warning("키워드를 입력해 주세요.")
        else:
            with st.spinner("Gemini로 포스트를 생성 중입니다..."):
                try:
                    st.session_state["keyword_post"] = generate_from_keyword(keyword, extra)
                    st.session_state["keyword_value"] = keyword
                    st.success("포스트 생성 완료")
                except Exception as exc:
                    st.error(str(exc))
    post = st.session_state.get("keyword_post")
    if post:
        st.subheader("생성 결과")
        st.write(f"제목: {post.get('title')}")
        st.write(f"퍼머링크: {post.get('permalink')}")
        st.write(f"메타 설명: {post.get('meta_description')}")
        st.write("라벨: " + ", ".join(post.get("labels", [])))
        components.html(post.get("html_content", ""), height=650, scrolling=True)
        col1, col2 = st.columns(2)
        if col1.button("초안 저장"):
            drafts = load_drafts()
            draft = _to_draft(post, st.session_state.get("keyword_value", keyword))
            drafts.insert(0, draft)
            save_drafts(drafts)
            st.success("초안으로 저장했습니다.")
        if col2.button("Blogger 초안으로 발행", disabled=not is_oauth_ready()):
            try:
                result = create_post(post, status="DRAFT")
                st.success(f"Blogger 초안 저장 완료: {result.get('url')}")
            except Exception as exc:
                st.error(str(exc))
        if not is_oauth_ready():
            st.warning("Blogger 발행은 설정 페이지에서 OAuth 인증 완료 후 사용할 수 있습니다.")
