from __future__ import annotations

import os
import sys
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

sys.path.insert(0, str(Path(__file__).resolve().parent))

from routers import channels, queue, drafts, keywords, settings_router, auth


@asynccontextmanager
async def lifespan(app: FastAPI):
    from modules import storage, scheduler
    storage.ensure_directories()
    storage.init_data_files()
    scheduler.start_scheduler()
    yield
    scheduler.stop_scheduler()


app = FastAPI(title="코알라 블로그 API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(channels.router, prefix="/api/channels", tags=["channels"])
app.include_router(queue.router, prefix="/api/queue", tags=["queue"])
app.include_router(drafts.router, prefix="/api/drafts", tags=["drafts"])
app.include_router(keywords.router, prefix="/api/keywords", tags=["keywords"])
app.include_router(settings_router.router, prefix="/api/settings", tags=["settings"])
app.include_router(auth.router, prefix="/api/auth", tags=["auth"])


@app.get("/api/status")
async def get_status():
    from config import validate_config
    from modules.blogger_publisher import get_blog_info, is_oauth_ready
    from modules.scheduler import get_last_check_time, get_next_run_time
    from modules.storage import load_drafts, load_queue

    validation = validate_config()
    blogger_ready = is_oauth_ready()
    blog_info = None
    if blogger_ready:
        try:
            blog_info = get_blog_info()
        except Exception:
            pass

    queue = load_queue()
    drafts = load_drafts()
    pending = len([v for v in queue if v.get("status") == "pending"])
    total_drafts = len(drafts)
    published = len([d for d in drafts if d.get("status") == "published"])

    return {
        "gemini": {"ok": validation.get("gemini_api_key", False)},
        "blogger": {"ready": blogger_ready, "blog_info": blog_info},
        "scheduler": {
            "next_run": get_next_run_time(),
            "last_check": get_last_check_time(),
        },
        "stats": {
            "pending_queue": pending,
            "total_drafts": total_drafts,
            "published": published,
        },
        "validation": validation,
    }


# Serve React SPA (production build)
STATIC_DIR = Path(__file__).parent / "static"
if STATIC_DIR.exists():
    app.mount("/assets", StaticFiles(directory=str(STATIC_DIR / "assets")), name="assets")

    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        index = STATIC_DIR / "index.html"
        return FileResponse(str(index))


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=int(os.getenv("PORT", "8000")), reload=False)
