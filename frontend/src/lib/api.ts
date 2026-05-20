const BASE = "";

async function req<T>(
  method: string,
  path: string,
  body?: unknown,
): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: body instanceof FormData ? undefined : { "Content-Type": "application/json" },
    body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "요청 실패");
  }
  return res.json();
}

const get = <T>(path: string) => req<T>("GET", path);
const post = <T>(path: string, body?: unknown) => req<T>("POST", path, body);
const del = <T>(path: string) => req<T>("DELETE", path);
const patch = <T>(path: string, body?: unknown) => req<T>("PATCH", path, body);

// ── Types ────────────────────────────────────────────────

export interface Channel {
  handle_url: string;
  channel_id: string | null;
  channel_name: string;
  active: boolean;
  added_at: string | null;
  last_checked: string | null;
  last_error: string | null;
}

export interface QueueItem {
  video_id: string;
  title: string;
  url: string;
  published: string;
  channel_name: string;
  channel_id: string;
  detected_at: string;
  status: "pending" | "processing" | "done" | "error";
  no_transcript: boolean;
  error_message: string | null;
}

export interface Draft {
  draft_id: string;
  source_video_id: string | null;
  source_title: string | null;
  source_channel: string | null;
  source_type: "youtube" | "keyword";
  title: string;
  permalink: string;
  meta_description: string;
  labels: string[];
  html_content: string;
  created_at: string;
  blogger_post_id: string | null;
  blogger_url: string | null;
  published_at: string | null;
  status: "draft" | "blogger_draft" | "published";
}

export interface StatusResponse {
  gemini: { ok: boolean };
  blogger: { ready: boolean; blog_info: { name: string; url: string; posts: number } | null };
  scheduler: { next_run: string | null; last_check: string | null };
  stats: { pending_queue: number; total_drafts: number; published: number };
  validation: Record<string, boolean>;
}

export interface Settings {
  gemini_api_key_masked: string;
  gemini_api_key_set: boolean;
  blogger_blog_id: string;
  check_interval_minutes: number;
  default_post_status: string;
  auto_generate: boolean;
  auto_publish: boolean;
  validation: Record<string, boolean>;
}

export interface GeneratedPost {
  title: string;
  permalink: string;
  meta_description: string;
  labels: string[];
  html_content: string;
}

// ── API calls ────────────────────────────────────────────

export const api = {
  status: () => get<StatusResponse>("/api/status"),

  channels: {
    list: () => get<Channel[]>("/api/channels"),
    add: (handle_url: string, channel_id_override?: string) =>
      post<{ ok: boolean; message: string }>("/api/channels", { handle_url, channel_id_override }),
    remove: (channel_id: string) => del<{ ok: boolean }>(`/api/channels/${channel_id}`),
    toggle: (channel_id: string) => patch<{ ok: boolean }>(`/api/channels/${channel_id}/toggle`),
    check: () => post<{ ok: boolean; message: string }>("/api/channels/check"),
  },

  queue: {
    list: () => get<QueueItem[]>("/api/queue"),
    generate: (video_id: string, extra_instruction?: string) =>
      post<{ ok: boolean; message: string; draft: Draft }>(`/api/queue/${video_id}/generate`, {
        extra_instruction,
      }),
    remove: (video_id: string) => del<{ ok: boolean }>(`/api/queue/${video_id}`),
  },

  drafts: {
    list: () => get<Draft[]>("/api/drafts"),
    saveToBlogger: (draft_id: string) =>
      post<{ ok: boolean; post_id: string; url: string }>(`/api/drafts/${draft_id}/blogger-draft`),
    publish: (draft_id: string) =>
      post<{ ok: boolean; url: string }>(`/api/drafts/${draft_id}/publish`),
    remove: (draft_id: string) => del<{ ok: boolean }>(`/api/drafts/${draft_id}`),
  },

  keywords: {
    generate: (keyword: string, extra_context?: string) =>
      post<GeneratedPost>("/api/keywords/generate", { keyword, extra_context }),
    save: (data: GeneratedPost & { keyword: string }) =>
      post<{ ok: boolean; draft_id: string }>("/api/keywords/save", data),
  },

  settings: {
    get: () => get<Settings>("/api/settings"),
    save: (data: Partial<{ gemini_api_key: string; blogger_blog_id: string; check_interval_minutes: number; default_post_status: string }>) =>
      post<{ ok: boolean }>("/api/settings", data),
    testGemini: () => post<{ ok: boolean }>("/api/settings/test-gemini"),
    testBlogger: () => post<{ ok: boolean; blog: { name: string; url: string; posts: number } }>("/api/settings/test-blogger"),
    uploadSecrets: (file: File) => {
      const fd = new FormData();
      fd.append("file", file);
      return post<{ ok: boolean }>("/api/settings/upload-secrets", fd);
    },
  },

  auth: {
    status: () => get<{ ready: boolean }>("/api/auth/blogger/status"),
    start: () => get<{ auth_url: string; redirect_uri: string }>("/api/auth/blogger/start"),
  },
};
