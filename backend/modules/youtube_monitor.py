from __future__ import annotations

import re
from datetime import datetime
from typing import Any

import feedparser
import requests
from bs4 import BeautifulSoup

from modules.storage import load_channels, load_queue, load_seen, now_iso, save_channels, save_last_check, save_queue, save_seen

USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36"


def normalize_youtube_url(handle_url: str) -> str:
    value = handle_url.strip()
    if value.startswith("@"):
        return f"https://www.youtube.com/{value}"
    if value.startswith("www.youtube.com") or value.startswith("youtube.com"):
        return "https://" + value
    return value


def get_channel_id(handle_url: str) -> str | None:
    url = normalize_youtube_url(handle_url)
    if re.fullmatch(r"UC[\w-]{20,}", url):
        return url
    try:
        response = requests.get(url, headers={"User-Agent": USER_AGENT}, timeout=15)
        response.raise_for_status()
        html = response.text
        patterns = [
            r'"channelId":"(UC[^"\\]+)"',
            r'"externalId":"(UC[^"\\]+)"',
            r'<meta itemprop="channelId" content="(UC[^"]+)"',
        ]
        for pattern in patterns:
            match = re.search(pattern, html)
            if match:
                return match.group(1)
    except Exception:
        return None
    return None


def get_channel_name_from_feed_or_page(channel_id: str, fallback_url: str = "") -> str:
    try:
        feed = feedparser.parse(f"https://www.youtube.com/feeds/videos.xml?channel_id={channel_id}")
        title = getattr(feed.feed, "title", "")
        if title:
            return str(title)
    except Exception:
        pass
    if fallback_url:
        try:
            response = requests.get(normalize_youtube_url(fallback_url), headers={"User-Agent": USER_AGENT}, timeout=15)
            soup = BeautifulSoup(response.text, "html.parser")
            title = soup.find("meta", property="og:title")
            if title and title.get("content"):
                return str(title["content"])
        except Exception:
            pass
    return "알 수 없는 채널"


def get_rss_feed(channel_id: str) -> list[dict[str, Any]]:
    url = f"https://www.youtube.com/feeds/videos.xml?channel_id={channel_id}"
    feed = feedparser.parse(url)
    if getattr(feed, "bozo", False) and not getattr(feed, "entries", []):
        raise RuntimeError("RSS 피드를 파싱하지 못했습니다.")
    items: list[dict[str, Any]] = []
    channel_name = getattr(feed.feed, "title", "") or "알 수 없는 채널"
    for entry in getattr(feed, "entries", []):
        video_id = getattr(entry, "yt_videoid", None) or entry.get("yt_videoid") or ""
        if not video_id:
            link = getattr(entry, "link", "")
            match = re.search(r"v=([\w-]+)", link)
            video_id = match.group(1) if match else ""
        if not video_id:
            continue
        published = getattr(entry, "published", "") or getattr(entry, "updated", "")
        items.append({
            "video_id": video_id,
            "title": getattr(entry, "title", "제목 없음"),
            "url": f"https://www.youtube.com/watch?v={video_id}",
            "published": published,
            "channel_name": channel_name,
            "channel_id": channel_id,
        })
    return items


def _queue_add_once(video: dict[str, Any]) -> bool:
    queue = load_queue()
    if any(item.get("video_id") == video.get("video_id") for item in queue):
        return False
    record = {
        **video,
        "detected_at": now_iso(),
        "status": "pending",
        "no_transcript": False,
        "error_message": None,
    }
    queue.insert(0, record)
    save_queue(queue[:1000])
    return True


def get_new_videos(channel_id: str) -> list[dict[str, Any]]:
    seen = load_seen()
    seen_ids = set(seen.get("video_ids", []))
    feed_items = get_rss_feed(channel_id)
    new_items = [item for item in feed_items if item["video_id"] not in seen_ids]
    for item in new_items:
        _queue_add_once(item)
    return new_items


def mark_as_seen(video_id: str) -> None:
    seen = load_seen()
    ids = seen.get("video_ids", [])
    if video_id not in ids:
        ids.append(video_id)
    seen["video_ids"] = ids[-500:]
    save_seen(seen)


def check_all_channels() -> int:
    channels = load_channels()
    total = 0
    for ch in channels:
        if not ch.get("active", True):
            continue
        try:
            channel_id = ch.get("channel_id") or get_channel_id(ch.get("handle_url", ""))
            if not channel_id:
                ch["last_error"] = "채널 ID 추출 실패"
                continue
            ch["channel_id"] = channel_id
            if not ch.get("channel_name") or ch.get("channel_name") == "알 수 없는 채널":
                ch["channel_name"] = get_channel_name_from_feed_or_page(channel_id, ch.get("handle_url", ""))
            new_items = get_new_videos(channel_id)
            total += len(new_items)
            ch["last_checked"] = now_iso()
            ch["last_error"] = None
        except Exception as exc:
            ch["last_error"] = str(exc)
            continue
    save_channels(channels)
    save_last_check({"new_videos": total})
    return total


def add_channel(handle_url: str, channel_id_override: str | None = None) -> tuple[bool, str]:
    channels = load_channels()
    url = normalize_youtube_url(handle_url)
    if any(c.get("handle_url") == url for c in channels):
        return False, "이미 등록된 채널입니다."
    channel_id = channel_id_override or get_channel_id(url)
    if not channel_id:
        return False, "채널 ID를 자동 추출하지 못했습니다. 채널 ID를 직접 입력해 주세요."
    channel_name = get_channel_name_from_feed_or_page(channel_id, url)
    channels.append({
        "handle_url": url,
        "channel_id": channel_id,
        "channel_name": channel_name,
        "active": True,
        "added_at": now_iso(),
        "last_checked": None,
        "last_error": None,
    })
    save_channels(channels)
    return True, f"{channel_name} 채널을 추가했습니다."
