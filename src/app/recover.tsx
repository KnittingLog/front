import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AuthField, AuthLayout, RecoveryCodeView } from '../components/AuthForm';
import { Button } from '../components/ui';
import { useStore } from '../store/AppStore';
import { colors } from '../theme';
import { PASSWORD_MIN, normalizeId, passwordError } from '../utils/validate';
import { Text } from '../components/Text';

/** 비밀번호 찾기: 가입 때 받은 복구 코드로 새 비밀번호를 정한다 */
export default function RecoverScreen() {
  const { actions } = useStore();
  const [username, setUsername] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);
  /** 재설정에 성공하면 서버가 새로 내려주는 복구 코드 */
  const [newCode, setNewCode] = useState('');

  const errors = {
    username: !normalizeId(username) ? '로그인 아이디를 입력해 주세요.' : '',
    code: !code.trim() ? '복구 코드를 입력해 주세요.' : '',
    password: passwordError(password),
    confirm: confirm !== password ? '비밀번호가 일치하지 않아요.' : '',
  };
  const valid = !Object.values(errors).some(Boolean);
  const show = (key: keyof typeof errors) => (submitted ? errors[key] : '');
  const clearServerError = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setServerError('');
  };

  const submit = async () => {
    setSubmitted(true);
    if (!valid) return;
    setLoading(true);
    const result = await actions.recover(normalizeId(username), code.trim(), password);
    setLoading(false);
    if ('error' in result) setServerError(result.error);
    else setNewCode(result.recoveryCode);
  };

  if (newCode) {
    return (
      <AuthLayout subtitle="비밀번호를 바꿨어요">
        <RecoveryCodeView code={newCode} note="방금 쓴 복구 코드는 이제 쓸 수 없어요. 다른 기기의 로그인도 모두 풀렸어요." />
        <Button title="적어 두었어요" onPress={actions.completeSignup} style={{ marginTop: 20 }} />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout subtitle="비밀번호 찾기">
      <Text style={styles.intro}>가입할 때 받은 복구 코드로 새 비밀번호를 정할 수 있어요.</Text>
      <AuthField
        label="로그인 아이디"
        value={username}
        onChangeText={clearServerError(setUsername)}
        placeholder="로그인 아이디"
        error={show('username')}
      />
      <AuthField
        label="복구 코드"
        value={code}
        onChangeText={clearServerError(setCode)}
        placeholder="가입할 때 적어 둔 코드"
        error={show('code')}
      />
      <AuthField
        label="새 비밀번호"
        value={password}
        onChangeText={clearServerError(setPassword)}
        placeholder={`${PASSWORD_MIN}자 이상`}
        secure
        error={show('password')}
      />
      <AuthField
        label="새 비밀번호 확인"
        value={confirm}
        onChangeText={clearServerError(setConfirm)}
        placeholder="새 비밀번호를 한 번 더 입력"
        secure
        error={show('confirm') || serverError}
        returnKeyType="go"
        onSubmitEditing={submit}
      />
      <Button title={loading ? '바꾸는 중…' : '비밀번호 바꾸기'} onPress={submit} disabled={loading} style={{ marginTop: 8 }} />

      <Text style={styles.help}>복구 코드를 잃어버렸다면 계정을 되찾을 수 없어요.</Text>
      <View style={styles.row}>
        <Text style={styles.link} onPress={() => (router.canGoBack() ? router.back() : router.replace('/login'))}>
          로그인으로 돌아가기
        </Text>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  intro: { fontSize: 14, lineHeight: 20, color: colors.textSub, textAlign: 'center', marginBottom: 20 },
  help: { fontSize: 12, lineHeight: 18, color: colors.textMuted, textAlign: 'center', marginTop: 14 },
  row: { flexDirection: 'row', justifyContent: 'center', marginTop: 16 },
  link: { fontSize: 14, fontWeight: '700', color: colors.primary },
});
