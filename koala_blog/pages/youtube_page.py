from __future__ import annotations

import pandas as pd
import streamlit as st

from modules.storage import load_channels, load_queue, save_channels
from modules.youtube_monitor import add_channel, check_all_channels, get_channel_id


def render() -> None:
    st.title("YouTube 채널 관리")
    channels = load_channels()
    st.subheader("채널 목록")
    if channels:
        for idx, ch in enumerate(channels):
            cols = st.columns([3, 4, 1, 2, 1])
            cols[0].write(ch.get("channel_name") or "알 수 없음")
            cols[1].caption(ch.get("handle_url"))
            active = cols[2].toggle("활성", value=bool(ch.get("active", True)), key=f"active_{idx}")
            if active != ch.get("active", True):
                channels[idx]["active"] = active
                save_channels(channels)
                st.rerun()
            cols[3].caption("마지막 체크: " + str(ch.get("last_checked") or "없음"))
            if cols[4].button("삭제", key=f"del_{idx}"):
                channels.pop(idx)
                save_channels(channels)
                st.rerun()
            if ch.get("last_error"):
                st.warning(f"{ch.get('channel_name')}: {ch.get('last_error')}")
    else:
        st.info("등록된 채널이 없습니다.")

    st.divider()
    st.subheader("채널 추가")
    url = st.text_input("YouTube 채널 URL 또는 핸들", placeholder="https://www.youtube.com/@새벽에온주호")
    manual_id = st.text_input("채널 ID 직접 입력 (자동 추출 실패 시)", placeholder="UC...")
    col1, col2 = st.columns(2)
    if col1.button("채널 추가", type="primary"):
        if not url.strip():
            st.warning("채널 URL을 입력해 주세요.")
        else:
            ok, msg = add_channel(url, manual_id.strip() or None)
            if ok:
                st.success(msg)
                st.rerun()
            else:
                st.error(msg)
    if col2.button("전체 채널 즉시 체크"):
        with st.spinner("RSS 확인 중입니다..."):
            try:
                count = check_all_channels()
                st.success(f"신규 영상 {count}개를 감지했습니다.")
                st.rerun()
            except Exception as exc:
                st.error(str(exc))

    st.divider()
    st.subheader("최근 감지 영상")
    recent = load_queue()[:20]
    if recent:
        st.dataframe(pd.DataFrame(recent)[["title", "channel_name", "detected_at", "status"]], use_container_width=True)
    else:
        st.info("최근 감지 영상이 없습니다.")
