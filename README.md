# Todays Christian English

> **매일 설교로 배우는 크리스천 영어**  
> “매일 영어 공부하고 싶은데 이왕이면 말씀으로 배우고 싶어서 만든 본격 크리스천 영어 채널”

공개 도메인 고전 설교에서 고른 **오늘의 핵심 문장 10개**로 발음·강세, 문장 구조, 핵심 문법, 설교 문맥, 현대어 요약, 한국어 번역, 응용 문장, TTS 섀도잉, 복습 퀴즈까지 매일 학습하는 정적 웹 아카이브입니다. 빌드 도구 없이 순수 HTML/CSS/JavaScript와 JSON만으로 동작하며 Vercel, GitHub Pages 등 정적 호스팅에 그대로 올릴 수 있습니다.

- **사이트 제목**: Todays Christian English — 매일 설교로 배우는 크리스천 영어
- **현재 수록**: DAY 001–003 (설교 30문장, 단어 30개, 퀴즈 9문항)
- **설교자 디렉터리**: 공개 도메인 고전 설교자 9명
- **성경 번역**: World English Bible (WEB, Public Domain)
- **저작권 원칙**: 설교자 사후 70년 경과 + 원문 공개 도메인 + 한국어 번역·해설 전면 새로 작성

---

## 1. 빠른 로컬 미리보기

프로젝트 폴더에서:

```bash
cd projects/todays-christian-english
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000 접속
```

`index.html`을 파일로 직접 열지 말고 반드시 로컬 서버로 여세요. `data/*.json`을 `fetch`로 불러오기 때문입니다.

주요 경로:

| 경로 | 화면 |
|---|---|
| `/` 또는 `/index.html` | 홈 · 오늘의 DAY 히어로 · 아카이브 검색/필터 |
| `/#/day/1` | DAY 001 학습 화면 |
| `/#/day/2` | DAY 002 학습 화면 |
| `/#/day/3` | DAY 003 학습 화면 |
| `/#/preachers` | 공개 도메인 설교자 디렉터리 |
| `/about.html` | 소개 (AdSense 심사용 정적 페이지) |
| `/copyright.html` | 저작권·퍼블릭 도메인 안내 |
| `/privacy.html` | 개인정보처리방침 |
| `/contact.html` | 문의 안내 |

`?day=1` 형태의 쿼리도 `#/day/1`로 자동 연결됩니다.

---

## 2. 파일 구조

```text
projects/todays-christian-english/
├── index.html                 # 홈 + 아카이브 + 설교자 SPA 셸
├── styles.css                 # 반응형 에디토리얼 스타일 (라이트/다크)
├── app.js                     # 해시 라우팅, 필터, TTS, 진도, 퀴즈, 마크다운 복사
├── about.html                 # 소개
├── copyright.html             # 저작권·퍼블릭 도메인 안내
├── privacy.html               # 개인정보처리방침
├── contact.html               # 문의 안내
├── 404.html                   # 정적 호스팅용 404
├── vercel.json                # Vercel 정적 배포 설정 + 보안 헤더
├── .nojekyll                  # GitHub Pages Jekyll 비활성화
├── robots.txt                 # 크롤링 허용
├── README.md
├── assets/
│   ├── favicon.svg
│   ├── og-cover.svg           # Open Graph 대표 이미지 원본
│   ├── og-cover.png           # Open Graph 대표 이미지 (1200×630 PNG)
│   └── policy.js              # 정적 정책 페이지용 테마 토글/연도
├── data/
│   ├── index.json             # 사이트 메타, DAY 목록, 설교자 목록, 스키마 버전
│   ├── preachers.json         # 공개 도메인 설교자 디렉터리 9명
│   └── days/
│       ├── 001.json           # DAY 001 — Charles H. Spurgeon (1855)
│       ├── 002.json           # DAY 002 — Dwight L. Moody (1884)
│       └── 003.json           # DAY 003 — J. C. Ryle (1900)
├── verification/
│   ├── verify_quotes.py       # 인용문 30개를 원문 스냅샷과 기계 대조
│   ├── day_001_quotes.json    # 검증 결과
│   ├── day_002_quotes.json
│   ├── day_003_quotes.json
│   ├── browser_verification.json
│   └── sources/
│       ├── spurgeon_1855.txt  # 공개 도메인 원문 전사 스냅샷
│       ├── moody_1884.txt
│       └── ryle_1900.txt
└── preview_*.png              # 데스크톱/모바일 검증 스크린샷
```

