from __future__ import annotations

from pathlib import Path
import json

from config import get_config, validate_config
from modules.storage import init_data_files, load_channels, load_queue
from modules.youtube_monitor import get_channel_id, get_rss_feed


def main() -> None:
    init_data_files()
    cfg = get_config()
    status = validate_config()
    print("[OK] config loaded")
    print(json.dumps({k: str(v) if isinstance(v, Path) else v for k, v in cfg.items() if k not in {"gemini_api_key"}}, ensure_ascii=False, indent=2))
    print("[OK] validation:", status)

    channels = load_channels()
    assert channels, "channels.json is empty"
    print(f"[OK] channels loaded: {len(channels)}")

    default_url = channels[0]["handle_url"]
    channel_id = get_channel_id(default_url)
    print("[CHECK] default channel id:", channel_id)
    if channel_id:
        try:
            items = get_rss_feed(channel_id)
            print(f"[CHECK] rss item count: {len(items)}")
            if items:
                print("[CHECK] latest item:", items[0]["title"], items[0]["video_id"])
        except Exception as exc:
            print(f"[WARN] rss fetch failed in current network/YouTube environment: {exc}")
    else:
        print("[WARN] channel id extraction failed in current network environment")

    print(f"[OK] queue loaded: {len(load_queue())}")
    print("ALL_CHECKS_COMPLETED")


if __name__ == "__main__":
    main()
