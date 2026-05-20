import React, { useEffect, useState, useCallback } from "react";
import { Link } from "wouter";
import {
  RefreshCw,
  CheckCircle2,
  Clock,
  FileText,
  Send,
  AlertCircle,
  Zap,
  ArrowRight,
} from "lucide-react";
import { api, type StatusResponse, type QueueItem } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatDate, truncate } from "@/lib/utils";

function StatCard({
  label,
  value,
  icon: Icon,
  color,
}: {
  label: string;
  value: number | string;
  icon: React.ElementType;
  color: string;
}) {
  return (
    <Card>
      <CardContent className="pt-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-slate-500">{label}</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{value}</p>
          </div>
          <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${color}`}>
            <Icon size={20} className="text-white" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function StatusDot({ ok }: { ok: boolean }) {
  return (
    <span
      className={`inline-block h-2 w-2 rounded-full ${ok ? "bg-green-500" : "bg-red-400"}`}
    />
  );
}

export default function Dashboard() {
  const [status, setStatus] = useState<StatusResponse | null>(null);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [generating, setGenerating] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const [s, q] = await Promise.all([api.status(), api.queue.list()]);
      setStatus(s);
      setQueue(q.filter((v) => v.status === "pending").slice(0, 10));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCheck = async () => {
    setChecking(true);
    setMsg(null);
    try {
      await api.channels.check();
      setMsg({ type: "ok", text: "채널 체크를 시작했습니다. 잠시 후 새로고침하세요." });
      setTimeout(load, 5000);
    } catch (e: unknown) {
      setMsg({ type: "err", text: e instanceof Error ? e.message : "오류 발생" });
    } finally {
      setChecking(false);
    }
  };

  const handleGenerate = async (videoId: string) => {
    setGenerating(videoId);
    setMsg(null);
    try {
      const res = await api.queue.generate(videoId);
      setMsg({ type: "ok", text: `초안 생성 완료: ${res.draft.title}` });
      load();
    } catch (e: unknown) {
      setMsg({ type: "err", text: e instanceof Error ? e.message : "생성 실패" });
    } finally {
      setGenerating(null);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <RefreshCw className="animate-spin text-green-600" size={28} />
      </div>
    );
  }

  const stats = status?.stats;
  const geminiOk = status?.gemini?.ok ?? false;
  const bloggerReady = status?.blogger?.ready ?? false;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">대시보드</h1>
          <p className="text-sm text-slate-500">코알라 블로그 자동화 현황</p>
        </div>
        <Button onClick={handleCheck} disabled={checking} size="sm">
          {checking ? (
            <RefreshCw size={14} className="animate-spin" />
          ) : (
            <Zap size={14} />
          )}
          지금 체크
        </Button>
      </div>

      {/* Alert */}
      {msg && (
        <div
          className={`flex items-center gap-2 rounded-lg px-4 py-3 text-sm ${
            msg.type === "ok"
              ? "bg-green-50 text-green-800 border border-green-200"
              : "bg-red-50 text-red-800 border border-red-200"
          }`}
        >
          {msg.type === "ok" ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          {msg.text}
        </div>
      )}

      {/* Setup warning */}
      {(!geminiOk || !bloggerReady) && (
        <div className="flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
          <div className="flex items-center gap-2 text-sm text-amber-800">
            <AlertCircle size={16} />
            {!geminiOk && !bloggerReady
              ? "Gemini API 키와 Blogger OAuth 설정이 필요합니다."
              : !geminiOk
                ? "Gemini API 키가 설정되지 않았습니다."
                : "Blogger OAuth 인증이 필요합니다."}
          </div>
          <Link href="/setup">
            <a className="text-xs font-medium text-amber-700 underline">설정하기</a>
          </Link>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="대기 중" value={stats?.pending_queue ?? 0} icon={Clock} color="bg-amber-500" />
        <StatCard label="전체 초안" value={stats?.total_drafts ?? 0} icon={FileText} color="bg-blue-500" />
        <StatCard label="발행 완료" value={stats?.published ?? 0} icon={Send} color="bg-green-600" />
        <StatCard
          label="마지막 체크"
          value={status?.scheduler?.last_check ? formatDate(status.scheduler.last_check) : "없음"}
          icon={RefreshCw}
          color="bg-slate-500"
        />
      </div>

      {/* System status */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">시스템 상태</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              { label: "Gemini API", ok: geminiOk },
              { label: "Blogger OAuth", ok: bloggerReady },
              { label: "스케줄러", ok: true },
            ].map(({ label, ok }) => (
              <div key={label} className="flex items-center justify-between">
                <span className="text-sm text-slate-600">{label}</span>
                <div className="flex items-center gap-1.5">
                  <StatusDot ok={ok} />
                  <span className={`text-xs font-medium ${ok ? "text-green-600" : "text-red-500"}`}>
                    {ok ? "정상" : "미설정"}
                  </span>
                </div>
              </div>
            ))}
            {status?.scheduler?.next_run && (
              <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                <span className="text-sm text-slate-500">다음 체크</span>
                <span className="text-xs text-slate-500">{formatDate(status.scheduler.next_run)}</span>
              </div>
            )}
            {status?.blogger?.blog_info && (
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-500">블로그</span>
                <a
                  href={status.blogger.blog_info.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-green-600 hover:underline"
                >
                  {status.blogger.blog_info.name}
                </a>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick actions */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">빠른 이동</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {[
              { href: "/pipeline", label: "파이프라인 관리", desc: "채널·큐·초안" },
              { href: "/setup", label: "Blogger 인증", desc: "OAuth 설정" },
              { href: "/settings", label: "설정", desc: "API 키·스케줄러" },
              { href: "/guide", label: "사용 가이드", desc: "처음 시작하기" },
            ].map(({ href, label, desc }) => (
              <Link key={href} href={href}>
                <a className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2.5 hover:bg-slate-100 transition-colors">
                  <div>
                    <p className="text-sm font-medium text-slate-800">{label}</p>
                    <p className="text-xs text-slate-500">{desc}</p>
                  </div>
                  <ArrowRight size={14} className="text-slate-400" />
                </a>
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Pending queue */}
      {queue.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm">대기 중인 영상 ({queue.length})</CardTitle>
              <Link href="/pipeline">
                <a className="text-xs text-green-600 hover:underline">전체 보기</a>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {queue.map((item) => (
                <div
                  key={item.video_id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 p-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-800">
                      {truncate(item.title, 45)}
                    </p>
                    <p className="text-xs text-slate-500">
                      {item.channel_name} · {formatDate(item.detected_at)}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => handleGenerate(item.video_id)}
                    disabled={generating === item.video_id}
                  >
                    {generating === item.video_id ? (
                      <RefreshCw size={12} className="animate-spin" />
                    ) : (
                      "글 생성"
                    )}
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
