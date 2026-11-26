# hannppyeom GitHub 자동 배포

현재 Cloudflare Pages 프로젝트는 Direct Upload 방식이므로 네이티브 Git integration으로 전환할 수 없다. 기존 hannppyeom.pages.dev 주소를 유지하면서 GitHub Actions가 빌드한 dist 폴더를 Wrangler로 배포한다. Cloudflare 목록에는 No Git connection이 계속 표시될 수 있다.

## 연결에 필요한 설정

1. Cloudflare API Tokens에서 새 Custom Token을 만든다.
2. 권한은 Account → Cloudflare Pages → Edit만 선택한다. Account Resources는 hannppyeom이 속한 해당 계정만 지정한다. 다른 계정이나 DNS·결제·사용자 관리 권한은 부여하지 않는다.
3. 토큰을 GitHub RefChris/hannppyeom → Settings → Secrets and variables → Actions → New repository secret에 CLOUDFLARE_API_TOKEN이라는 이름으로 저장한다.
4. 같은 위치에 CLOUDFLARE_ACCOUNT_ID를 저장한다. 값은 Cloudflare 해당 계정의 Account ID이다.
5. GitHub Actions → Deploy to Cloudflare Pages → Run workflow로 main을 실행한다.

API 토큰은 채팅·소스·.env·문서에 적지 않는다. 생성 화면에 표시된 값을 사용자가 직접 GitHub Secret에 넣는다. 토큰 생성과 Secret 저장은 사용자 작업 단계다. 토큰에 만료일을 설정했다면 만료 전에 갱신해야 이후 배포도 동작한다.

## 이후 동작

main push → 자격 증명 확인 → npm ci → 테스트·코드 검사 → 웹 빌드·Service Worker 복구 검사 → hannppyeom Production 배포.

- Actions는 고정된 공식 커밋을 사용한다.
- 동일 프로젝트의 Production 배포는 순서대로 실행한다.
- 토큰이 없으면 빌드 전에 설정 안내와 함께 중단한다. 토큰 값은 로그에 출력하지 않는다.
- Android 소스와 APK 빌드는 이 웹 배포와 별개다. APK에는 다시 설치해야 새 화면이 반영된다.
- 이 연결 방식은 Cloudflare Pages 네이티브 Git 연결 표시를 바꾸지 않는다. 그 표시가 필요하면 Git integration 방식의 새 Pages 프로젝트가 필요하다.

첫 실행에서 GitHub Actions와 Wrangler의 배포 성공을 확인하기 전에는 자동 배포 연결이 완료된 상태가 아니다.

공식 안내: https://developers.cloudflare.com/pages/how-to/use-direct-upload-with-continuous-integration/
