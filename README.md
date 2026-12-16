# Our Family Archive

가족의 일상을 사진과 짧은 메모로 남기는 정적 사이트입니다.
GitHub Pages에서 바로 열리도록 `index.html` · `css/` · `js/` · `img/` 만으로 구성되어 있습니다.

- 라이브 주소: https://wwanggo.github.io/family-archive/
- 저장소: https://github.com/wwanggo/family-archive

## 지금 들어 있는 것

| 구역 | 내용 |
| --- | --- |
| Albums | 앨범 카드 그리드 → 앨범을 누르면 사진 더 보기(다중 열) → 사진을 누르면 크게 보기(라이트박스, ← → / 스와이프) |
| Notes | 날짜별 짧은 일상 메모 타임라인 |
| Play | 벽돌깨기(Brick Breaker)와 달리기(Picnic Run). PC는 키보드, 폰은 터치 |
| About | 소개 글 |

PC·태블릿·폰 화면 크기에 맞춰 2열·3열로 바뀌고, 게임 화면은 화면 폭에 맞춰 비율대로 커지고 작아집니다.

## 사진 바꾸기 (코드 수정 없이)

`img/albums/<앨범이름>/` 안의 파일을 **같은 파일명**으로 덮어쓰면 됩니다.

```
img/albums/weekend-walk/cover.jpg   ← 앨범 대표 사진 (4:5 세로)
img/albums/weekend-walk/p01.jpg     ← 앨범 안 사진 1
img/albums/weekend-walk/p02.jpg     ← 앨범 안 사진 2 ...
```

- 대표 사진은 4:5(예: 1000×1250), 안쪽 사진은 세로·가로·정사각 아무 비율이나 괜찮습니다.
- 지금 들어 있는 사진은 모두 회색빛 자리표시용 이미지입니다. 실제 가족 사진으로 바꿔 주세요.
- 사진 개수를 바꾸거나 캡션을 고치려면 `js/app.js`의 `ALBUMS` 배열을 수정합니다.

## 글 고치기

| 무엇 | 어디 |
| --- | --- |
| 앨범 제목·날짜·설명·사진 캡션 | `js/app.js` → `ALBUMS` |
| Notes 메모 | `js/app.js` → `NOTES` |
| 앨범 분류(칩) | `js/app.js` → `CATEGORIES` (앨범의 `cat` 값과 맞춰야 함) |
| About 소개 글, 상단 공지 문구 | `index.html` |
| 사이트 이름(로고) | `index.html`의 `.logo-main`, `.logo-sub` |
| 색·글꼴·여백 | `css/style.css` 맨 위 `:root` 값 |
| 게임 난이도·속도 | `js/games.js` |

## 로컬에서 확인하기

`index.html`을 브라우저로 열면 대부분 그대로 보입니다. 게임 소리나 폰트가 이상하면 간단한 서버로 열어 보세요.

```bash
cd family-archive
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000
```

## GitHub Pages

- `main` 브랜치의 루트(`/`)를 그대로 올리면 됩니다. `.nojekyll` 파일이 있어 Jekyll 처리를 건너뜁니다.
- 코드를 고친 뒤에는 `git add . && git commit -m "..." && git push` 만 하면 1~2분 안에 사이트에 반영됩니다.

## 공개 사이트 주의

이 저장소는 **누구나 볼 수 있는 공개 사이트**입니다. 다음은 넣지 마세요.

- 실명(가족 이름), 집 주소, 전화번호, 이메일
- 예약번호·주문번호·차량번호
- 아이 학교·학원 이름, 다니는 시간대처럼 위치와 생활 패턴이 드러나는 정보
- 사진 안에 찍힌 현관문·차량번호·명패

사진을 올리기 전에 한 번씩 확인해 주세요.
