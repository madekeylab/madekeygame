# madekeygame — 스위치축 찾기

키보드 스위치 사진을 찍으면 **브랜드 · 스템 색상 · 상부 하우징 색상 · 하부 하우징 색상**을 인식해
스위치 데이터베이스에서 가장 비슷한 스위치를 찾아주는 서비스입니다.

## 동작 방식

1. 브라우저에서 사진 촬영/선택 → 최대 1568px JPEG로 축소해 서버로 전송
2. 서버가 Claude 비전(`claude-opus-5-5`)으로 사진을 분석해 정해진 색상 어휘로 값을 뽑음 (`src/analyze.js`)
3. 그 값으로 DB를 점수 매칭 (`src/search.js`)
   - 가중치: 브랜드 3, 스템 3, 상부 2, 하부 2
   - 같은 색 = 100%, 헷갈리기 쉬운 색(예: 투명↔스모키, 흰색↔우유빛) = 50%
   - 모르는 항목(사진에 안 보임, 로고 없음)은 계산에서 빠짐
4. 인식이 틀렸으면 화면에서 직접 고쳐서 다시 검색할 수 있음

## 실행

```bash
npm install
export ANTHROPIC_API_KEY=...   # 사진 분석에 필요
npm start                      # http://localhost:3000
npm test
```

## 데이터베이스

`data/switches.json` 한 파일입니다. 레코드 예:

```json
{ "id": "gateron-milky-yellow", "name": "Gateron Milky Yellow", "brand": "Gateron",
  "type": "linear", "stem_color": "yellow", "top_housing_color": "milky",
  "bottom_housing_color": "milky", "actuation_force_g": 50, "verified": false }
```

- 색상 값은 `src/colors.js`의 표준 키만 허용 (서버 시작 시 검증)
- 브랜드 별칭(체리/게이트론/Durock 등)은 `src/brands.js`
- `verified: false` = 아직 실물로 확인 안 된 데이터 (화면에 "미검증" 표시)
- 추가: 파일을 직접 편집하거나 `POST /api/switches`

## API

| 메서드 | 경로 | 설명 |
|---|---|---|
| POST | `/api/identify` | `{ "image": "data:image/jpeg;base64,..." }` → 분석 결과 + 후보 |
| GET | `/api/search?brand=&stem_color=&top_housing_color=&bottom_housing_color=` | 조건 검색 |
| GET | `/api/switches` | 전체 목록 |
| POST | `/api/switches` | 스위치 추가 |
| GET | `/api/meta` | 색상/브랜드 목록 |

## 공급사 카탈로그 DB

| 파일 | 내용 |
|---|---|
| `data/catalog_mathew_2026-11.json` | MATHEW TECHNOLOGY 스위치 163종 (스펙, USD 단가, MOQ, 사진 경로) |
| `data/keycaps_vstarkeeb_2026-11.json` | Vstarkeeb 염료승화 PBT 키캡 17종 (프로파일, 키 수, 색상, 단가, 사진 경로) |
| `data/images/switches/`, `data/images/keycaps/` | 카탈로그 PDF에서 잘라낸 제품 사진 |

사진 검색용 `data/switches.json`과는 별개입니다. 사진 검색에 쓰려면 스템·하우징 색상을 채워 옮겨야 합니다.
