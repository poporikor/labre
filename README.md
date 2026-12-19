# LABRE 공식 랜딩페이지

GitHub Pages에서 main 브랜치 루트를 정적 파일로 제공합니다. 빌드나 서버 프로그램이 필요 없습니다.

| 진입 주소 | 동작 |
| --- | --- |
| https://poporikor.github.io/labre/ | 랜딩페이지 |
| https://poporikor.github.io/labre/card/ | 명함 QR에서 ../?src=card 로 이동 |
| https://poporikor.github.io/labre/id/ | 사원증 QR에서 ../?src=id 로 이동 |

인쇄된 QR이 사용하는 card/와 id/ 전체 및 루트 redirect.js의 경로와 내용을 보존하세요. 두 진입 페이지는 ../redirect.js를 읽습니다. 루트 랜딩은 이 스크립트를 로드하지 않습니다.

## 로컬 정적 확인

저장소 폴더 이름이 labre라면 **상위 폴더**에서 다음 명령을 실행하고 http://127.0.0.1:8000/labre/ 를 엽니다.

    python -m http.server 8000 --bind 127.0.0.1

card/와 id/를 각각 열어 주소에 ?src=card와 ?src=id가 남는지 확인합니다. 파일을 직접 열면 모듈과 공지 JSON을 읽을 수 없습니다.

## 운영 시 확인할 사항

- 공지 목록은 notices.json을 읽습니다. 샘플 5건은 예시로 표시됩니다. 실제 공지는 파일을 수정해 배포하며 정적 사이트에 관리자나 저장 API가 없습니다. 파일 전체가 공개되므로 비공개 정보는 넣지 마세요.
- 문의는 브라우저에서 [FormSubmit AJAX](https://formsubmit.co/ajax-documentation)로 직접 제출합니다. 전송하면 실제 메일 요청이 발생합니다. 수신자는 labre9595@gmail.com입니다. 서비스 접수 표시는 수신함 도착을 보장하지 않습니다.
- 배포 후 공개 URL에서 [활성화 안내](https://formsubmit.co/help)를 확인하고 수신 계정 소유자가 필요 시 직접 인증한 뒤 수신을 확인합니다. 인증 링크를 저장소에 올리지 마세요.
- 이미지 3종은 업무 자동화를 설명하기 위해 OpenAI 이미지 생성 도구로 제작한 연출 이미지입니다. 글꼴은 Pretendard와 고운바탕의 부분 글꼴이며 라이선스는 assets/에 있습니다.