### 주요 기능

- **홈**: `featured_day` 히어로, 오늘의 말씀 카드, 연속 학습일/완료 DAY/문장 수/설교자 수 통계, 아카이브 검색·설교자·난이도·학습 상태 필터.
- **DAY 학습**: 설교 헤더(설교자·생몰·전통·설교 제목·본문·연도·난이도·학습 시간·공개 도메인 배지), 출처 근거, 0번 말씀, ① 문장 10개, ② 단어 10개, ③ 섀도잉 체크, ④ 퀴즈 3문항, 이전/다음 DAY.
- **TTS**: Web Speech API 사용. 각 문장에 0.75x / 1.0x 버튼, 단어에 TTS 버튼. 외부 유료 음성 API 없음.
- **학습 저장**: `localStorage`에만 저장. 체크한 섀도잉, 완료한 DAY, 연속 학습일(현재/최고/마지막 날짜), 테마. 서버 전송 없음.
- **복사 도구**: 현재 DAY 링크 복사, 블로그용 마크다운 복사(문장·단어·체크리스트·퀴즈 포함).
- **테마**: 따뜻한 아이보리 라이트 모드 ↔ 짙은 슬레이트 네이비 다크 모드.
- **SEO**: `<title>`, meta description, Open Graph, JSON-LD(`WebSite`, `LearningResource`), 시맨틱 헤딩.
- **AdSense 준비**: `index.html`과 `app.js`의 `ADSENSE_SLOT_*` 주석 위치에 광고 코드를 넣을 빈 `<aside class="ad-slot">`가 준비되어 있습니다. 현재는 광고 스크립트가 전혀 로드되지 않습니다.

---

## 3. DAY 004+ 매일 추가하는 방법

### 3-1. 새 설교 고르기 (저작권 체크 먼저)

1. **설교자**: 사망 후 70년이 지난 공개 도메인 인물인지 확인합니다. 2026년 기준으로는 1956년 이전에 사망한 설교자가 안전합니다. (예: Spurgeon 1892, Moody 1899, Ryle 1900, Edwards 1758, Whitefield 1770, Wesley 1791)
2. **원문**: 1931년 이전에 간행된 설교집·설교 전사본을 고릅니다.
3. **피할 것**: CCEL XML의 편집자 서문·각주·현대어 개정판, 현대 저작권 번역본(NIV, ESV, 개역개정 등), 다른 블로그의 요약·번역.
4. **성경**: WEB(World English Bible) 본문을 사용합니다. 예: `https://bible-api.com/에베소서%203:19?translation=web` (URL 인코딩 필요). KJV/BSB도 공개 도메인이면 가능하나 DAY 내에서는 한 역본으로 통일하세요.

### 3-2. 원문 스냅샷과 인용문 검증

1. 원문 페이지를 내려받아 `verification/sources/{preacher}_{year}.txt`로 저장합니다. HTML에서 본문 문단만 뽑아 평문으로 저장하면 됩니다.
2. 설교에서 **정확히 10문장**을 고릅니다. 너무 길면 문장을 자르지 말고, 가능하면 원문의 완결된 문장을 그대로 발췌합니다. 고어 철자(`armour`, `Holy Ghost`, `unto`)는 그대로 둡니다.
3. `verification/verify_quotes.py`의 `SOURCES` 딕셔너리에 새 DAY 번호와 스냅샷 경로를 추가합니다.
4. `python3 verification/verify_quotes.py` 실행 → `day_004_quotes.json`이 생성되고 10/10이어야 통과입니다.
5. 인용문과 별도로 **현대어 요약(paraphrase)**을 새로 씁니다. paraphrase는 원문 인용이 아니며 화면에서 `MODERN ENGLISH`로 구분됩니다.

### 3-3. JSON 작성

