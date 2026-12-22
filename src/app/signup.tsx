import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { server } from '../api';
import type { dto } from '../api';
import { AuthField, AuthLayout, RecoveryCodeView } from '../components/AuthForm';
import { Button } from '../components/ui';
import { POLICY_CHANGED_MESSAGE, useStore } from '../store/AppStore';
import { colors } from '../theme';
import { sortPolicies } from '../utils/format';
import { ID_RE, ID_RULE, PASSWORD_MIN, normalizeId, passwordError } from '../utils/validate';
import { Text } from '../components/Text';

export default function SignupScreen() {
  const { actions } = useStore();
  const [username, setUsername] = useState('');
  const [handle, setHandle] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);
  /** 가입에 성공하면 서버가 한 번만 내려주는 비밀번호 복구 코드 */
  const [recoveryCode, setRecoveryCode] = useState('');
  /** 서버에 등록된 현재 정책 문서. null이면 아직 못 받음 */
  const [docs, setDocs] = useState<dto.PolicyDocument[] | null>(null);
  const [docsError, setDocsError] = useState(false);
  /** 체크한 항목: 'age' 또는 정책 문서 id (문서가 없을 때는 'terms'·'privacy') */
  const [agreed, setAgreed] = useState<string[]>([]);

  const loadDocs = useCallback(async () => {
    setDocsError(false);
    try {
      const list = sortPolicies(await server.policyDocuments());
      setDocs(list);
      return list;
    } catch {
      setDocsError(true);
      return null;
    }
  }, []);
  useEffect(() => {
    let active = true;
    server
      .policyDocuments()
      .then((list) => active && setDocs(sortPolicies(list)))
      .catch(() => active && setDocsError(true));
    return () => {
      active = false;
    };
  }, []);

  // 서버에 문서가 아직 없으면(개발 서버 등) 앱에 든 초안을 보여 주고 체크는 똑같이 받는다
  const items: { key: string; label: string; doc?: string }[] = [
    { key: 'age', label: '만 14세 이상이에요' },
    ...(docs && docs.length
      ? docs.map((d) => ({ key: d.id, label: `${d.title} 동의`, doc: d.code }))
      : [
          { key: 'terms', label: '이용약관 동의', doc: 'terms' },
          { key: 'privacy', label: '개인정보처리방침 동의', doc: 'privacy' },
        ]),
  ];
  const allAgreed = items.every((it) => agreed.includes(it.key));
  const toggle = (key: string) => setAgreed((a) => (a.includes(key) ? a.filter((k) => k !== key) : [...a, key]));

  const id = normalizeId(username);
  const h = normalizeId(handle);
  const errors = {
    username: !id ? '로그인 아이디를 입력해 주세요.' : !ID_RE.test(id) ? ID_RULE : '',
    handle: !h ? '계정 ID를 입력해 주세요.' : !ID_RE.test(h) ? ID_RULE : '',
    name: !name.trim() ? '닉네임을 입력해 주세요.' : name.trim().length > 10 ? '닉네임은 10자 이하로 입력해 주세요.' : '',
    password: passwordError(password),
    confirm: confirm !== password ? '비밀번호가 일치하지 않아요.' : '',
  };
  const valid = !Object.values(errors).some(Boolean);
  const show = (key: keyof typeof errors) => (submitted ? errors[key] : '');

  const submit = async () => {
    setSubmitted(true);
    if (!valid || !allAgreed || loading) return;
    setLoading(true);
    // 문서를 아직 못 받았으면 한 번 더 받아 본다 (받지 못하면 가입할 수 없다)
    const current = docs ?? (await loadDocs());
    if (!current) {
      setLoading(false);
      setServerError('약관을 불러오지 못했어요. 네트워크를 확인하고 다시 시도해 주세요.');
      return;
    }
    const result = await actions.signup(id, h, password, name.trim(), current.map((d) => d.id));
    setLoading(false);
    if ('error' in result) {
      setServerError(result.error);
      // 약관이 바뀌었으면 새 문서를 받고 다시 체크하게 한다
      if (result.error === POLICY_CHANGED_MESSAGE) {
        setAgreed((a) => a.filter((k) => k === 'age'));
        void loadDocs();
      }
    } else setRecoveryCode(result.recoveryCode);
  };

  if (recoveryCode) {
    return (
      <AuthLayout subtitle="가입이 완료됐어요">
        <RecoveryCodeView code={recoveryCode} />
        <Button title="적어 두었어요" onPress={actions.completeSignup} style={{ marginTop: 20 }} />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout subtitle="새 계정 만들기">
      <AuthField
        label="로그인 아이디"
        value={username}
        onChangeText={(v) => {
          setUsername(v);
          setServerError('');
        }}
        placeholder="예: seeun2026"
        hint="로그인할 때만 쓰고 다른 사람에게 보이지 않아요. 가입 후에는 바꿀 수 없어요."
        error={show('username')}
      />
      <AuthField
        label="계정 ID"
        value={handle}
        onChangeText={(v) => {
          setHandle(v);
          setServerError('');
        }}
        placeholder="예: knit_lover"
        hint="친구가 나를 찾을 때 쓰는 @아이디예요. 나중에 마이페이지에서 바꿀 수 있어요."
        error={show('handle')}
      />
      <AuthField label="닉네임" value={name} onChangeText={setName} placeholder="예: 세은" error={show('name')} />
      <AuthField label="비밀번호" value={password} onChangeText={setPassword} placeholder={`${PASSWORD_MIN}자 이상`} secure error={show('password')} />
      <AuthField
        label="비밀번호 확인"
        value={confirm}
        onChangeText={setConfirm}
        placeholder="비밀번호를 한 번 더 입력"
        secure
        error={show('confirm') || serverError}
        returnKeyType="go"
        onSubmitEditing={submit}
      />
      <View style={styles.agree}>
        <Pressable
          onPress={() => setAgreed(allAgreed ? [] : items.map((it) => it.key))}
          style={styles.agreeAll}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: allAgreed }}
        >
          <Check on={allAgreed} />
          <Text style={styles.agreeAllText}>모두 동의해요</Text>
        </Pressable>
        {items.map((it) => {
          const on = agreed.includes(it.key);
          return (
            <View key={it.key} style={styles.agreeRow}>
              <Pressable
                onPress={() => toggle(it.key)}
                style={styles.agreeHit}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                accessibilityLabel={`${it.label} (필수)`}
              >
                <Check on={on} small />
                <Text style={styles.agreeText}>
                  {it.label} <Text style={styles.required}>(필수)</Text>
                </Text>
              </Pressable>
              {it.doc && (
                <Text style={styles.view} onPress={() => router.push(`/policy?doc=${it.doc}`)} accessibilityRole="link">
                  보기
                </Text>
              )}
            </View>
          );
        })}
        {docsError && (
          <Text style={styles.agreeError} onPress={() => void loadDocs()}>
            약관을 불러오지 못했어요. 눌러서 다시 시도
          </Text>
        )}
        {submitted && !allAgreed && <Text style={styles.agreeError}>필수 항목에 모두 동의해 주세요.</Text>}
      </View>
      <Button title={loading ? '가입 중…' : '가입하기'} onPress={submit} disabled={loading} style={{ marginTop: 8 }} />

      <View style={styles.row}>
        <Text style={styles.muted}>이미 계정이 있나요?</Text>
        <Text style={styles.link} onPress={() => (router.canGoBack() ? router.back() : router.replace('/login'))}>
          로그인
        </Text>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 20 },
  muted: { fontSize: 14, color: colors.textSub },
  link: { fontSize: 14, fontWeight: '700', color: colors.primary },
  agree: { backgroundColor: colors.surface, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 6, marginTop: 4, marginBottom: 12 },
  agreeAll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderColor: colors.border,
    marginBottom: 4,
  },
  agreeAllText: { fontSize: 15, fontWeight: '700', color: colors.text },
  agreeRow: { flexDirection: 'row', alignItems: 'center' },
  agreeHit: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  agreeText: { fontSize: 14, color: colors.text },
  required: { color: colors.textSub },
  view: { fontSize: 13, color: colors.textSub, textDecorationLine: 'underline', padding: 8 },
  agreeError: { fontSize: 12, color: colors.danger, paddingVertical: 6 },
});

function Check({ on, small }: { on: boolean; small?: boolean }) {
  const size = small ? 20 : 24;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: 6,
        borderWidth: on ? 0 : 1.5,
        borderColor: colors.borderStrong,
        backgroundColor: on ? colors.primary : colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {on && <Ionicons name="checkmark" size={small ? 14 : 16} color="#fff" />}
    </View>
  );
}
