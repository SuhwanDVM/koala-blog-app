from __future__ import annotations

import streamlit as st

from config import validate_config
from modules.scheduler import get_next_run_time, start_scheduler
from modules.storage import init_data_files
from pages import dashboard, drafts_page, keyword_page, settings_page, youtube_page

st.set_page_config(page_title="코알라 자동화", page_icon="🐨", layout="wide")
init_data_files()
start_scheduler(st.session_state)

PAGES = {
    "대시보드": dashboard.render,
    "YouTube 모니터": youtube_page.render,
    "키워드 리서치": keyword_page.render,
    "초안 검토": drafts_page.render,
    "설정": settings_page.render,
}

st.sidebar.title("코알라 자동화")
selected = st.sidebar.radio("메뉴", list(PAGES.keys()), label_visibility="collapsed")

status = validate_config()
st.sidebar.divider()
st.sidebar.caption("시스템 상태")
st.sidebar.write("Gemini API: " + ("정상" if status["gemini_api_key"] else "설정 필요"))
st.sidebar.write("Blogger OAuth: " + ("인증됨" if status["token_json"] else "인증 필요"))
st.sidebar.write("다음 체크: " + (get_next_run_time(st.session_state) or "확인 중"))

PAGES[selected]()
