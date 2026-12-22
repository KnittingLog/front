import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuthField, RecoveryCodeView } from '../components/AuthForm';
import { Button, IconButton } from '../components/ui';
import { useStore } from '../store/AppStore';
import { colors } from '../theme';
import { Text } from '../components/Text';

/** 복구 코드 다시 받기: 현재 비밀번호를 확인하고 새 코드를 받는다 (이전 코드는 무효) */
export default function RecoveryCodeScreen() {
  const insets = useSafeAreaInsets();
  const { actions } = useStore();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [code, setCode] = useState('');

  const submit = async () => {
    if (!password) return setError('현재 비밀번호를 입력해 주세요.');
    setLoading(true);
    const result = await actions.reissueRecoveryCode(password);
    setLoading(false);
    if ('error' in result) setError(result.error);
    else {
      setPassword('');
      setCode(result.recoveryCode);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <IconButton name="chevron-back" size={26} onPress={() => router.back()} />
        <Text style={styles.headerTitle}>복구 코드 다시 받기</Text>
        <View style={{ width: 34 }} />
      </View>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: insets.bottom + 40 }}
        keyboardShouldPersistTaps="handled"
      >
        {code ? (
          <>
            <RecoveryCodeView code={code} note="이전에 받은 복구 코드는 이제 쓸 수 없어요." />
            <Button title="적어 두었어요" onPress={() => router.back()} style={{ marginTop: 20 }} />
          </>
        ) : (
          <>
            <Text style={styles.intro}>
              복구 코드를 잃어버렸다면 새로 받을 수 있어요. 새 코드를 받으면 이전 코드는 더 이상 쓸 수 없어요.
            </Text>
            <AuthField
              label="현재 비밀번호"
              value={password}
              onChangeText={(v) => {
                setPassword(v);
                setError('');
              }}
              placeholder="현재 비밀번호"
              secure
              error={error}
              returnKeyType="go"
              onSubmitEditing={submit}
            />
            <Button title={loading ? '확인하는 중…' : '새 복구 코드 받기'} onPress={submit} disabled={loading} style={{ marginTop: 8 }} />
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingBottom: 6 },
  headerTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  intro: { fontSize: 14, lineHeight: 20, color: colors.textSub, marginBottom: 20 },
});
