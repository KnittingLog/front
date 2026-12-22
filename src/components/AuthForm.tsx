import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInputProps, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts } from '../theme';
import { Text, TextInput } from './Text';

/** 로그인/회원가입 공통 레이아웃 */
export function AuthLayout({ subtitle, children }: { subtitle: string; children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={[styles.container, { paddingTop: insets.top + 56, paddingBottom: insets.bottom + 32 }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.logo}>
          <Text style={styles.logoText}>뜨</Text>
        </View>
        <Text style={styles.title}>뜨개로그</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function AuthField({
  label,
  error,
  secure,
  hint,
  ...props
}: TextInputProps & { label: string; error?: string; secure?: boolean; hint?: string }) {
  const [hidden, setHidden] = useState(true);
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputWrap, !!error && { borderColor: colors.danger }]}>
        <TextInput
          {...props}
          secureTextEntry={secure && hidden}
          autoCapitalize="none"
          autoCorrect={false}
          placeholderTextColor={colors.textMuted}
          style={styles.input}
        />
        {secure && (
          <Pressable onPress={() => setHidden((h) => !h)} hitSlop={8} accessibilityLabel="비밀번호 보기">
            <Ionicons name={hidden ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.textSub} />
          </Pressable>
        )}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 24 },
  logo: { width: 48, height: 48, borderRadius: 14, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  logoText: { color: '#fff', fontSize: 22, fontWeight: '700' },
  title: { fontSize: 30, fontWeight: '700', color: colors.text, marginTop: 20, letterSpacing: -0.5 },
  subtitle: {
    fontSize: 13,
    color: colors.textSub,
    marginTop: 6,
    marginBottom: 32,
  },
  label: { fontSize: 13, fontWeight: '700', color: colors.textSub, marginBottom: 6 },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: 14,
  },
  input: { flex: 1, paddingVertical: 13, fontSize: 15, color: colors.text },
  error: { fontSize: 12, color: colors.danger, marginTop: 5 },
  hint: { fontSize: 12, color: colors.textMuted, marginTop: 5 },
});

/** 서버가 한 번만 내려주는 비밀번호 복구 코드를 보여 준다 (가입·비밀번호 재설정·재발급 직후) */
export function RecoveryCodeView({ code, note }: { code: string; note?: string }) {
  return (
    <View>
      <Text style={codeStyles.codeTitle}>비밀번호 복구 코드</Text>
      <Text style={codeStyles.code} selectable>
        {code}
      </Text>
      <Text style={codeStyles.codeHelp}>
        비밀번호를 잊었을 때 이 코드로만 계정을 되찾을 수 있어요. 지금 한 번만 보여 드리니 안전한 곳에 적어 두세요.
        {note ? `\n${note}` : ''}
      </Text>
    </View>
  );
}

const codeStyles = StyleSheet.create({
  codeTitle: { fontSize: 13, fontWeight: '700', color: colors.textSub, marginBottom: 8 },
  code: {
    fontFamily: fonts.mono,
    fontSize: 15,
    lineHeight: 22,
    color: colors.text,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 14,
  },
  codeHelp: { fontSize: 13, lineHeight: 19, color: colors.textSub, marginTop: 12 },
});
