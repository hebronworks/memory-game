# Dotorio (가칭)

하루 3분, 누구나 즐기는 기억 게임. 지금은 **로그인 화면과 첫 설정(온보딩)** 까지 있습니다.

바로 보기: https://hebronworks.github.io/memory-game/

오른쪽(휴대폰에서는 오른쪽 끝 버튼)에 화면 이동과 색을 바꾸는 검토용 패널이 있습니다.
패널 없이 보려면: https://hebronworks.github.io/memory-game/?clean

## 실행

```
npm start   # http://localhost:8080
npm test    # 레벨 테스트 계산 확인
```

빌드 과정이 없습니다. `main`에 올리면 GitHub Pages에 그대로 반영됩니다.

## 구조

| 파일 | 하는 일 |
|---|---|
| `js/app.js` | 화면과 이동. 순서는 `ORDER` 에서 바꾼다 |
| `js/i18n.js` | 영어, 한국어 문구. 언어를 추가하는 곳 |
| `js/level.js` | 시작 레벨을 찾는 계산과 문제 만들기 |
| `squirrel/` | 다람쥐 그림 16개. 쓰는 곳은 [목록 페이지](https://hebronworks.github.io/memory-game/squirrel.html) 참고 |
| `js/art.js` | 물건 그림 |
| `js/motion.js` | 스프링 모션: 화면 전환, 고르기, 다람쥐 반응 |
| `js/color.js` | 강조 색 하나로 전체 색 만들기 |
| `js/panel.js` | 검토용 패널 |
| `js/brand.js` | 로그인 버튼 아이콘(임시) |
| `css/app.css` | 스타일 |

## 아직 연결하지 않은 것

- Google, Apple 로그인: 버튼을 누르면 다음 화면으로만 넘어간다
- 알림: 고른 값만 저장한다. 실제로 울리지 않는다
- 게임: 마지막 버튼은 안내만 보여준다
- 설정값은 사용한 브라우저에만 저장된다