`data/days/003.json`을 복사해 `data/days/004.json`으로 만들고 아래 필드를 채웁니다. `day`는 숫자, `id`는 0을 채운 3자리 문자열이어야 합니다.

```json
{
  "day": 4,
  "id": "004",
  "title": "한국어 DAY 제목",
  "subtitle": "영어 설교 제목",
  "preacher": {
    "id": "preacher_id",
    "name": "English Name",
    "name_ko": "한국어 이름",
    "dates": "생년–몰년",
    "death_year": 1900,
    "tradition": "전통 · 소속",
    "tradition_short": "짧은 전통"
  },
  "sermon": {
    "title": "Sermon Title",
    "title_ko": "설교 제목 한국어",
    "preached": "1855-03-11 또는 간행 연도",
    "preached_label": "화면에 표시할 연도 설명",
    "venue": "장소 또는 설교집 정보",
    "published": "원문 간행 정보",
    "scripture": "Book Chapter:Verse",
    "scripture_ko": "한국어 본문",
    "scripture_translation": "WEB",
    "source_url": "https://...",
    "source_label": "원문 출처 표시명",
    "source_detail": "출처·편집 원칙 설명"
  },
  "public_domain": { "badge": "100% Public Domain", "author_died": 1900, "basis": "근거" },
  "difficulty": { "level": 4, "label": "고급", "cefr": "C1", "study_minutes": 35 },
  "summary": "DAY 소개 2–3문장",
  "verse": {
    "reference": "Hebrews 12:1-2",
    "reference_ko": "히브리서 12:1-2",
    "translation": "WEB",
    "english": "WEB 원문 그대로",
    "korean": "새로 번역한 한국어",
    "reflection": "한 줄 묵상"
  },
  "key_sentences": [
    {
      "id": 1,
      "english": "원문에서 그대로 발췌한 문장",
      "paraphrase": "새로 쓴 현대어 요약",
      "pronunciation": "한글 발음 표기 (강세: ...)",
      "korean": "정확한 한국어 번역",
      "structure": "성분 분해 (화살표/슬래시 사용, 백틱으로 코드 강조 가능)",
      "grammar": "핵심 문법 설명",
      "context": "설교 안에서의 문맥",
      "application_en": "영어 응용 문장",
      "application_ko": "한국어 응용 문장",
      "focus": "key phrase"
    }
  ],
  "vocabulary": [
    {
      "word": "word",
      "pos": "명사",
      "pronunciation": "한글 발음 (강세: 음절)",
      "meaning": "문맥의 뜻",
      "hint": "English synonym/hint",
      "example_en": "짧은 예문",
      "example_ko": "예문 한국어"
    }
  ],
  "shadowing": { "tip": "섀도잉 팁", "steps": ["1단계", "2단계", "3단계", "4단계"] },
  "quiz": [
    { "question": "질문", "options": ["보기1", "보기2", "보기3", "보기4"], "answer": 0, "explanation": "해설" }
  ],
  "closing": "마무리 한 걸음"
}
```

작성 후 `data/index.json`의 `days` 배열에 새 항목을 추가합니다. 홈 히어로에 띄우려면 `site.featured_day`를 새 DAY 번호로 바꾸고 `site.updated`도 갱신하세요. 새 설교자를 디렉터리에 추가하려면 `data/preachers.json`에 항목을 추가합니다.

### 3-4. 추가 후 확인

```bash
cd projects/todays-christian-english
python3 verification/verify_quotes.py
python3 -m http.server 8000
```

- `/#/day/4`가 열리고 문장 10개·단어 10개·퀴즈 3문항이 보이는지 확인
- 모바일(390px)과 데스크톱(1440px)에서 가로 스크롤이 생기지 않는지 확인
- `featured_day`를 바꾼 경우 홈 히어로와 이전/다음 DAY 링크 확인

> **연도 표기 주의**: 어떤 설교는 설교 연도가 별도로 확인되지 않고 설교집 간행 연도만 남아 있습니다. 이 사이트는 DAY 002(무디)를 1884년 간행, DAY 003(라일)을 1900년 유고 설교집 간행으로 정확히 표시합니다. 추정 연도를 실제 설교 연도처럼 쓰지 마세요.

