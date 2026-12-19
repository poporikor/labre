# LABRE Official Gateway

LABRE 명함(`/card`)과 사원증(`/id`) QR 코드가 가리키는 영구 게이트웨이 페이지입니다.
정적 파일만으로 동작하며 외부 의존성이 없습니다.

- 게이트웨이: https://poporikor.github.io/labre/
- 명함 QR: https://poporikor.github.io/labre/card
- 사원증 QR: https://poporikor.github.io/labre/id

## 공식 도메인으로 전환하기

명함·사원증을 다시 인쇄하지 않고 공식 사이트로 넘기려면 `redirect.js` 맨 위의 한 줄만 바꿔 커밋하면 됩니다.

```js
const OFFICIAL_URL = "https://labre.kr";
```

- 값이 비어 있으면(`""`) 게이트웨이 페이지가 그대로 열립니다.
- 값이 있으면 `/`, `/card`, `/id` 어느 주소로 들어와도 즉시 해당 주소로 이동합니다.
- `/card`·`/id`로 들어온 경우 `?src=card` / `?src=id`가 자동으로 붙어 전달됩니다.
  (예: `https://labre.kr/?src=id`)

## 구조

```
index.html      게이트웨이 본문 (로고, 소개, 연락처, 주요 프로젝트)
style.css       Tech Architect 테마 (gunmetal #25282E · silver #F1F5F9 · cobalt #3B82F6)
redirect.js     OFFICIAL_URL 한 줄 설정 + 즉시 리다이렉트 훅
card/index.html 명함 QR 진입점 → ../?src=card
id/index.html   사원증 QR 진입점 → ../?src=id
.nojekyll       GitHub Pages Jekyll 처리 비활성화
```
