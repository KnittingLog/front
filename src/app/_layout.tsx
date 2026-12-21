import { NanumPenScript_400Regular, useFonts } from '@expo-google-fonts/nanum-pen-script';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppStoreProvider, useStore } from '../store/AppStore';
import { colors } from '../theme';

function RootStack() {
  const { state } = useStore();
  const loggedIn = !!state.session;

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      <Stack.Protected guard={!loggedIn}>
        <Stack.Screen name="login" />
        <Stack.Screen name="signup" />
        <Stack.Screen name="recover" />
      </Stack.Protected>
      <Stack.Protected guard={loggedIn}>
        <Stack.Screen name="index" />
        <Stack.Screen name="mypage" />
        <Stack.Screen name="project/[id]" />
        <Stack.Screen name="album/[id]" />
        <Stack.Screen name="project/new" options={{ presentation: 'modal' }} />
        <Stack.Screen name="user/[id]" />
        <Stack.Screen name="logs" />
        <Stack.Screen name="recovery-code" />
        <Stack.Screen name="withdraw" />
        <Stack.Screen name="admin/reports/index" />
        <Stack.Screen name="admin/reports/[id]" />
      </Stack.Protected>
      <Stack.Screen name="policy" />
    </Stack>
  );
}

export default function RootLayout() {
  // 앨범 손글씨 글꼴. 불러오는 동안에도 화면은 기본 글꼴로 먼저 보여 준다
  useFonts({ NanumPenScript_400Regular });
  return (
    <SafeAreaProvider>
      <AppStoreProvider>
        <StatusBar style="dark" />
        <RootStack />
      </AppStoreProvider>
    </SafeAreaProvider>
  );
}
