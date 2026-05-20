import React, { useEffect, useState } from "react";
import { Save, FlaskConical, RefreshCw, CheckCircle2, AlertCircle, Zap } from "lucide-react";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

export default function Settings() {
  const [geminiKey, setGeminiKey] = useState("");
  const [blogId, setBlogId] = useState("");
  const [interval, setIntervalVal] = useState(30);
  const [postStatus, setPostStatus] = useState("DRAFT");
  const [autoGenerate, setAutoGenerate] = useState(false);
  const [autoPublish, setAutoPublish] = useState(false);
  const [keyMasked, setKeyMasked] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testingGemini, setTestingGemini] = useState(false);
  const [testingBlogger, setTestingBlogger] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    api.settings.get().then((s) => {
      setKeyMasked(s.gemini_api_key_masked);
      setBlogId(s.blogger_blog_id);
      setIntervalVal(s.check_interval_minutes);
      setPostStatus(s.default_post_status);
      setAutoGenerate(s.auto_generate);
      setAutoPublish(s.auto_publish);
      setLoading(false);
    });
  }, []);

  const showMsg = (type: "ok" | "err", text: string) => {
    setMsg({ type, text });
    setTimeout(() => setMsg(null), 5000);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        blogger_blog_id: blogId,
        check_interval_minutes: interval,
        default_post_status: postStatus,
        auto_generate: autoGenerate,
        auto_publish: autoPublish,
      };
      if (geminiKey.trim()) payload.gemini_api_key = geminiKey.trim();
      await api.settings.save(payload);
      showMsg("ok", "설정이 저장되었습니다. 스케줄러가 재시작되었습니다.");
      setGeminiKey("");
      const s = await api.settings.get();
      setKeyMasked(s.gemini_api_key_masked);
    } catch (e: unknown) {
      showMsg("err", e instanceof Error ? e.message : "저장 실패");
    } finally {
      setSaving(false);
    }
  };

  const handleTestGemini = async () => {
    setTestingGemini(true);
    try {
      await api.settings.testGemini();
      showMsg("ok", "Gemini API 연결 성공!");
    } catch (e: unknown) {
      showMsg("err", e instanceof Error ? e.message : "연결 실패");
    } finally {
      setTestingGemini(false);
    }
  };

  const handleTestBlogger = async () => {
    setTestingBlogger(true);
    try {
      const res = await api.settings.testBlogger();
      showMsg("ok", `Blogger 연결 성공! 블로그: ${res.blog.name} (포스트 ${res.blog.posts}개)`);
    } catch (e: unknown) {
      showMsg("err", e instanceof Error ? e.message : "연결 실패");
    } finally {
      setTestingBlogger(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <RefreshCw className="animate-spin text-green-600" size={28} />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-xl">
      <div>
        <h1 className="text-xl font-bold text-slate-900">설정</h1>
        <p className="text-sm text-slate-500">API 키, 자동화 옵션</p>
      </div>

      {msg && (
        <div className={`flex items-center gap-2 rounded-lg px-4 py-3 text-sm border ${msg.type === "ok" ? "bg-green-50 text-green-800 border-green-200" : "bg-red-50 text-red-800 border-red-200"}`}>
          {msg.type === "ok" ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
          {msg.text}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-4">

        {/* Auto mode — most important feature */}
        <Card className="border-green-200 bg-green-50">
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2">
              <Zap size={15} className="text-green-600" />
              자동 발행 모드
            </CardTitle>
            <CardDescription className="text-xs">
              새 YouTube 영상 감지 시 자동으로 초안을 생성하고 발행합니다.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <label className="flex items-center justify-between cursor-pointer">
              <div>
                <p className="text-sm font-medium text-slate-800">자동 초안 생성</p>
                <p className="text-xs text-slate-500">새 영상 감지 → Gemini가 자동으로 초안 생성</p>
              </div>
              <div className="flex items-center gap-2">
                {autoGenerate && <Badge>켜짐</Badge>}
                <button
                  type="button"
                  onClick={() => {
                    setAutoGenerate(!autoGenerate);
                    if (!autoGenerate === false) setAutoPublish(false);
                  }}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${autoGenerate ? "bg-green-600" : "bg-slate-300"}`}
                >
                  <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${autoGenerate ? "translate-x-6" : "translate-x-1"}`} />
                </button>
              </div>
            </label>

            <label className={`flex items-center justify-between cursor-pointer ${!autoGenerate ? "opacity-40 pointer-events-none" : ""}`}>
              <div>
                <p className="text-sm font-medium text-slate-800">자동 발행</p>
                <p className="text-xs text-slate-500">초안 생성 완료 → Blogger에 즉시 발행</p>
              </div>
              <div className="flex items-center gap-2">
                {autoPublish && <Badge variant="destructive">발행 중</Badge>}
                <button
                  type="button"
                  onClick={() => setAutoPublish(!autoPublish)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${autoPublish ? "bg-green-600" : "bg-slate-300"}`}
                >
                  <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${autoPublish ? "translate-x-6" : "translate-x-1"}`} />
                </button>
              </div>
            </label>

            {autoPublish && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                ⚠️ 자동 발행 시 검수 없이 즉시 Blogger에 공개됩니다. Blogger OAuth가 활성화되어 있어야 합니다.
              </div>
            )}
          </CardContent>
        </Card>

        {/* Gemini */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Gemini API</CardTitle>
            {keyMasked && (
              <CardDescription className="text-xs">현재 키: {keyMasked}</CardDescription>
            )}
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="gemini-key">API 키 (변경 시만 입력)</Label>
              <Input
                id="gemini-key"
                type="password"
                placeholder="AIza..."
                value={geminiKey}
                onChange={(e) => setGeminiKey(e.target.value)}
                autoComplete="off"
              />
            </div>
            <Button type="button" variant="outline" size="sm" onClick={handleTestGemini} disabled={testingGemini}>
              {testingGemini ? <RefreshCw size={12} className="animate-spin" /> : <FlaskConical size={12} />}
              연결 테스트
            </Button>
          </CardContent>
        </Card>

        {/* Blogger */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Blogger 설정</CardTitle>
            <CardDescription className="text-xs">OAuth 인증은 Setup 페이지에서 진행하세요.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="blog-id">블로그 ID</Label>
              <Input
                id="blog-id"
                placeholder="숫자로 된 블로그 ID"
                value={blogId}
                onChange={(e) => setBlogId(e.target.value)}
              />
              <p className="text-xs text-slate-400">blogger.com/blog/posts/<strong>블로그ID</strong> 에서 확인</p>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={handleTestBlogger} disabled={testingBlogger}>
              {testingBlogger ? <RefreshCw size={12} className="animate-spin" /> : <FlaskConical size={12} />}
              Blogger 연결 테스트
            </Button>
          </CardContent>
        </Card>

        {/* Scheduler */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">스케줄러</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="interval">체크 주기: {interval}분마다</Label>
              <input
                id="interval"
                type="range"
                min={10}
                max={120}
                step={5}
                value={interval}
                onChange={(e) => setIntervalVal(Number(e.target.value))}
                className="w-full accent-green-600"
              />
              <div className="flex justify-between text-xs text-slate-400">
                <span>10분</span><span>30분</span><span>60분</span><span>120분</span>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>기본 발행 상태 (수동 발행 시)</Label>
              <div className="flex gap-4">
                {["DRAFT", "LIVE"].map((s) => (
                  <label key={s} className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="postStatus" value={s} checked={postStatus === s} onChange={() => setPostStatus(s)} className="accent-green-600" />
                    <span className="text-sm text-slate-700">{s === "DRAFT" ? "초안 저장" : "즉시 발행"}</span>
                  </label>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Button type="submit" disabled={saving} className="w-full">
          {saving ? <RefreshCw size={14} className="animate-spin" /> : <Save size={14} />}
          설정 저장
        </Button>
      </form>
    </div>
  );
}
