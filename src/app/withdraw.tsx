import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Chip, IconButton } from '../components/ui';
import { membersOf, useStore } from '../store/AppStore';
import { colors, shadow } from '../theme';
import { showAlert } from '../utils/alert';
import { Text } from '../components/Text';

/** 탈퇴하면 서버에서 일어나는 일 (back: AccountProvider.withdraw, requirements.md "탈퇴와 보존") */
const CONSEQUENCES = [
  '바로 로그아웃되고, 같은 아이디와 비밀번호로 다시 로그인할 수 없어요.',
  '닉네임·소개·프로필 사진이 지워지고, 다른 사람에게 내 프로필이 보이지 않아요.',
  '친구 관계가 끊기고, 주고받던 친구 요청과 프로젝트 초대가 취소돼요.',
  '참여 중인 프로젝트에서 모두 나가요. 혼자 쓰던 내 프로젝트는 종료돼요.',
  '이미 쓴 기록과 댓글은 함께 하던 프로젝트에 남고, 작성자는 "탈퇴한 사용자"로 보여요.',
  '탈퇴한 계정은 되살릴 수 없어요.',
];

/** 회원 탈퇴. 다른 멤버가 있는 내 프로젝트는 다음 방장을 골라야 한다 */
export default function WithdrawScreen() {
  const insets = useSafeAreaInsets();
  const { state, actions } = useStore();
  const [successors, setSuccessors] = useState<Record<string, string>>({});
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  /** 내가 방장이고 다른 멤버가 있는 프로젝트 */
  const handoffs = useMemo(
    () =>
      state.projects
        .filter((p) => p.ownerId === state.meId)
        .map((project) => ({
          project,
          members: membersOf(state, project.id)
            .filter((m) => m.userId !== state.meId)
            .map((m) => state.users[m.userId])
            .filter((u) => !!u),
        }))
        .filter((h) => h.members.length > 0),
    [state],
  );
  const missing = handoffs.filter((h) => !successors[h.project.id]).length;
  const ready = agreed && missing === 0 && !loading;

  const submit = () => {
    if (!ready) return;
    showAlert('정말 탈퇴할까요?', '탈퇴한 계정은 되살릴 수 없어요.', [
      { text: '취소', style: 'cancel' },
      {
        text: '탈퇴하기',
        style: 'destructive',
        onPress: async () => {
          setLoading(true);
          setError('');
          // 고른 뒤에 상황이 바뀌었을 수 있어, 지금 필요한 프로젝트의 후임만 보낸다
          const chosen = Object.fromEntries(handoffs.map((h) => [h.project.id, successors[h.project.id]]));
          const err = await actions.withdraw(chosen);
          setLoading(false);
          if (err) {
            setError(err);
            actions.refresh();
            return;
          }
          // 로그아웃 상태가 되면서 로그인 화면으로 바뀐다
          showAlert('탈퇴했어요', '그동안 뜨개로그를 써 주셔서 고마워요.');
        },
      },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <IconButton name="chevron-back" size={26} onPress={() => router.back()} />
        <Text style={styles.headerTitle}>회원 탈퇴</Text>
        <View style={{ width: 34 }} />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: insets.bottom + 40 }}>
        <Text style={styles.sectionTitle}>탈퇴하면 이렇게 돼요</Text>
        <View style={styles.card}>
          {CONSEQUENCES.map((text) => (
            <View key={text} style={styles.bulletRow}>
              <Text style={styles.bullet}>•</Text>
              <Text style={styles.body}>{text}</Text>
            </View>
          ))}
        </View>

        {handoffs.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>다음 방장 고르기</Text>
            <Text style={styles.help}>내가 방장인 프로젝트에 다른 멤버가 있어요. 프로젝트마다 방장을 넘겨받을 사람을 골라 주세요.</Text>
            {handoffs.map(({ project, members }) => (
              <View key={project.id} style={styles.card}>
                <Text style={styles.projectTitle}>{project.title}</Text>
                <View style={styles.chips}>
                  {members.map((u) => (
                    <Chip
                      key={u.id}
                      label={`${u.name} @${u.handle}`}
                      active={successors[project.id] === u.id}
                      onPress={() => {
                        setSuccessors((s) => ({ ...s, [project.id]: u.id }));
                        setError('');
                      }}
                    />
                  ))}
                </View>
              </View>
            ))}
          </>
        )}

        <Pressable
          onPress={() => setAgreed((v) => !v)}
          style={styles.agreeRow}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: agreed }}
        >
          <Ionicons name={agreed ? 'checkbox' : 'square-outline'} size={22} color={agreed ? colors.primary : colors.textSub} />
          <Text style={[styles.body, { flex: 1 }]}>위 내용을 모두 확인했어요.</Text>
        </Pressable>

        {!!error && <Text style={styles.error}>{error}</Text>}
        {missing > 0 && agreed && <Text style={styles.help}>다음 방장을 고르지 않은 프로젝트가 {missing}개 있어요.</Text>}

        <Button
          title={loading ? '탈퇴하는 중…' : '탈퇴하기'}
          variant="outline"
          onPress={submit}
          disabled={!ready}
          style={{ marginTop: 16, borderColor: colors.danger }}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingBottom: 6 },
  headerTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: colors.text, marginTop: 18, marginBottom: 10 },
  card: { backgroundColor: colors.surface, borderRadius: 16, padding: 16, marginBottom: 12, gap: 8, ...shadow },
  bulletRow: { flexDirection: 'row', gap: 8 },
  bullet: { fontSize: 14, lineHeight: 21, color: colors.textSub },
  body: { flex: 1, fontSize: 14, lineHeight: 21, color: colors.text },
  help: { fontSize: 13, lineHeight: 19, color: colors.textSub, marginBottom: 10 },
  projectTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  agreeRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 20, paddingVertical: 6 },
  error: { fontSize: 13, color: colors.danger, marginTop: 8 },
});
