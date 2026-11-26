# Android 학습 잠금화면 — 첫 구현

## 설치와 사용

- 테스트 설치 파일: deployment/hannppyeom-debug.apk
- Android 9(API 28) 이상, 디버그 서명된 개발용 APK.
- 앱 설치 후 오른쪽 위 학습 설정 → 학습 잠금화면 체험.
- 짧은 지문을 읽고 슬라이더를 오른쪽 끝으로 밀면 학습 화면을 닫는다. 별도의 닫기 버튼과 시스템 뒤로 가기도 사용할 수 있다.
- 학습 설정 → 잠금화면 알림 켜기에서 알림 권한을 허용하면 알림을 눌러 진입할 수 있다. 알림 끄기 버튼으로 해제한다.

## 현재 지원 범위

기존 시스템 잠금 위에 표시할 수 있는 Activity(setShowWhenLocked)를 구현했다. 학습 화면을 닫아도 PIN·생체인증을 해제하지 않는다. 앱 안의 학습 파일을 APK에 포함해 외부 웹 서버가 필요 없고, 인터넷 권한도 요청하지 않는다.

화면을 켤 때마다 자동으로 학습 화면을 강제 실행하는 기능은 구현하지 않았다. Android 14 이상에서 전체 화면 알림의 기본 허용 대상은 전화·알람 중심이고, 최근 Android는 백그라운드 Activity 시작도 제한한다. 첫 버전은 앱 내 체험 및 사용자가 누르는 알림으로 진입한다. 일반 웹/PWA는 휴대폰 시스템 잠금 위에 직접 표시할 수 없으며 웹에서는 디자인 미리보기만 제공한다.

## 빌드

Node.js 24 이상, Android Studio JDK, Android SDK 37.0 및 Build Tools 36.0.0이 필요하다.

```powershell
npm.cmd run android:build
```

웹을 빌드한 뒤 Android APK와 lint를 검사하고 deployment/hannppyeom-debug.apk로 복사한다. Gradle wrapper 9.6.0과 Android Gradle Plugin 9.5.0을 사용한다. APK가 포함한 학습 화면 변경은 앱을 다시 빌드·설치해야 반영된다.

## 검증 결과와 남은 확인

- 웹 코드 검사·타입 검사·빌드, 기존 테스트 39개 통과.
- Android assembleDebug와 lintDebug 통과(오류 0개, 경고 3개: Gradle 새 버전 안내, JavaScript 필요성 안내, 백업 규칙 관련).
- 브라우저에서 짧은 지문 미리보기·슬라이더 끝에서 닫기 확인, 콘솔 오류 없음.
- Service Worker 캐시 오류·오프라인·네트워크 복구·없는 경로 처리 6개 검사 통과.
- 연결된 Android 기기와 AVD가 없어 실제 설치·잠금 상태·알림 진입은 아직 기기에서 검증하지 못했다.
- 단말 제조사·OS의 잠금화면 알림 정책에 따라 알림 진입 전에 인증을 요구할 수 있다.

## 배포 접속 점검 (2026-11-26)

hannppyeom.pages.dev와 hanppyeom-literacy.pages.dev는 HTTP 200이었다. ChatGPT 안의 브라우저에서 처음 열기는 성공했으나 새로고침 후 ERR_FAILED가 재현됐다. 서버 응답 정상만으로 브라우저 접속 문제까지 해결됐다고 볼 수 없다.

복구 개선: 온라인 탐색은 네트워크 우선, 5초 제한 뒤 설치된 캐시 사용. 캐시 API 오류가 나도 탐색 Promise를 거절하지 않고 연결 안내를 표시한다. robots.txt와 없는 경로는 앱 HTML 캐시로 대체하지 않는다. 이번 개선은 최신 ZIP에 포함되며, Cloudflare 재배포 전에는 공개 주소에 적용되지 않는다.

공식 근거:
- https://developer.android.com/reference/android/app/Activity#setShowWhenLocked(boolean)
- https://developer.android.com/about/versions/14/behavior-changes-14
