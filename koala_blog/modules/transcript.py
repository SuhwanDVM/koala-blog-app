from __future__ import annotations

import re

from youtube_transcript_api import NoTranscriptFound, TranscriptsDisabled, YouTubeTranscriptApi

REMOVE_PATTERNS = [r"\[음악\]", r"\[박수\]", r"\[웃음\]", r"\(음악\)", r"\(박수\)"]


def clean_transcript(raw: str) -> str:
    if not raw:
        return ""
    text = raw
    text = re.sub(r"\[?\d{1,2}:\d{2}(?::\d{2})?\]?", " ", text)
    for pattern in REMOVE_PATTERNS:
        text = re.sub(pattern, " ", text, flags=re.IGNORECASE)
    lines = [re.sub(r"\s+", " ", line).strip() for line in text.splitlines()]
    lines = [line for line in lines if line]
    text = "\n".join(lines)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text[:15000]


def _item_text(item) -> str:
    if isinstance(item, dict):
        return str(item.get("text", "")).strip()
    return str(getattr(item, "text", "")).strip()


def _join_transcript(items) -> str:
    return "\n".join(text for item in items if (text := _item_text(item)))


def _list_transcripts(video_id: str):
    legacy = getattr(YouTubeTranscriptApi, "list_transcripts", None)
    if callable(legacy):
        return legacy(video_id)
    return YouTubeTranscriptApi().list(video_id)


def get_transcript(video_id: str) -> tuple[str, str | None]:
    try:
        transcript_list = _list_transcripts(video_id)
        try:
            transcript = transcript_list.find_manually_created_transcript(["ko"])
            return clean_transcript(_join_transcript(transcript.fetch())), None
        except Exception:
            pass
        try:
            transcript = transcript_list.find_generated_transcript(["ko"])
            return clean_transcript(_join_transcript(transcript.fetch())), None
        except Exception:
            pass
        try:
            transcript = transcript_list.find_generated_transcript(["en"])
            return "[영어 자막]\n" + clean_transcript(_join_transcript(transcript.fetch())), None
        except Exception:
            pass
        return "", "한국어/영어 자막을 찾지 못했습니다."
    except (TranscriptsDisabled, NoTranscriptFound):
        return "", "이 영상에는 사용 가능한 자막이 없습니다."
    except Exception as exc:
        return "", str(exc)
