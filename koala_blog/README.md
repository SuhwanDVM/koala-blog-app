# 코알라 블로그 자동화

YouTube 채널을 자동 모니터링하여 신규 영상이 업로드되면 자막을 추출하고, Google Gemini API로 한국어 블로그 포스트를 생성한 뒤 Google Blogger에 초안 저장 또는 즉시 발행하는 Windows 로컬 실행 Streamlit 앱입니다.

## 설치

```bash
pip install -r requirements.txt
```

## 설정

1. `.env.example`을 복사해 `.env` 파일을 생성합니다.
2. `.env`에 Gemini API 키와 Blogger 블로그 ID를 입력합니다.
3. Google Cloud Console에서 Blogger API를 활성화하고 데스크톱 앱 OAuth 클라이언트를 만든 뒤 `client_secrets.json`을 프로젝트 루트에 배치합니다.

## 실행

```bash
streamlit run main.py
```

## Blogger 최초 인증

앱 실행 후 `설정` 페이지에서 `Blogger OAuth 인증` 버튼을 클릭합니다. 브라우저가 열리면 Google 계정으로 로그인하고 권한을 승인하면 `token.json`이 자동 생성됩니다.

## 주요 기능

| 영역 | 기능 |
|---|---|
| 대시보드 | 월간 생성 수, 발행 수, 대기열, 시스템 상태 확인 |
| YouTube 모니터 | 채널 추가, RSS 체크, 신규 영상 대기열 등록 |
| 키워드 리서치 | 키워드 기반 Gemini 포스트 생성 및 초안 저장 |
| 초안 검토 | HTML 미리보기, Blogger 초안 저장, 즉시 발행, 삭제 |
| 설정 | Gemini 키, Blogger ID, OAuth, 스케줄 설정 |

## 운영 주의사항

이 앱은 로컬 PC에서 실행되는 구조입니다. 자동 체크는 `streamlit run main.py`로 앱이 켜져 있을 때만 동작합니다. PC가 꺼져 있거나 앱을 종료하면 백그라운드 스케줄도 중지됩니다.
