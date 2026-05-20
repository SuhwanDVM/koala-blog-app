from __future__ import annotations

import subprocess
import sys
from pathlib import Path

import streamlit as st

from config import CLIENT_SECRETS_PATH, get_config, validate_config, write_env
from modules.blogger_publisher import get_blog_info
from modules.gemini_writer import test_connection


def render() -> None:
    st.title("설정")
    cfg = get_config()
    status = validate_config()

    # ── Gemini API ──────────────────────────────────────────────
    st.subheader("Gemini API 설정")
    gemini_key = st.text_input("API 키", value=cfg.get("gemini_api_key", ""), type="password")
    if st.button("Gemini 연결 테스트"):
        ok, msg = test_connection(gemini_key)
        if ok:
            st.success(f"연결 성공: {msg}")
        else:
            st.error(msg)

    # ── Blogger 설정 ────────────────────────────────────────────
    st.subheader("Blogger 설정")
    blog_id = st.text_input("Blogger 블로그 ID", value=cfg.get("blogger_blog_id", ""))
    uploaded = st.file_uploader("client_secrets.json 업로드", type=["json"])
    if uploaded is not None:
        CLIENT_SECRETS_PATH.write_bytes(uploaded.getvalue())
        st.success("client_secrets.json을 저장했습니다.")
    st.write("client_secrets.json 상태: " + ("있음" if CLIENT_SECRETS_PATH.exists() else "없음"))

    # ── Blogger OAuth 인증 상태 표시 ────────────────────────────
    # Streamlit 스크립트 재실행 사이클과 충돌하므로 앱 내부에서 직접 OAuth를 실행하지 않습니다.
    # 대신 auth_setup.py를 터미널에서 1회 실행하도록 안내합니다.
    token_exists = Path("token.json").exists()
    secrets_exists = Path("client_secrets.json").exists()

    if token_exists:
        st.success("✅ Blogger 인증 완료 (token.json 존재)")
    elif not secrets_exists:
        st.error("❌ client_secrets.json 파일이 없습니다. 프로젝트 루트에 배치해주세요.")
    else:
        st.warning("⚠️ Blogger 인증이 필요합니다.")
        st.info(
            "터미널에서 아래 명령어를 실행하세요. 브라우저가 열리면 Google 계정으로 로그인하면 됩니다.\n\n"
            "```\npython auth_setup.py\n```\n\n"
            "완료 후 아래 버튼을 눌러 상태를 새로고침하세요."
        )
        if st.button("🔄 인증 상태 새로고침"):
            st.rerun()

    # ── Blogger 연결 확인 ────────────────────────────────────────
    if st.button("Blogger 연결 확인", disabled=not status.get("token_json")):
        try:
            info = get_blog_info()
            st.success(f"블로그 연결 성공: {info.get('name')} / {info.get('url')} / 포스트 {info.get('posts')}개")
        except Exception as exc:
            st.error(str(exc))

    # ── 스케줄 설정 ─────────────────────────────────────────────
    st.subheader("스케줄 설정")
    interval = st.slider(
        "자동 체크 주기(분)",
        min_value=10,
        max_value=120,
        value=int(cfg.get("check_interval_minutes") or 30),
        step=5,
    )
    default_status = st.radio(
        "포스트 기본 상태",
        ["DRAFT", "LIVE"],
        index=0 if cfg.get("default_post_status") == "DRAFT" else 1,
        format_func=lambda x: "초안" if x == "DRAFT" else "즉시 발행",
    )
    if st.button("설정 저장", type="primary"):
        write_env(gemini_key, blog_id, interval, default_status)
        st.success("설정을 저장했습니다. 스케줄 변경은 앱 새로고침 후 반영됩니다.")
