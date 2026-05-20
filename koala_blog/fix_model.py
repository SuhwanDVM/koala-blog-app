from pathlib import Path

count = 0
for f in Path('.').rglob('*.py'):
    data = f.read_bytes()
    if b'gemini-2.0-flash' in data:
        f.write_bytes(data.replace(b'gemini-2.0-flash', b'gemini-2.5-flash'))
        print(f'수정: {f}')
        count += 1

print(f'완료: {count}개 파일')