from __future__ import annotations

import streamlit as st
import streamlit.components.v1 as components

from modules.blogger_publisher import create_post, is_oauth_ready
from modules.storage import load_drafts, now_iso, save_drafts


def _save_result(draft_id: str, result: dict, status: str) -> None:
    drafts = load_drafts()
    for d in drafts:
        if d.get("draft_id") == draft_id:
            d["blogger_post_id"] = result.get("post_id")
            d["blogger_url"] = result.get("url")
            d["published_at"] = now_iso()
            d["status"] = "published" if status == "LIVE" else "draft"
            break
    save_drafts(drafts)


def render() -> None:
    st.title("초안 검토")
    drafts = load_drafts()
    draft_items = [d for d in drafts if d.get("status") != "published"]
    published = [d for d in drafts if d.get("status") == "published"]

    st.subheader("초안 목록")
    if not draft_items:
        st.info("발행 대기 초안이 없습니다.")
    for d in draft_items:
        with st.container(border=True):
            st.write(f"**{d.get('title')}**")
            st.caption(f"생성: {d.get('created_at')} · 소스: {d.get('source_title') or d.get('source_channel')}")
            with st.expander("미리보기"):
                components.html(d.get("html_content", ""), height=600, scrolling=True)
            c1, c2, c3 = st.columns(3)
            if c1.button("Blogger 초안으로 저장", key=f"draft_{d.get('draft_id')}", disabled=not is_oauth_ready()):
                try:
                    result = create_post(d, status="DRAFT")
                    _save_result(d.get("draft_id"), result, "DRAFT")
                    st.success("Blogger 초안으로 저장했습니다.")
                    st.rerun()
                except Exception as exc:
                    st.error(str(exc))
            confirm = c2.checkbox("즉시 발행 확인", key=f"confirm_{d.get('draft_id')}")
            if c2.button("즉시 발행", key=f"live_{d.get('draft_id')}", disabled=(not is_oauth_ready() or not confirm)):
                try:
                    result = create_post(d, status="LIVE")
                    _save_result(d.get("draft_id"), result, "LIVE")
                    st.success("즉시 발행했습니다.")
                    st.rerun()
                except Exception as exc:
                    st.error(str(exc))
            if c3.button("삭제", key=f"delete_{d.get('draft_id')}"):
                drafts = [x for x in load_drafts() if x.get("draft_id") != d.get("draft_id")]
                save_drafts(drafts)
                st.rerun()
            if not is_oauth_ready():
                st.warning("Blogger OAuth 인증 완료 후 발행 버튼을 사용할 수 있습니다.")

    st.divider()
    st.subheader("발행 내역")
    if published:
        for d in published:
            st.write(f"- [{d.get('title')}]({d.get('blogger_url')}) · {d.get('published_at')}")
    else:
        st.info("발행 완료 내역이 없습니다.")