---

## 4. 배포 방법

### 4-1. Vercel

1. 프로젝트 폴더를 Git 저장소에 올리거나, Vercel 대시보드에서 폴더를 Import합니다.
2. Framework Preset: **Other**
3. Build Command: 비움 / Output Directory: 비움(루트 그대로)
4. Deploy를 누르면 `index.html`, `styles.css`, `app.js`, `data/`가 정적 파일로 서빙됩니다. `vercel.json`의 `cleanUrls:true`로 `/about` 같은 경로도 사용할 수 있습니다.
5. 배포 후 Settings → Domains에서 도메인을 연결합니다.

CLI를 쓸 경우(로그인 후):

```bash
cd projects/todays-christian-english
npx vercel --prod
```

### 4-2. GitHub Pages

1. 이 폴더의 내용을 GitHub 저장소 루트에 올립니다.
2. 저장소 **Settings → Pages → Build and deployment**에서 Source를 **Deploy from a branch**로 두고, Branch를 `main` / `/ (root)`로 선택합니다.
3. `.nojekyll` 파일이 포함되어 있어 Jekyll 빌드 없이 정적 파일 그대로 배포됩니다.
4. 해시 라우팅(`#/day/1`)이므로 `username.github.io/repo/` 하위 경로에서도 별도 rewrite 설정 없이 동작합니다.
5. 프로젝트 페이지 주소가 `https://username.github.io/repo/`라면, 필요 시 `index.html`의 정적 메타 설명과 `robots.txt` 주석을 실제 주소에 맞게 확인하세요.

### 4-3. 배포 전 체크리스트 (중요)

배포 전에 아래 항목을 반드시 처리하세요. 현재 저장소는 “배포 준비 완료” 상태이지만 운영자 정보가 필요한 자리표시자가 남아 있습니다.

- [ ] **문의 이메일 교체**: `privacy.html`, `contact.html`의 `contact@todays-christian-english.com`을 실제 수신 가능한 이메일로 바꾸고, 이메일 아래의 “※ 배포 전 운영자가 실제 수신 이메일로 교체해야 합니다.” 안내 문단을 삭제하세요.
- [ ] **도메인 메타 교체**: `index.html` 상단의 주석 처리된 `canonical`, `og:url`, `og:image`를 실제 도메인으로 바꾸고 주석을 해제하세요. `og:image`는 `https://실제도메인/assets/og-cover.png`를 사용하면 됩니다(1200×630).
- [ ] **robots.txt**: `Sitemap:` 주석을 해제하고 실제 도메인으로 바꾸거나, 사이트맵이 없으면 그대로 두어도 됩니다.
- [ ] **AdSense**: 승인 전에는 광고를 넣지 않습니다. 승인 후 `index.html`과 `app.js`의 `ADSENSE_SLOT_HOME_INLINE`, `ADSENSE_SLOT_DAY_BOTTOM` 주석 위치에 광고 단위 코드를 넣으세요. `ads.txt`는 AdSense에서 받은 내용으로 추가합니다.
- [ ] **정책 페이지 검토**: `privacy.html`의 시행일·문의처·광고 문구가 실제 운영 방식과 맞는지 확인하세요.
- [ ] **이메일 주소가 공개되는 것에 동의하는지 확인**: 문의처는 사이트에 공개됩니다. 개인 네이버 메일을 그대로 노출하지 말고, 가능하면 사이트 전용 주소나 별칭을 쓰세요.
- [ ] **설교 원문 링크 재확인**: 배포 시점에 `verification/sources/`의 스냅샷과 `verify_quotes.py`를 다시 실행하세요.

---

## 5. 저작권 체크리스트

새 DAY를 추가할 때마다 아래를 확인하세요.

