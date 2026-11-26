# 한뼘 PWA — Cloudflare Pages 배포

- 배포일: 2026-11-26 (한국 시간)
- 현재 앱 주소: https://hannppyeom.pages.dev/
- 외부 호스팅: 사용자의 Cloudflare 계정에 만든 Pages 프로젝트
- 프로젝트 이름: hannppyeom
- 배포 방식: Direct Upload (배포용 ZIP 업로드)
- 공개 접근: 로그인 없이 누구나 접속
- 배포 파일: deployment/hanppyeom-cloudflare.zip

## 휴대폰 설치

1. 안드로이드 Chrome에서 현재 앱 주소를 연다.
2. ‘오프라인 학습 준비 완료’ 표시를 확인한다.
3. Chrome 메뉴 → 홈 화면에 추가 → 설치를 누른다.

PC를 꺼도 Cloudflare에서 앱을 제공한다. 학습 파일 저장 완료 후 기기 내 피드백을 포함한 오프라인 학습을 지원한다. 실제 휴대폰의 설치 및 비행기 모드 실행은 기기에서 추가 확인해야 한다.

기록은 각 기기·브라우저·접속 주소에 저장된다. localhost나 이전 ChatGPT Sites 주소의 기록은 새 주소로 자동 이동하지 않는다.

## 다음 업데이트 배포

PowerShell에서 프로젝트 폴더를 열고 실행한다.

```powershell
npm.cmd run build
Compress-Archive -Path 'dist/*' -DestinationPath 'deployment/hanppyeom-cloudflare.zip' -Force
```

Cloudflare 대시보드 → Compute → Workers & Pages → hannppyeom → Create a new deployment에서 ZIP을 업로드하고 Production으로 배포한다. 새 프로젝트를 만들 필요는 없다. dist 폴더 안의 파일이 ZIP 최상위에 있어야 한다.

현재 빌드에는 API 서버·OpenAI 키·ChatGPT 실행 환경이 필요 없다. .env·소스·학습 기록은 ZIP에 포함하지 않는다. public/_headers는 Manifest의 형식과 Service Worker 업데이트 확인용 캐시 정책을 설정한다.

## 확인한 내용

- Cloudflare 대시보드의 ‘Success! Your project is deployed’ 표시 확인.
- 업로드 파일 10개 완료 확인.
- 공개 배포 주소에서 시작 화면과 학습 초기화 버튼 표시 확인.
- ‘오프라인 학습 준비 완료’ 표시 확인.
- 최신 배포 빌드 통과.

공식 업로드 안내: https://developers.cloudflare.com/pages/get-started/direct-upload/

현재 운영 주소는 위 Cloudflare 주소다.
