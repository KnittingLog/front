import { IBMPlexMono_500Medium, IBMPlexMono_600SemiBold } from '@expo-google-fonts/ibm-plex-mono';
import {
  IBMPlexSansKR_400Regular,
  IBMPlexSansKR_500Medium,
  IBMPlexSansKR_600SemiBold,
  IBMPlexSansKR_700Bold,
  useFonts,
} from '@expo-google-fonts/ibm-plex-sans-kr';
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
        <Stack.Screen name="calendar/[id]" />
        <Stack.Screen name="record/[id]" />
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
  // 글꼴을 불러오기 전에 그리면 글자 모양이 한 번 바뀌어 보여서 잠깐 기다린다. 실패하면 기본 글꼴로 연다
  const [loaded, error] = useFonts({
    IBMPlexSansKR_400Regular,
    IBMPlexSansKR_500Medium,
    IBMPlexSansKR_600SemiBold,
    IBMPlexSansKR_700Bold,
    IBMPlexMono_500Medium,
    IBMPlexMono_600SemiBold,
  });
  if (!loaded && !error) return null;
  return (
    <SafeAreaProvider>
      <AppStoreProvider>
        <StatusBar style="dark" />
        <RootStack />
      </AppStoreProvider>
    </SafeAreaProvider>
  );
}