- [ ] 설교자가 1956년 이전에 사망했는가? (한국 사후 70년 기준)
- [ ] 원문이 1931년 이전 간행물인가? (미국 공개 도메인 기준)
- [ ] 공개 도메인 판본의 설교 본문만 사용했는가?
- [ ] CCEL XML·현대어 개정판의 편집자 서문·각주·윤문을 복사하지 않았는가?
- [ ] 성경 인용이 WEB/KJV/BSB 등 공개 도메인 번역인가? (현대 저작권 번역 사용 금지)
- [ ] 인용문 10개가 원문 스냅샷과 기계 대조로 10/10 통과했는가?
- [ ] 한국어 번역·현대어 요약·문법 해설·단어 풀이·퀴즈를 직접 새로 썼는가?
- [ ] `copyright.html`의 DAY 출처 표와 `data/days/00N.json`의 `source_url`이 맞는가?
- [ ] `data/preachers.json`의 `pd_basis`에 사망 연도·간행 연도·근거를 적었는가?

현재 DAY 001–003의 검증 결과는 `verification/day_00{1,2,3}_quotes.json`에 있으며, 2026-12-26 기준 **30/30 문장이 원문과 일치**했습니다.

| DAY | 설교자 (생몰) | 설교 | 원문 간행 | 원문 출처 |
|---|---|---|---|---|
| 001 | Charles H. Spurgeon (1834–1892) | Consolation Proportionate to Spiritual Sufferings | 1855, New Park Street Pulpit Vol.1 No.13 | [The Spurgeon Library](https://www.spurgeon.org/sermons/consolation-proportionate-to-spiritual-sufferings) |
| 002 | Dwight L. Moody (1837–1899) | Love that Passeth Knowledge | 1884, The Way to God and How to Find It | [The Sermon Archive](https://thesermonarchive.org/sermons/moody/love-that-passeth-knowledge/) / [Project Gutenberg #30449](https://www.gutenberg.org/ebooks/30449) |
| 003 | J. C. Ryle (1816–1900) | The Christian Race | 1900, The Christian Race and Other Sermons | [Reading His Word](https://readinghisword.com/study/sermons/ryle-0712.html) |

성경 인용은 [World English Bible](https://ebible.org/web/) (Public Domain)을 사용했습니다.

### 알려진 한계와 주의사항

- **DAY 002·003의 연도**: 002는 무디의 강연집 *The Way to God and How to Find It*(1884)을, 003은 라일 사후 간행된 설교집 *The Christian Race, and Other Sermons*(1900)을 기준으로 한 “간행 연도”입니다. 실제 설교 날짜가 아닌 경우 화면에도 “간행”으로 표시했습니다.
- **원문 전사본**: Ryle 설교 전사본은 원문 스캔을 기계 판독·교정한 자료로 일부 다른 구간에 OCR 오류가 있을 수 있습니다. 이 사이트가 인용한 30문장은 모두 깨끗하게 대조된 문장만 골랐습니다.
- **TTS**: Web Speech API는 브라우저·OS의 음성 엔진에 따라 목소리 품질과 사용 가능 여부가 달라집니다. 음성이 없는 환경에서는 안내 토스트가 표시됩니다.
- **광고**: AdSense 코드는 아직 삽입되지 않았습니다. 광고 심사·정책 준수는 계정 승인 후 별도로 확인해야 합니다.
- **문의 이메일**: 위 “배포 전 체크리스트”의 자리표시자를 반드시 교체해야 합니다.

---

## 6. 검증 기록

### 6-1. 인용문 대조

```bash
cd projects/todays-christian-english
python3 verification/verify_quotes.py
```

2026-12-26 실행 결과:

```text
day 1: 10/10 quotes verified -> day_001_quotes.json
day 2: 10/10 quotes verified -> day_002_quotes.json
day 3: 10/10 quotes verified -> day_003_quotes.json

TOTAL: 30/30 quotes verified
```

비교는 굽은따옴표/줄표 정규화, Unicode NFKC, 소문자화, 공백·구두점 앞 공백 정규화 후 부분 문자열 포함 여부로 판단합니다.

### 6-2. 브라우저 검증

로컬 Python HTTP 서버와 Chromium(Playwright)으로 데스크톱 1440px / 모바일 390px을 검증했습니다.

- 콘솔 오류 **0건**, 페이지 예외 **0건**, 로컬 요청 실패 **0건**
- 홈: DAY 카드 3개, 히어로 DAY 003, 검색·설교자·난이도·학습 상태 필터, 빈 상태
- DAY 001: 문장 10개, 단어 10개, TTS 버튼 30개, 공개 도메인 배지·출처 링크
- 섀도잉: 체크 시 연속 학습일 1일, 10문장 모두 체크 시 DAY 완료, 같은 날 중복 체크로 연속일 증가 없음
- 퀴즈: 즉시 채점·해설 표시, 3/3 점수, 다시 풀기 초기화
- 복사: DAY 링크(`#/day/1`), 블로그용 마크다운 전체 섹션 복사
- 테마: 라이트 ↔ 다크 전환 및 localStorage 유지
- 설교자 디렉터리 9명, DAY 001→002 다음 내비게이션, `?day=3` 별칭 라우팅
- `about.html`, `copyright.html`, `privacy.html`, `contact.html` 렌더링
- 존재하지 않는 DAY(`#/day/99`) → 안내 화면
- 모바일 가로 스크롤 없음(홈·DAY·설교자·개인정보처리방침)

스크린샷:

- `preview_desktop_home.png` — 데스크톱 홈
- `preview_desktop_day.png` — DAY 001 상단
- `preview_desktop_day_sentences.png` — DAY 001 문장 카드
- `preview_desktop_day_dark.png` — 다크 모드
- `preview_desktop_shadowing.png` — 섀도잉 체크
- `preview_desktop_quiz.png` — 퀴즈 채점 결과
- `preview_desktop_preachers.png` — 설교자 디렉터리
- `preview_mobile_home.png` — 모바일 홈
- `preview_mobile_day.png` — 모바일 DAY 002 상단
- `preview_mobile_vocab.png` — 모바일 단어 카드
- `preview_mobile_shadowing.png` — 모바일 섀도잉
- `preview_mobile_preachers.png` — 모바일 설교자 디렉터리
- `preview_mobile_privacy.png` — 모바일 정책 페이지

> 검증 환경 메모: 이 작업 환경에서는 원격 `browser_*` 도구가 `127.0.0.1` 접근을 차단하고, 셸 백그라운드 프로세스가 호출 간 유지되지 않아 임시 터널도 유지할 수 없었습니다. 그래서 동일한 Chromium 엔진을 로컬 Playwright로 실행해 스크린샷과 콘솔 로그를 수집했습니다. 위 화면은 모두 실제 로컬 서버(`python3 -m http.server`)에서 렌더링한 결과입니다.

---

## 7. 기술 메모

- **라우팅**: `#/`, `#/day/:n`, `#/preachers`. `index.html` 외 정책 페이지는 별도 정적 HTML.
- **상태**: `localStorage` 키 `tce.progress.v1` (완료 DAY, 섀도잉 체크, 연속 학습일), `tce.theme`.
- **연속 학습일**: 로컬 날짜 기준. 마지막 학습일이 어제면 +1, 오늘이면 유지, 그보다 전이면 1로 리셋. 같은 날 여러 번 체크해도 하루 1일만 증가.
- **TTS**: `SpeechSynthesisUtterance`, `lang='en-US'`, rate 0.75/1.0. 브라우저가 지원하지 않으면 토스트 안내.
- **접근성**: 스킵 링크, 시맨틱 랜드마크, 라벨, `aria-live`, `aria-current`, 키보드 포커스 링, `prefers-reduced-motion` 대응.
- **반응형**: 모바일 1열 → 560px 2열 → 800px 3열/4열. 단어 표는 639px 이하에서 카드형으로 전환.
- **외부 의존성**: Pretendard 웹폰트(jsDelivr)만 선택적으로 로드. 실패해도 시스템 폰트로 정상 표시됩니다.

---

## 8. 다음에 이어서 할 일 (선택)

- DAY 004+ 원고 추가 (예: Jonathan Edwards, George Whitefield, John Wesley)
- 문의 이메일·도메인 메타 교체 후 Vercel/GitHub Pages 배포
- AdSense 승인 후 광고 슬롯 삽입 및 `ads.txt` 추가
- `sitemap.xml` 생성(현재는 `robots.txt`만 제공)
- 설교 원문별 오디오 북마크·검색 인덱스 확장이 필요하면 `data/index.json`에 요약 필드를 추가
