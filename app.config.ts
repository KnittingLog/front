import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * app.json을 그대로 쓰고, 스토어용 빌드에서만 서버 주소를 검사한다.
 * 출시용(production)·테스트용(preview) 빌드가 개발 PC 주소(localhost)를 품고 나가는 일을 막는다.
 * 서버 주소는 eas.json의 build.<프로필>.env.EXPO_PUBLIC_API_URL에 추가한다. (docs/release.md)
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const profile = process.env.EAS_BUILD_PROFILE;
  if (profile === 'production' || profile === 'preview') {
    const url = process.env.EXPO_PUBLIC_API_URL ?? '';
    if (!/^https:\/\/[^/\s]+/.test(url) || /localhost|127\.0\.0\.1|example/.test(url)) {
      throw new Error(
        `[${profile}] 빌드에는 실제 서버 주소가 필요합니다. eas.json의 build.${profile}.env.EXPO_PUBLIC_API_URL에 ` +
          `https://로 시작하는 백엔드 주소를 적어 주세요. 지금 값: "${url}"`,
      );
    }
  }
  return config as ExpoConfig;
};
