# Android 학습 잠금화면 — 0.2.0

## 설치와 사용

- 테스트 설치 파일: deployment/hannppyeom-debug.apk
- Android 9(API 28) 이상, 디버그 서명된 개발용 APK.
- 앱 설치 후 오른쪽 위 학습 설정 → 학습 잠금화면 체험.
- 짧은 지문을 읽고 슬라이더를 오른쪽 끝으로 밀면 학습 화면을 닫는다. 별도의 닫기 버튼과 시스템 뒤로 가기도 사용할 수 있다.
- 학습 설정 → 잠금화면 알림 켜기에서 알림 권한을 허용하면 알림을 눌러 진입할 수 있다. 알림 끄기 버튼으로 해제한다.
- 자동 표시: 학습 설정 → 잠금화면 자동 표시 켜기 → 시스템의 ‘다른 앱 위에 표시’에서 한뼘 허용 → 앱으로 돌아와 알림 권한을 선택한다. 켜짐 표시를 확인한 뒤 휴대폰을 잠갔다 켜면 시스템 잠금 위에 짧은 지문을 표시한다.
- 자동 표시 끄기 버튼 또는 상시 알림의 자동 표시 끄기로 감지를 종료한다. 수동 진입용 알림 끄기와 자동 표시 끄기는 별개다.
- 재부팅·강제 종료·시스템에 의한 서비스 종료 후에는 앱을 다시 열어야 감지가 재개된다. 삼성 기기에서 자동 표시가 멈추면 설정 → 애플리케이션 → 한뼘 → 배터리 → 제한 없음을 확인한다.

## 현재 지원 범위

기존 시스템 잠금 위에 표시할 수 있는 Activity(setShowWhenLocked)를 구현했다. 학습 화면을 닫아도 PIN·생체인증을 해제하지 않는다. 앱 안의 학습 파일을 APK에 포함해 외부 웹 서버가 필요 없고, 인터넷 권한도 요청하지 않는다.

0.2.0은 사용자가 승인한 SYSTEM_ALERT_WINDOW 권한과 상시 알림이 있는 specialUse 포그라운드 서비스를 사용한다. 앱이 보이는 상태에서 서비스를 시작하고 동적 SCREEN_OFF/SCREEN_ON 수신으로 잠갔다 켜는 동작을 감지한다. 시스템 잠금 중일 때만 한 번 실행하고 화면을 끄면 기존 덮개를 닫는다. 권한을 취소하거나 자동 표시를 끄면 실행하지 않는다. 화면을 강제로 켜거나 PIN·생체인증을 해제하지 않는다. 전체 화면 알림·접근성·기기 관리자 권한은 사용하지 않는다. 제조사별 추가 제한이 있어 S22 실기기 확인은 필요하다.

하단 겹침은 WebView 바깥 컨테이너에서 시스템 바·화면 잘림·키보드 Insets를 적용해 처리한다. 고정된 웹 하단 버튼도 실제 내비게이션 영역 위에 배치되며, 지문 잠금 화면에도 같은 시스템 영역 계산을 적용한다. 일반 웹/PWA는 시스템 잠금 위에 직접 표시할 수 없어 미리보기만 제공한다.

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
- 이번 빌드 시 연결된 Android 기기가 없어 S22의 자동 표시·권한 복귀·버튼/제스처 내비게이션은 실기기에서 검증하지 못했다. AVD 설정 파일은 있으나 실행 중인 기기는 없었다.
- 단말 제조사·OS의 잠금화면 알림 정책에 따라 알림 진입 전에 인증을 요구할 수 있다.

## 웹 배포와 APK

웹 공개 주소는 https://hannppyeom.pages.dev/ 이며 GitHub Actions 자동 배포를 사용한다. APK는 학습 파일을 내장하므로 새 네이티브 기능과 내장 화면은 새 APK를 설치해야 반영된다.

공식 근거:
- https://developer.android.com/reference/android/app/Activity#setShowWhenLocked(boolean)
- https://developer.android.com/about/versions/14/behavior-changes-14
- https://developer.android.com/guide/components/activities/secure-bal
- https://developer.android.com/develop/background-work/services/fgs/service-types
- https://developer.android.com/develop/ui/views/layout/edge-to-edge
