# -*- coding: utf-8 -*-
# Gemini API를 호출하여 블로그 포스트를 생성하는 모듈

import re
from pathlib import Path
import google.generativeai as genai
from config import get_config

PROMPT_PATH = Path("prompts/koala_prompt.txt")


def _get_model():
    cfg = get_config()
    api_key = cfg.get("gemini_api_key")
    if not api_key:
        raise RuntimeError("GEMINI_API_KEY가 .env에 없습니다.")
    genai.configure(api_key=api_key)
    return genai.GenerativeModel("gemini-2.5-flash")


def _load_prompt() -> str:
    if PROMPT_PATH.exists():
        return PROMPT_PATH.read_text(encoding="utf-8")
    return "당신은 암호화폐 교육 블로그 라이터입니다. 입력된 내용을 바탕으로 한국어 블로그 포스트를 작성하세요."


def _parse_response(text: str) -> dict:
    result = {
        "title": "",
        "permalink": "",
        "meta_description": "",
        "labels": [],
        "html_content": "",
    }

    m = re.search(r"[-*]*\s*제목\s*:\s*(.+)", text)
    if m:
        result["title"] = m.group(1).strip()

    m = re.search(r"[-*]*\s*커스텀 퍼머링크\s*:\s*(.+)", text)
    if m:
        result["permalink"] = m.group(1).strip()

    m = re.search(r"[-*]*\s*메타 설명\s*:\s*(.+)", text)
    if m:
        result["meta_description"] = m.group(1).strip()

    m = re.search(r"[-*]*\s*라벨\s*:\s*(.+)", text)
    if m:
        labels_str = m.group(1).strip()
        result["labels"] = [lb.strip() for lb in labels_str.split(",") if lb.strip()]

    m = re.search(r"```html(.+?)```", text, re.DOTALL)
    if m:
        result["html_content"] = m.group(1).strip()
    else:
        result["html_content"] = text

    if not result["title"]:
        result["title"] = "코알라 블로그 포스트"

    return result


def generate_post(video_title: str, transcript: str, extra_instruction: str = "") -> dict:
    model = _get_model()
    system_prompt = _load_prompt()
    user_message = f"영상 제목: {video_title}\n\n자막 전문:\n{transcript}"
    if extra_instruction:
        user_message += f"\n\n추가 지시사항: {extra_instruction}"
    try:
        response = model.generate_content(
            system_prompt + "\n\n" + user_message,
            generation_config={"temperature": 0.7, "max_output_tokens": 8192},
        )
        return _parse_response(response.text)
    except Exception as e:
        raise RuntimeError(f"Gemini API 오류: {e}")


def test_connection() -> bool:
    """Gemini API 연결 테스트."""
    try:
        model = _get_model()
        response = model.generate_content("안녕하세요. 한 문장으로 답하세요.")
        return bool(response.text)
    except Exception:
        return False


def generate_from_keyword(keyword: str, extra_context: str = "") -> dict:
    model = _get_model()
    system_prompt = _load_prompt()
    user_message = f"키워드: {keyword}"
    if extra_context:
        user_message += f"\n추가 맥락: {extra_context}"
    user_message += "\n\n위 키워드에 대해 최신 암호화폐 시장 정보를 바탕으로 교육적인 블로그 포스트를 작성해주세요."
    try:
        response = model.generate_content(
            system_prompt + "\n\n" + user_message,
            generation_config={"temperature": 0.7, "max_output_tokens": 8192},
        )
        return _parse_response(response.text)
    except Exception as e:
        raise RuntimeError(f"Gemini API 오류: {e}")
