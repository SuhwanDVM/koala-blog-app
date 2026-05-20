import { ExternalLink, GitBranch, Send } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const faqItems = [
  {
    q: "자동 체크는 어떻게 작동하나요?",
    a: "설정한 주기마다 등록된 채널의 YouTube RSS 피드를 폴링합니다. 새 영상이 감지되면 대기열에 자동 추가됩니다. 초안 생성은 아직 수동입니다.",
  },
  {
    q: "Gemini API 비용은 얼마인가요?",
    a: "gemini-2.5-flash 모델 기준 포스트 1개당 약 $0.01~0.05 수준입니다. Google AI Studio에서 무료 티어로 시작할 수 있습니다.",
  },
  {
    q: "Blogger OAuth 토큰이 만료되면?",
    a: "refresh_token으로 자동 갱신됩니다. 서버를 재시작하거나 Railway Volume이 초기화된 경우 Setup 페이지에서 재인증하세요.",
  },
  {
    q: "자막이 없는 영상은 어떻게 처리되나요?",
    a: "자막 없음으로 표시되고 대기열 상태가 error로 변경됩니다. 키워드 탭에서 영상 제목 기반으로 수동 생성할 수 있습니다.",
  },
  {
    q: "Railway 배포 시 데이터는 어떻게 유지하나요?",
    a: "Railway Volume을 /app/data에 마운트하면 channels.json, drafts.json 등이 영속적으로 보관됩니다. 없으면 재배포 시 초기화됩니다.",
  },
];

export default function Guide() {
  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-xl font-bold text-slate-900">사용 가이드</h1>
        <p className="text-sm text-slate-500">코알라 블로그 자동화 사용법</p>
      </div>

      {/* Flow diagram */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm flex items-center gap-2">
            <GitBranch size={16} className="text-green-600" />
            자동화 파이프라인 흐름
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2 flex-wrap text-sm">
            {[
              { icon: "📺", label: "YouTube RSS" },
              { icon: "→", label: "" },
              { icon: "📋", label: "대기열" },
              { icon: "→", label: "" },
              { icon: "🤖", label: "Gemini AI" },
              { icon: "→", label: "" },
              { icon: "📝", label: "초안" },
              { icon: "→", label: "" },
              { icon: "🌐", label: "Blogger" },
            ].map((item, i) =>
              item.label ? (
                <div key={i} className="flex items-center gap-1">
                  <span className="text-lg">{item.icon}</span>
                  <span className="text-slate-600 font-medium">{item.label}</span>
                </div>
              ) : (
                <span key={i} className="text-slate-400">{item.icon}</span>
              ),
            )}
          </div>
          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {[
              { badge: "자동", color: "default" as const, desc: "채널 RSS 폴링 → 대기열 추가" },
              { badge: "수동", color: "secondary" as const, desc: "대기열 → 초안 생성 (버튼 클릭)" },
              { badge: "선택", color: "secondary" as const, desc: "초안 검토 후 Blogger 초안 저장" },
              { badge: "수동", color: "secondary" as const, desc: "초안 → 발행 (버튼 클릭)" },
            ].map(({ badge, color, desc }, i) => (
              <div key={i} className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2">
                <Badge variant={color}>{badge}</Badge>
                <span className="text-xs text-slate-600">{desc}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Quick start */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">🚀 빠른 시작</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="space-y-3">
            {[
              { step: "1", title: "Gemini API 키 설정", desc: "설정 페이지 → Gemini API 키 입력 → 저장" },
              { step: "2", title: "Google OAuth 설정", desc: "Google Cloud Console에서 OAuth 클라이언트 생성 → client_secrets.json 다운로드" },
              { step: "3", title: "Blogger 인증", desc: "Setup 페이지 → client_secrets.json 업로드 → Google 인증 시작" },
              { step: "4", title: "채널 등록", desc: "파이프라인 → 채널 탭 → YouTube URL 입력 → 추가" },
              { step: "5", title: "초안 생성", desc: "파이프라인 → 대기열 탭 → 영상 선택 → 초안 생성" },
              { step: "6", title: "발행", desc: "파이프라인 → 초안 탭 → 미리보기 확인 → 발행" },
            ].map(({ step, title, desc }) => (
              <li key={step} className="flex gap-3">
                <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-green-600 text-xs font-bold text-white">
                  {step}
                </span>
                <div>
                  <p className="text-sm font-medium text-slate-800">{title}</p>
                  <p className="text-xs text-slate-500">{desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>

      {/* Railway 배포 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm flex items-center gap-2">
            <Send size={14} className="text-green-600" /> Railway 배포 가이드
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-slate-700">
          <div className="rounded-lg bg-slate-900 p-4 font-mono text-xs text-green-400 space-y-1">
            <p># 1. Railway에서 새 프로젝트 생성</p>
            <p>railway login</p>
            <p>railway new</p>
            <p></p>
            <p># 2. backend/ 폴더를 Railway에 배포</p>
            <p>cd backend && railway up</p>
            <p></p>
            <p># 3. 환경변수 설정 (Railway Dashboard)</p>
            <p>GEMINI_API_KEY=...</p>
            <p>BLOGGER_BLOG_ID=...</p>
          </div>
          <div className="space-y-2">
            <p className="font-medium">⚠️ 중요 사항</p>
            <ul className="space-y-1 text-slate-600">
              <li>• Railway Volume을 <code className="bg-slate-100 px-1 rounded">/app/data</code>에 마운트해야 데이터가 유지됩니다</li>
              <li>• Google Cloud Console의 OAuth 리디렉션 URI에 Railway 도메인 추가 필요</li>
              <li>• <code className="bg-slate-100 px-1 rounded">https://your-app.railway.app/api/auth/blogger/callback</code></li>
            </ul>
          </div>
        </CardContent>
      </Card>

      {/* FAQ */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">자주 묻는 질문</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {faqItems.map(({ q, a }) => (
            <div key={q} className="border-b border-slate-100 pb-4 last:border-0 last:pb-0">
              <p className="font-medium text-slate-800 text-sm mb-1">{q}</p>
              <p className="text-sm text-slate-600">{a}</p>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Links */}
      <Card>
        <CardHeader><CardTitle className="text-sm">유용한 링크</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {[
              { label: "Google AI Studio", url: "https://aistudio.google.com/apikey", desc: "Gemini API 키 발급" },
              { label: "Google Cloud Console", url: "https://console.cloud.google.com/apis/credentials", desc: "OAuth 클라이언트 관리" },
              { label: "Blogger", url: "https://www.blogger.com", desc: "블로그 관리" },
              { label: "Railway", url: "https://railway.app", desc: "배포 플랫폼" },
            ].map(({ label, url, desc }) => (
              <a
                key={label}
                href={url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2.5 hover:bg-slate-50 transition-colors"
              >
                <div>
                  <p className="text-sm font-medium text-slate-800">{label}</p>
                  <p className="text-xs text-slate-500">{desc}</p>
                </div>
                <ExternalLink size={14} className="text-slate-400" />
              </a>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
