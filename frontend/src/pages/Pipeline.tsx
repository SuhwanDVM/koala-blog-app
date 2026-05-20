import React, { useEffect, useState, useCallback } from "react";
import {
  RefreshCw,
  Plus,
  Trash2,
  ExternalLink,
  Zap,
  CheckCircle2,
  AlertCircle,
  FileText,
  Send,
  Eye,
} from "lucide-react";
import { api, type Channel, type QueueItem, type Draft } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { formatDate, truncate } from "@/lib/utils";

// ── Channels tab ─────────────────────────────────────────

function ChannelsTab() {
  const [channels, setChannels] = useState<Channel[]>([]);
  const [handleUrl, setHandleUrl] = useState("");
  const [channelIdOverride, setChannelIdOverride] = useState("");
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [checking, setChecking] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const load = useCallback(async () => {
    const data = await api.channels.list();
    setChannels(data);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!handleUrl.trim()) return;
    setAdding(true);
    setMsg(null);
    try {
      const res = await api.channels.add(handleUrl.trim(), channelIdOverride.trim() || undefined);
      setMsg({ type: "ok", text: res.message });
      setHandleUrl("");
      setChannelIdOverride("");
      load();
    } catch (e: unknown) {
      setMsg({ type: "err", text: e instanceof Error ? e.message : "추가 실패" });
    } finally {
      setAdding(false);
    }
  };

  const handleCheck = async () => {
    setChecking(true);
    setMsg(null);
    try {
      await api.channels.check();
      setMsg({ type: "ok", text: "채널 체크 시작. 30초 후 새로고침하세요." });
      setTimeout(load, 8000);
    } catch (e: unknown) {
      setMsg({ type: "err", text: e instanceof Error ? e.message : "오류" });
    } finally {
      setChecking(false);
    }
  };

  const handleRemove = async (channelId: string) => {
    if (!confirm("채널을 삭제할까요?")) return;
    await api.channels.remove(channelId);
    load();
  };

  const handleToggle = async (channelId: string) => {
    await api.channels.toggle(channelId);
    load();
  };

  return (
    <div className="space-y-4">
      {msg && (
        <div className={`flex items-center gap-2 rounded-lg px-4 py-3 text-sm border ${msg.type === "ok" ? "bg-green-50 text-green-800 border-green-200" : "bg-red-50 text-red-800 border-red-200"}`}>
          {msg.type === "ok" ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
          {msg.text}
        </div>
      )}

      {/* Channel list */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm">모니터링 채널 ({channels.length})</CardTitle>
            <Button size="sm" variant="outline" onClick={handleCheck} disabled={checking}>
              {checking ? <RefreshCw size={12} className="animate-spin" /> : <Zap size={12} />}
              전체 체크
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-6"><RefreshCw className="animate-spin text-slate-400" size={20} /></div>
          ) : channels.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">등록된 채널이 없습니다.</p>
          ) : (
            <div className="space-y-2">
              {channels.map((ch) => (
                <div key={ch.channel_id ?? ch.handle_url} className="flex items-center gap-3 rounded-lg border border-slate-100 p-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-sm text-slate-800">{ch.channel_name}</p>
                      <Badge variant={ch.active ? "default" : "secondary"}>
                        {ch.active ? "활성" : "비활성"}
                      </Badge>
                      {ch.last_error && (
                        <Badge variant="destructive" title={ch.last_error}>오류</Badge>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {ch.handle_url} · 마지막 체크: {formatDate(ch.last_checked)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button size="sm" variant="ghost" onClick={() => handleToggle(ch.channel_id!)}>
                      {ch.active ? "중지" : "재개"}
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => handleRemove(ch.channel_id!)}>
                      <Trash2 size={14} className="text-red-400" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add channel */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">채널 추가</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAdd} className="space-y-3">
            <div>
              <Input
                placeholder="https://www.youtube.com/@채널핸들 또는 @핸들"
                value={handleUrl}
                onChange={(e) => setHandleUrl(e.target.value)}
              />
            </div>
            <div>
              <Input
                placeholder="채널 ID 직접 입력 (선택, 자동 추출 실패 시)"
                value={channelIdOverride}
                onChange={(e) => setChannelIdOverride(e.target.value)}
              />
            </div>
            <Button type="submit" disabled={adding || !handleUrl.trim()}>
              {adding ? <RefreshCw size={14} className="animate-spin" /> : <Plus size={14} />}
              채널 추가
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

// ── Queue tab ─────────────────────────────────────────────

function statusBadge(status: QueueItem["status"]) {
  const map = {
    pending: { label: "대기", variant: "secondary" as const },
    processing: { label: "처리 중", variant: "warning" as const },
    done: { label: "완료", variant: "default" as const },
    error: { label: "오류", variant: "destructive" as const },
  };
  const { label, variant } = map[status] ?? { label: status, variant: "secondary" as const };
  return <Badge variant={variant}>{label}</Badge>;
}

function QueueTab() {
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState<string | null>(null);
  const [extraInstructions, setExtraInstructions] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const load = useCallback(async () => {
    const data = await api.queue.list();
    setQueue(data);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleGenerate = async (videoId: string) => {
    setGenerating(videoId);
    setMsg(null);
    try {
      const res = await api.queue.generate(videoId, extraInstructions[videoId] || "");
      setMsg({ type: "ok", text: `초안 생성 완료: ${res.draft.title}` });
      load();
    } catch (e: unknown) {
      setMsg({ type: "err", text: e instanceof Error ? e.message : "생성 실패" });
    } finally {
      setGenerating(null);
    }
  };

  const handleRemove = async (videoId: string) => {
    await api.queue.remove(videoId);
    load();
  };

  const pending = queue.filter((v) => v.status === "pending" || v.status === "error");
  const done = queue.filter((v) => v.status === "done");

  return (
    <div className="space-y-4">
      {msg && (
        <div className={`flex items-center gap-2 rounded-lg px-4 py-3 text-sm border ${msg.type === "ok" ? "bg-green-50 text-green-800 border-green-200" : "bg-red-50 text-red-800 border-red-200"}`}>
          {msg.type === "ok" ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
          {msg.text}
        </div>
      )}

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm">처리 대기열 ({pending.length}개 대기)</CardTitle>
            <Button size="sm" variant="outline" onClick={load}>
              <RefreshCw size={12} />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-6"><RefreshCw className="animate-spin text-slate-400" size={20} /></div>
          ) : pending.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">대기 중인 영상이 없습니다.</p>
          ) : (
            <div className="space-y-3">
              {pending.map((item) => (
                <div key={item.video_id} className="rounded-lg border border-slate-200 p-4 space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        {statusBadge(item.status)}
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1 text-sm font-medium text-slate-800 hover:text-green-600"
                        >
                          {truncate(item.title, 50)}
                          <ExternalLink size={12} />
                        </a>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        {item.channel_name} · {formatDate(item.detected_at)}
                      </p>
                      {item.error_message && (
                        <p className="text-xs text-red-500 mt-1">{item.error_message}</p>
                      )}
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => handleRemove(item.video_id)}
                    >
                      <Trash2 size={14} className="text-slate-400" />
                    </Button>
                  </div>
                  <Textarea
                    rows={2}
                    placeholder="추가 지시사항 (선택)"
                    value={extraInstructions[item.video_id] ?? ""}
                    onChange={(e) =>
                      setExtraInstructions((prev) => ({ ...prev, [item.video_id]: e.target.value }))
                    }
                    className="text-xs"
                  />
                  <Button
                    size="sm"
                    onClick={() => handleGenerate(item.video_id)}
                    disabled={generating === item.video_id}
                    className="w-full"
                  >
                    {generating === item.video_id ? (
                      <><RefreshCw size={12} className="animate-spin" /> 생성 중 (30~60초)…</>
                    ) : (
                      <><FileText size={12} /> 초안 생성</>
                    )}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {done.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-sm">완료된 항목 ({done.length})</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-2">
              {done.slice(0, 5).map((item) => (
                <div key={item.video_id} className="flex items-center justify-between text-sm text-slate-500 py-1 border-b border-slate-100 last:border-0">
                  <span className="truncate">{truncate(item.title, 50)}</span>
                  {statusBadge(item.status)}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ── Drafts tab ───────────────────────────────────────────

function DraftStatusBadge({ status }: { status: Draft["status"] }) {
  const map = {
    draft: { label: "초안", variant: "secondary" as const },
    blogger_draft: { label: "Blogger 초안", variant: "warning" as const },
    published: { label: "발행됨", variant: "default" as const },
  };
  const { label, variant } = map[status] ?? { label: status, variant: "secondary" as const };
  return <Badge variant={variant}>{label}</Badge>;
}

function DraftsTab() {
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [loading, setLoading] = useState(true);
  const [preview, setPreview] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const load = useCallback(async () => {
    const data = await api.drafts.list();
    setDrafts(data);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleAction = async (action: () => Promise<unknown>, key: string, successMsg: string) => {
    setActionLoading(key);
    setMsg(null);
    try {
      await action();
      setMsg({ type: "ok", text: successMsg });
      load();
    } catch (e: unknown) {
      setMsg({ type: "err", text: e instanceof Error ? e.message : "오류" });
    } finally {
      setActionLoading(null);
    }
  };

  const unpublished = drafts.filter((d) => d.status !== "published");
  const published = drafts.filter((d) => d.status === "published");

  return (
    <div className="space-y-4">
      {msg && (
        <div className={`flex items-center gap-2 rounded-lg px-4 py-3 text-sm border ${msg.type === "ok" ? "bg-green-50 text-green-800 border-green-200" : "bg-red-50 text-red-800 border-red-200"}`}>
          {msg.type === "ok" ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
          {msg.text}
        </div>
      )}

      {/* Preview modal */}
      {preview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-2xl max-h-[80vh] flex flex-col rounded-xl bg-white shadow-2xl">
            <div className="flex items-center justify-between p-4 border-b">
              <h2 className="font-semibold text-slate-800">HTML 미리보기</h2>
              <button onClick={() => setPreview(null)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>
            <div className="overflow-y-auto flex-1 p-4">
              <div dangerouslySetInnerHTML={{ __html: preview }} className="prose prose-sm max-w-none" />
            </div>
          </div>
        </div>
      )}

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm">초안 목록 ({unpublished.length}개)</CardTitle>
            <Button size="sm" variant="outline" onClick={load}><RefreshCw size={12} /></Button>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-6"><RefreshCw className="animate-spin text-slate-400" size={20} /></div>
          ) : unpublished.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">초안이 없습니다. 큐에서 영상을 처리하거나 키워드로 생성하세요.</p>
          ) : (
            <div className="space-y-3">
              {unpublished.map((draft) => (
                <div key={draft.draft_id} className="rounded-lg border border-slate-200 p-4 space-y-3">
                  <div className="flex items-start gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <DraftStatusBadge status={draft.status} />
                        <span className="text-xs text-slate-400">
                          {draft.source_type === "youtube" ? `📺 ${draft.source_channel}` : "🔑 키워드"}
                        </span>
                      </div>
                      <p className="font-medium text-sm text-slate-800">{draft.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {draft.meta_description} · {formatDate(draft.created_at)}
                      </p>
                      {draft.labels.length > 0 && (
                        <div className="flex gap-1 flex-wrap mt-1.5">
                          {draft.labels.slice(0, 5).map((l) => (
                            <span key={l} className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-600">{l}</span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    <Button size="sm" variant="outline" onClick={() => setPreview(draft.html_content)}>
                      <Eye size={12} /> 미리보기
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={actionLoading === draft.draft_id + "-bd"}
                      onClick={() => handleAction(
                        () => api.drafts.saveToBlogger(draft.draft_id),
                        draft.draft_id + "-bd",
                        "Blogger 초안으로 저장했습니다.",
                      )}
                    >
                      {actionLoading === draft.draft_id + "-bd" ? <RefreshCw size={12} className="animate-spin" /> : <FileText size={12} />}
                      Blogger 초안
                    </Button>
                    <Button
                      size="sm"
                      disabled={actionLoading === draft.draft_id + "-pub"}
                      onClick={() => {
                        if (!confirm("즉시 발행할까요?")) return;
                        handleAction(
                          () => api.drafts.publish(draft.draft_id),
                          draft.draft_id + "-pub",
                          "발행 완료!",
                        );
                      }}
                    >
                      {actionLoading === draft.draft_id + "-pub" ? <RefreshCw size={12} className="animate-spin" /> : <Send size={12} />}
                      즉시 발행
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => {
                        if (!confirm("삭제할까요?")) return;
                        handleAction(() => api.drafts.remove(draft.draft_id), draft.draft_id + "-del", "삭제했습니다.");
                      }}
                    >
                      <Trash2 size={13} className="text-red-400" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {published.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-sm">발행된 포스트 ({published.length})</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-2">
              {published.map((d) => (
                <div key={d.draft_id} className="flex items-center justify-between py-1.5 border-b border-slate-100 last:border-0">
                  <div>
                    <p className="text-sm text-slate-700">{d.title}</p>
                    <p className="text-xs text-slate-400">{formatDate(d.published_at)}</p>
                  </div>
                  {d.blogger_url && (
                    <a href={d.blogger_url} target="_blank" rel="noreferrer" className="text-green-600 hover:text-green-700">
                      <ExternalLink size={14} />
                    </a>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ── Keyword tab ───────────────────────────────────────────

function KeywordTab() {
  const [keyword, setKeyword] = useState("");
  const [extraContext, setExtraContext] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ title: string; permalink: string; meta_description: string; labels: string[]; html_content: string } | null>(null);
  const [preview, setPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyword.trim()) return;
    setLoading(true);
    setResult(null);
    setMsg(null);
    try {
      const res = await api.keywords.generate(keyword.trim(), extraContext.trim());
      setResult(res);
    } catch (e: unknown) {
      setMsg({ type: "err", text: e instanceof Error ? e.message : "생성 실패" });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!result) return;
    setSaving(true);
    try {
      await api.keywords.save({ keyword, ...result });
      setMsg({ type: "ok", text: "초안으로 저장했습니다. 초안 탭에서 확인하세요." });
      setResult(null);
      setKeyword("");
      setExtraContext("");
    } catch (e: unknown) {
      setMsg({ type: "err", text: e instanceof Error ? e.message : "저장 실패" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {msg && (
        <div className={`flex items-center gap-2 rounded-lg px-4 py-3 text-sm border ${msg.type === "ok" ? "bg-green-50 text-green-800 border-green-200" : "bg-red-50 text-red-800 border-red-200"}`}>
          {msg.type === "ok" ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
          {msg.text}
        </div>
      )}

      <Card>
        <CardHeader><CardTitle className="text-sm">키워드로 포스트 생성</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleGenerate} className="space-y-3">
            <Input
              placeholder="예: 비트코인 반감기, 이더리움 스테이킹"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
            <Textarea
              rows={2}
              placeholder="추가 맥락 또는 지시사항 (선택)"
              value={extraContext}
              onChange={(e) => setExtraContext(e.target.value)}
            />
            <Button type="submit" disabled={loading || !keyword.trim()} className="w-full">
              {loading ? (
                <><RefreshCw size={14} className="animate-spin" /> 생성 중 (30~60초)…</>
              ) : (
                <><Zap size={14} /> Gemini로 포스트 생성</>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {result && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">생성 결과</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <p className="text-xs text-slate-500 mb-0.5">제목</p>
              <p className="font-semibold text-slate-800">{result.title}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs text-slate-500 mb-0.5">퍼머링크</p>
                <p className="text-sm text-slate-700">{result.permalink}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 mb-0.5">라벨</p>
                <div className="flex gap-1 flex-wrap">
                  {result.labels.slice(0, 5).map((l) => (
                    <span key={l} className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">{l}</span>
                  ))}
                </div>
              </div>
            </div>
            <div>
              <p className="text-xs text-slate-500 mb-0.5">메타 설명</p>
              <p className="text-sm text-slate-700">{result.meta_description}</p>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => setPreview(!preview)}>
                <Eye size={12} /> {preview ? "미리보기 닫기" : "HTML 미리보기"}
              </Button>
              <Button size="sm" onClick={handleSave} disabled={saving}>
                {saving ? <RefreshCw size={12} className="animate-spin" /> : <FileText size={12} />}
                초안 저장
              </Button>
            </div>
            {preview && (
              <div className="rounded-lg border border-slate-200 p-4 max-h-96 overflow-y-auto">
                <div dangerouslySetInnerHTML={{ __html: result.html_content }} className="prose prose-sm max-w-none" />
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ── Main ─────────────────────────────────────────────────

export default function Pipeline() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-slate-900">파이프라인</h1>
        <p className="text-sm text-slate-500">YouTube 채널 → 대기열 → 초안 → 발행</p>
      </div>

      <Tabs defaultValue="queue">
        <TabsList className="w-full lg:w-auto">
          <TabsTrigger value="channels">채널</TabsTrigger>
          <TabsTrigger value="queue">대기열</TabsTrigger>
          <TabsTrigger value="drafts">초안</TabsTrigger>
          <TabsTrigger value="keyword">키워드</TabsTrigger>
        </TabsList>
        <TabsContent value="channels"><ChannelsTab /></TabsContent>
        <TabsContent value="queue"><QueueTab /></TabsContent>
        <TabsContent value="drafts"><DraftsTab /></TabsContent>
        <TabsContent value="keyword"><KeywordTab /></TabsContent>
      </Tabs>
    </div>
  );
}
