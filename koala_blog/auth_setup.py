# auth_setup.py
import sys
from pathlib import Path
from google_auth_oauthlib.flow import InstalledAppFlow

SCOPES = ["https://www.googleapis.com/auth/blogger"]
CLIENT_SECRETS = Path("client_secrets.json")
TOKEN_PATH = Path("token.json")

if not CLIENT_SECRETS.exists():
    print("❌ client_secrets.json 없음")
    sys.exit(1)

print("🌐 브라우저가 열립니다. Google 계정으로 로그인 후 허용 클릭")
flow = InstalledAppFlow.from_client_secrets_file(str(CLIENT_SECRETS), SCOPES)
creds = flow.run_local_server(port=8080, prompt="consent")
TOKEN_PATH.write_text(creds.to_json(), encoding="utf-8")
print("✅ 완료! token.json 생성됨. 이제 앱으로 돌아가세요.")