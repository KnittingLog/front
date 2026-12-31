# 앱 출시 (스토어 배포)

앱은 Expo의 클라우드 서비스 **EAS**로 빌드하고 스토어에 올립니다. iOS 빌드도 클라우드에서 하므로 Mac이 없어도 됩니다.

```
코드 → EAS Build(스토어용 파일) → EAS Submit(스토어 업로드) → 테스트(TestFlight·비공개 테스트) → 심사 → 출시
```

## 1. 한 번만 준비

| 준비물 | 비용 | 비고 |
|---|---|---|
| Expo 계정 | 무료 | https://expo.dev |
| Apple Developer Program | 연 $99 | 본인 확인에 며칠 걸릴 수 있음 |
| Google Play Console | 한 번 $25 | 본인 확인 필요. **개인 계정은 정식 출시 전에 테스터 12명 이상이 14일 동안 비공개 테스트**를 해야 함(조직 계정은 해당 없음). 정책은 계정을 만들 때 다시 확인 |
| 백엔드 운영 주소 | - | `https://`로 시작해야 함 (예: `https://api.도메인`) |
| 개인정보처리방침 웹 주소 | - | 두 스토어 모두 필수 |
| 계정 삭제 안내 웹 주소 | - | Google Play 필수 |

```bash
npm install -g eas-cli      # 또는 매번 npx eas-cli
eas login
eas init                    # Expo 프로젝트를 만들고 app.json에 projectId를 적는다 → 커밋 (2026-12-31 완료: owner marchfirst01)
```

## 2. 서버 주소 넣기

`eas.json`의 두 프로필에 `env`를 추가해 백엔드 주소를 적고 커밋합니다. 비밀값이 아니라 앱에 그대로 들어가는 공개 주소입니다. (EAS는 빈 값을 허용하지 않으므로 주소가 정해진 뒤에 추가합니다.)

```json
"preview":    { ..., "env": { "EXPO_PUBLIC_API_URL": "https://api.도메인" } },
"production": { ..., "env": { "EXPO_PUBLIC_API_URL": "https://api.도메인" } }
```

주소가 비었거나 `https://`가 아니거나 `localhost`이면 빌드가 시작 단계에서 멈춥니다(`app.config.ts`). 개발 PC 주소가 든 앱이 스토어에 나가는 것을 막기 위해서입니다.

## 3. 빌드 프로필

| 프로필 | 용도 | 결과 |
|---|---|---|
| `preview` | 지인 폰에 바로 설치해 보는 테스트용 | Android `.apk`(링크로 설치), iOS는 등록한 기기에만 설치 |
| `production` | 스토어 제출용 | Android `.aab`, iOS `.ipa`. 빌드 번호는 EAS가 자동으로 올림 |

```bash
eas build --profile preview --platform android
eas build --profile production --platform all
```

첫 빌드 때 서명 키(Android 키스토어, iOS 인증서)를 EAS가 만들어 보관할지 묻습니다. **EAS에 맡기기**를 고르세요. 키를 잃어버리면 같은 앱으로 업데이트를 올릴 수 없습니다.

## 4. 스토어에 올리기

```bash
eas submit --profile production --platform ios       # App Store Connect → TestFlight
eas submit --profile production --platform android   # Play Console (처음 한 번은 Play Console에서 직접 업로드해야 함)
```

- **iOS**: 업로드되면 TestFlight에서 테스트하고, App Store Connect에서 스토어 정보를 채운 뒤 심사에 제출합니다.
- **Android**: Play Console에서 앱을 먼저 만들고, 첫 `.aab`는 웹에서 직접 올립니다. 그 뒤로는 `eas submit`을 쓸 수 있습니다(서비스 계정 키 필요, EAS가 안내). 비공개 테스트 트랙 → (조건 충족 후) 프로덕션 순서입니다.

스토어 정보와 개인정보 질문 답변 초안은 [store-listing.md](store-listing.md)에 있습니다.

## 5. 버전 올리기

- 사용자에게 보이는 버전은 `app.json`의 `expo.version`(예: `1.0.0` → `1.0.1`)입니다. 출시마다 직접 올립니다.
- 빌드 번호(iOS buildNumber, Android versionCode)는 EAS가 관리합니다(`appVersionSource: remote`, `autoIncrement`).
- 지금은 코드 수정마다 새로 빌드하고 심사받아야 합니다. 심사 없이 JS 변경을 내려보내는 **EAS Update**는 아직 넣지 않았습니다(`expo-updates` 설치와 설정이 필요).

## 6. 출시 전 확인

- [ ] 운영 백엔드가 `https://` 주소로 열려 있고 `pnpm db:migrate` 적용 완료
- [ ] 운영 DB에 약관 문서 등록 (`back/docs/policies/README.md`). **문서가 없으면 동의 없이 가입됨**
- [ ] `preview` 빌드를 실제 폰에 깔아 가입·로그인·프로젝트·기록·사진·친구·신고·탈퇴를 한 번씩 확인
- [ ] 심사용 테스트 계정(아이디·비밀번호)을 만들어 Apple 심사 메모와 Google 앱 액세스에 적기
- [ ] 앱 아이콘 확정 (지금 `assets/`의 아이콘은 임시 디자인)
