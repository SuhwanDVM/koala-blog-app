from __future__ import annotations

from datetime import datetime

import streamlit as st

from config import validate_config
from modules.blogger_publisher import is_oauth_ready
from modules.scheduler import get_last_check_time, get_next_run_time
from modules.storage import load_channels, load_drafts, load_queue
from modules.workflows import generate_draft_from_queue
from modules.youtube_monitor import check_all_channels


def _month_count(items, key="created_at"):
    now = datetime.now()
    count = 0
    for item in items:
        try:
            dt = datetime.fromisoformat(str(item.get(key, "")))
            if dt.year == now.year and dt.month == now.month:
                count += 1
        except Exception:
            pass
    return count


def render() -> None:
    st.title("코알라 블로그 자동화 대시보드")
    cfg_ok = validate_config()
    if not cfg_ok["env_file"] or not cfg_ok["gemini_api_key"] or not cfg_ok["client_secrets_json"]:
        st.warning("설정 안내: .env 파일에 Gemini API 키와 Blogger 블로그 ID를 입력하고, client_secrets.json을 프로젝트 루트에 배치한 뒤 설정 페이지에서 OAuth 인증을 완료해 주세요.")

    drafts = load_drafts()
    queue = load_queue()
    channels = load_channels()
    c1, c2, c3, c4 = st.columns(4)
    c1.metric("이번 달 생성 포스트", _month_count(drafts))
    c2.metric("발행 완료", len([d for d in drafts if d.get("status") == "published"]))
    c3.metric("대기 중", len([q for q in queue if q.get("status") == "pending"]))
    c4.metric("모니터링 채널", len([c for c in channels if c.get("active", True)]))

    left, right = st.columns([2, 1])
    with left:
        st.subheader("처리 대기열")
        pending = [q for q in queue if q.get("status") == "pending"]
        if not pending:
            st.info("현재 처리 대기 중인 영상이 없습니다.")
        for item in pending[:20]:
            with st.container(border=True):
                st.write(f"**{item.get('title')}**")
                st.caption(f"{item.get('channel_name')} · 감지: {item.get('detected_at')}")
                extra = st.text_area("추가 지시사항", key=f"extra_{item.get('video_id')}", height=80)
                if st.button("글 생성", key=f"gen_{item.get('video_id')}"):
                    with st.spinner("자막 추출 및 Gemini 포스트 생성 중입니다..."):
                        ok, msg, _draft = generate_draft_from_queue(item.get("video_id"), extra)
                    if ok:
                        st.success(msg)
                        st.rerun()
                    else:
                        st.error(msg)
    with right:
        st.subheader("시스템 상태")
        st.write("Gemini API: " + ("정상" if cfg_ok["gemini_api_key"] else "설정 필요"))
        st.write("Blogger API 인증: " + ("완료" if is_oauth_ready() else "필요"))
        st.write("YouTube RSS 모니터: 실행 중")
        st.write("마지막 체크: " + str(get_last_check_time() or "없음"))
        st.write("다음 자동 체크: " + str(get_next_run_time(st.session_state) or "확인 중"))

    st.divider()
    if st.button("지금 체크", type="primary"):
        with st.spinner("모든 채널 RSS를 확인 중입니다..."):
            try:
                new_count = check_all_channels()
                st.success(f"신규 영상 {new_count}개를 감지했습니다.")
                st.rerun()
            except Exception as exc:
                st.error(f"체크 실패: {exc}")
