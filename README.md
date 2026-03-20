# 📊 우리 반 통계 탐구 앱

모둠 공동 활동 플랫폼 (1단계 ~ 5단계)

---

## 🚀 배포 방법 (총 20분 소요)

### 1단계 — Supabase 프로젝트 만들기

1. **https://supabase.com** 접속 → **Start your project** 클릭
2. GitHub 계정으로 로그인
3. **New Project** 클릭
   - Name: `statistics-app` (자유롭게)
   - Database Password: 기억하기 쉬운 비밀번호 입력
   - Region: **Northeast Asia (Seoul)** 선택
4. 프로젝트 생성 완료까지 약 1~2분 대기

---

### 2단계 — 데이터베이스 테이블 설정

1. Supabase 대시보드 왼쪽 메뉴에서 **SQL Editor** 클릭
2. **New query** 클릭
3. 이 저장소의 **`supabase_setup.sql`** 파일 내용을 전체 복사
4. SQL Editor에 붙여넣기 → **Run** 클릭
5. 초록색 "Success" 메시지 확인

---

### 3단계 — API 키 복사

1. Supabase 대시보드 왼쪽 메뉴 **Settings** → **API** 클릭
2. 다음 두 값을 복사해두세요:
   - **Project URL** → `https://xxxxxx.supabase.co` 형식
   - **anon public** 키 → `eyJ...` 로 시작하는 긴 문자열

---

### 4단계 — GitHub에 코드 올리기

1. **https://github.com** 로그인
2. 우측 상단 **+** → **New repository** 클릭
   - Repository name: `statistics-app`
   - Public 선택 → **Create repository**
3. 로컬에서 아래 명령어 실행:

```bash
# 이 폴더에서 실행
git init
git add .
git commit -m "첫 배포"
git branch -M main
git remote add origin https://github.com/[내GitHub아이디]/statistics-app.git
git push -u origin main
```

> Git이 없다면 https://desktop.github.com 에서 GitHub Desktop을 설치하세요.

---

### 5단계 — Vercel 배포

1. **https://vercel.com** 접속 → GitHub 계정으로 로그인
2. **Add New Project** 클릭
3. 방금 만든 `statistics-app` 저장소 선택 → **Import**
4. **Environment Variables** 섹션에서 아래 두 변수 추가:

   | Name | Value |
   |------|-------|
   | `VITE_SUPABASE_URL` | 3단계에서 복사한 Project URL |
   | `VITE_SUPABASE_ANON_KEY` | 3단계에서 복사한 anon public 키 |

5. **Deploy** 클릭 → 1~2분 후 배포 완료!
6. 완료되면 `https://statistics-app-xxxx.vercel.app` 같은 URL이 생성됩니다.

---

## 💻 로컬에서 개발할 때

```bash
# 패키지 설치
npm install

# .env 파일 만들기 (.env.example 참고)
cp .env.example .env
# .env 파일을 열어서 실제 키 값 입력

# 개발 서버 시작
npm run dev
```

---

## 📁 파일 구조

```
statistics-app/
├── src/
│   ├── main.jsx          # React 진입점
│   ├── App.jsx           # 메인 앱 컴포넌트
│   └── supabase.js       # Supabase 연결 + KV 헬퍼
├── index.html
├── vite.config.js
├── package.json
├── supabase_setup.sql    # DB 초기화 SQL
├── .env.example          # 환경변수 예시
└── .gitignore
```

---

## ❓ 자주 묻는 질문

**Q. 무료인가요?**  
Supabase 무료 플랜(500MB DB, 월 50만 요청)과 Vercel 무료 플랜으로 충분합니다.

**Q. 데이터가 사라지나요?**  
`supabase_setup.sql`의 마지막 두 줄(pg_cron)을 실행하면 7일 이상 지난 데이터가 자동 삭제됩니다. 영구 보관을 원하면 해당 줄을 삭제하세요.

**Q. URL을 학생들에게 어떻게 공유하나요?**  
Vercel 배포 후 생성된 URL을 QR코드로 만들어 공유하거나, Vercel 설정에서 커스텀 도메인을 연결할 수 있습니다.
