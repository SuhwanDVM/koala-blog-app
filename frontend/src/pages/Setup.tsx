import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  XCircle,
  ExternalLink,
  Upload,
  RefreshCw,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

function Step({
  number,
  title,
  done,
  children,
}: {
  number: number;
  title: string;
  done?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex gap-4">
      <div className="flex flex-col items-center">
        <div
          className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-sm font-bold ${
            done ? "bg-green-600 text-white" : "bg-slate-200 text-slate-600"
          }`}
        >
          {done ? <CheckCircle2 size={16} /> : number}
        </div>
        <div className="mt-2 w-px flex-1 bg-slate-200" />
      </div>
      <div className="flex-1 pb-8">
        <div className="flex items-center gap-2 mb-3">
          <h3 className="font-semibold text-slate-800">{title}</h3>
          {done && <Badge>완료</Badge>}
        </div>
        {children}
      </div>
    </div>
  );
}

export default function Setup() {
  const [oauthReady, setOauthReady] = useState(false);
  const [secretsExist, setSecretsExist] = useState(false);
  const [geminiSet, setGeminiSet] = useState(false);
  const [loading, setLoading] = useState(true);
  const [authLoading, setAuthLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const loadStatus = async () => {
    setLoading(true);
    try {
      const [statusRes, settingsRes] = await Promise.all([
        api.auth.status(),
        api.settings.get(),
      ]);
      setOauthReady(statusRes.ready);
      setSecretsExist(settingsRes.validation.client_secrets_json ?? false);
      setGeminiSet(settingsRes.gemini_api_key_set);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadStatus(); }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setMsg(null);
    try {
      await api.settings.uploadSecrets(file);
      setMsg({ type: "ok", text: "client_secrets.json 업로드 완료!" });
      loadStatus();
    } catch (err: unknown) {
      setMsg({ type: "err", text: err instanceof Error ? err.message : "업로드 실패" });
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleStartOAuth = async () => {
    setAuthLoading(true);
    setMsg(null);
    try {
      const { auth_url } = await api.auth.start();
      window.open(auth_url, "_blank", "width=500,height=600");
      setMsg({ type: "ok", text: "브라우저 팝업에서 Google 계정으로 인증 후 이 페이지를 새로고침하세요." });
      setTimeout(loadStatus, 10000);
    } catch (err: unknown) {
      setMsg({ type: "err", text: err instanceof Error ? err.message : "인증 시작 실패" });
    } finally {
      setAuthLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <RefreshCw className="animate-spin text-green-600" size={28} />
      </div>
    );
  }

  const allDone = geminiSet && secretsExist && oauthReady;

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Setup</h1>
        <p className="text-sm text-slate-500">코알라 블로그 자동화 초기 설정 가이드</p>
      </div>

      {msg && (
        <div
          className={`flex items-center gap-2 rounded-lg px-4 py-3 text-sm border ${
            msg.type === "ok"
              ? "bg-green-50 text-green-800 border-green-200"
              : "bg-red-50 text-red-800 border-red-200"
          }`}
        >
          {msg.type === "ok" ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
          {msg.text}
        </div>
      )}

      {allDone && (
        <div className="flex items-center gap-3 rounded-xl bg-green-50 border border-green-200 px-4 py-4">
          <ShieldCheck size={24} className="text-green-600" />
          <div>
            <p className="font-semibold text-green-800">모든 설정 완료!</p>
            <p className="text-sm text-green-700">파이프라인 탭에서 YouTube 채널을 추가하고 시작하세요.</p>
          </div>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>설정 현황</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {[
            { label: "Gemini API 키", ok: geminiSet, hint: "설정 > Gemini API 키 입력" },
            { label: "client_secrets.json", ok: secretsExist, hint: "아래 Step 2에서 업로드" },
            { label: "Blogger OAuth 토큰", ok: oauthReady, hint: "아래 Step 3에서 인증" },
          ].map(({ label, ok, hint }) => (
            <div key={label} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
              <div>
                <p className="text-sm font-medium text-slate-700">{label}</p>
                {!ok && <p className="text-xs text-slate-400">{hint}</p>}
              </div>
              <div className="flex items-center gap-1.5">
                {ok ? (
                  <CheckCircle2 size={16} className="text-green-600" />
                ) : (
                  <XCircle size={16} className="text-red-400" />
                )}
                <span className={`text-xs font-medium ${ok ? "text-green-600" : "text-red-500"}`}>
                  {ok ? "완료" : "미설정"}
                </span>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <div>
        <Step number={1} title="Gemini API 키 설정" done={geminiSet}>
          <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 text-sm space-y-2">
            <p className="text-slate-700">
              1. <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer" className="text-green-600 underline inline-flex items-center gap-1">Google AI Studio <ExternalLink size={12} /></a>에 접속
            </p>
            <p className="text-slate-700">2. "Get API key" 클릭 후 API 키 복사</p>
            <p className="text-slate-700">3. <strong>설정 페이지</strong>에서 Gemini API 키 입력 후 저장</p>
          </div>
        </Step>

        <Step number={2} title="Google OAuth client_secrets.json 업로드" done={secretsExist}>
          <div className="space-y-3">
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 text-sm space-y-2">
              <p className="text-slate-700">
                1. <a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noreferrer" className="text-green-600 underline inline-flex items-center gap-1">Google Cloud Console <ExternalLink size={12} /></a> 접속
              </p>
              <p className="text-slate-700">2. OAuth 2.0 클라이언트 ID → "웹 애플리케이션" 생성</p>
              <p className="text-slate-700">
                3. 승인된 리디렉션 URI에 추가:<br />
                <code className="bg-slate-200 px-1 rounded text-xs">https://your-app.railway.app/api/auth/blogger/callback</code>
              </p>
              <p className="text-slate-700">4. JSON 다운로드 후 아래에 업로드</p>
            </div>
            <div className="flex items-center gap-3">
              <label className="cursor-pointer">
                <input
                  type="file"
                  accept=".json"
                  className="hidden"
                  onChange={handleUpload}
                  disabled={uploading}
                />
                <span className="inline-flex items-center gap-2 h-9 px-4 rounded-md border border-slate-200 bg-white text-sm font-medium hover:bg-slate-50 transition-colors cursor-pointer">
                  {uploading ? <RefreshCw size={14} className="animate-spin" /> : <Upload size={14} />}
                  client_secrets.json 업로드
                </span>
              </label>
              {secretsExist && <span className="text-xs text-green-600 flex items-center gap-1"><CheckCircle2 size={12} /> 파일 있음</span>}
            </div>
          </div>
        </Step>

        <Step number={3} title="Blogger OAuth 인증" done={oauthReady}>
          <div className="space-y-3">
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 text-sm space-y-2">
              <p className="text-slate-700">• client_secrets.json이 업로드된 후 진행하세요</p>
              <p className="text-slate-700">• 버튼 클릭 시 Google 로그인 팝업이 열립니다</p>
              <p className="text-slate-700">• Blogger 권한을 허용하면 token.json이 서버에 저장됩니다</p>
              <p className="text-slate-700">• Railway 재배포 시 token.json이 초기화될 수 있으므로 Volume을 사용하세요</p>
            </div>
            <div className="flex items-center gap-3">
              <Button
                onClick={handleStartOAuth}
                disabled={!secretsExist || authLoading}
                variant={oauthReady ? "secondary" : "default"}
              >
                {authLoading ? (
                  <RefreshCw size={14} className="animate-spin" />
                ) : (
                  <ShieldCheck size={14} />
                )}
                {oauthReady ? "재인증하기" : "Google 인증 시작"}
              </Button>
              <Button variant="outline" size="sm" onClick={loadStatus}>
                <RefreshCw size={12} /> 상태 새로고침
              </Button>
            </div>
          </div>
        </Step>
      </div>
    </div>
  );
}
