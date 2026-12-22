import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar, Button, Chip, EmptyState, IconButton, Segmented, monoText } from '../components/ui';
import { server } from '../api';
import { useStore } from '../store/AppStore';
import { colors, fonts, shadow } from '../theme';
import { ProfileVisibility, User } from '../types';
import { showAlert } from '../utils/alert';
import { hoursMinutes } from '../utils/format';
import { ID_RE, ID_RULE, normalizeId } from '../utils/validate';
import { Text, TextInput } from '../components/Text';

type Tab = 'friends' | 'requests';

export default function MyPageScreen() {
  const insets = useSafeAreaInsets();
  const { state, actions } = useStore();
  const me = state.users[state.meId];
  const [tab, setTab] = useState<Tab>('friends');
  const [query, setQuery] = useState('');
  const [editingBio, setEditingBio] = useState(false);
  const [bioDraft, setBioDraft] = useState(me.bio);
  const [showBlocked, setShowBlocked] = useState(false);
  const [editingHandle, setEditingHandle] = useState(false);
  const [handleDraft, setHandleDraft] = useState(me.handle);
  const [handleError, setHandleError] = useState('');
  /** 신고 운영자에게만 신고 관리 메뉴를 보여 준다 (서버 KNITTINGLOG_OPERATOR_USER_IDS) */
  const [operator, setOperator] = useState(false);
  useEffect(() => {
    let active = true;
    server
      .reportPermission()
      .then((r) => active && setOperator(r.report_operator))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // 마이페이지에서 뒤로 가면 거쳐 온 화면이 아니라 항상 메인으로 간다
  const goHome = useCallback(() => router.dismissTo('/'), []);
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        goHome();
        return true;
      });
      return () => sub.remove();
    }, [goHome]),
  );

  const saveHandle = async () => {
    const h = normalizeId(handleDraft);
    if (!ID_RE.test(h)) return setHandleError(ID_RULE);
    if (h === me.handle) return setEditingHandle(false);
    const err = await actions.updateHandle(h);
    if (err) return setHandleError(err);
    setEditingHandle(false);
    setHandleError('');
  };

  const stats = useMemo(
    () => ({
      projects: state.memberships.filter((m) => m.userId === state.meId).length,
      logs: state.logs.filter((l) => l.authorId === state.meId).length,
      totalSec: state.logs.filter((l) => l.authorId === state.meId).reduce((sum, l) => sum + l.durationSec, 0),
    }),
    [state.memberships, state.logs, state.meId],
  );

  const q = query.trim().toLowerCase().replace(/^@/, '');
  const [found, setFound] = useState<{ q: string; users: User[] }>({ q: '', users: [] });
  // 입력이 잠시 멈추면 서버에서 계정 ID·닉네임으로 찾는다
  useEffect(() => {
    if (!q) return;
    let active = true;
    const timer = setTimeout(() => {
      actions
        .searchUsers(q)
        .then((users) => active && setFound({ q, users }))
        .catch(() => active && setFound({ q, users: [] }));
    }, 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [q, actions]);
  const searching = !!q && found.q !== q;
  const searchResults = found.q === q ? found.users.filter((u) => !state.hiddenIds.includes(u.id)) : [];

  const saveBio = () => {
    actions.updateBio(bioDraft.trim());
    setEditingBio(false);
  };

  const confirmRemove = (u: User) =>
    showAlert('친구 해제', `${u.name}님을 친구 목록에서 삭제할까요?`, [
      { text: '취소', style: 'cancel' },
      { text: '해제', style: 'destructive', onPress: () => actions.removeFriend(u.id) },
    ]);

  /** 검색 결과에서 관계에 따라 알맞은 버튼 */
  const relationAction = (u: User) => {
    if (state.friendIds.includes(u.id)) return <Button small variant="outline" title="친구 해제" onPress={() => confirmRemove(u)} />;
    if (state.incomingRequestIds.includes(u.id))
      return <Button small title="수락" onPress={() => actions.acceptFriend(u.id)} />;
    if (state.outgoingRequestIds.includes(u.id))
      return <Button small variant="soft" title="요청 취소" onPress={() => actions.cancelFriendRequest(u.id)} />;
    return <Button small icon="person-add-outline" title="친구 요청" onPress={() => actions.sendFriendRequest(u.id)} />;
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <IconButton name="chevron-back" size={26} onPress={goHome} accessibilityLabel="메인으로" />
        <Text style={styles.headerTitle}>마이페이지</Text>
        <View style={{ width: 34 }} />
      </View>

      <ScrollView contentContainerStyle={[styles.container, { paddingBottom: insets.bottom + 40 }]} keyboardShouldPersistTaps="handled">
        {/* 프로필 */}
        <View style={styles.card}>
          <View style={styles.profileRow}>
            <Avatar user={me} size={68} />
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={styles.name}>{me.name}</Text>
                <View style={styles.meTag}>
                  <Text style={styles.meTagText}>나</Text>
                </View>
              </View>
              {editingHandle ? (
                <View style={{ marginTop: 6 }}>
                  <View style={styles.handleEdit}>
                    <Text style={monoText}>@</Text>
                    <TextInput
                      value={handleDraft}
                      onChangeText={(v) => {
                        setHandleDraft(v);
                        setHandleError('');
                      }}
                      autoFocus
                      autoCapitalize="none"
                      autoCorrect={false}
                      style={styles.handleInput}
                      onSubmitEditing={saveHandle}
                      returnKeyType="done"
                    />
                  </View>
                  {!!handleError && <Text style={styles.error}>{handleError}</Text>}
                  <View style={{ flexDirection: 'row', gap: 6, marginTop: 6 }}>
                    <Button
                      small
                      variant="ghost"
                      title="취소"
                      onPress={() => {
                        setEditingHandle(false);
                        setHandleDraft(me.handle);
                        setHandleError('');
                      }}
                    />
                    <Button small variant="soft" title="저장" onPress={saveHandle} />
                  </View>
                </View>
              ) : (
                <Pressable onPress={() => setEditingHandle(true)} style={styles.handleRow} hitSlop={6}>
                  <Text style={monoText}>@{me.handle}</Text>
                  <Ionicons name="pencil" size={12} color={colors.textMuted} />
                </Pressable>
              )}
            </View>
          </View>
          <Text style={styles.hintText}>계정 ID는 친구가 나를 찾을 때 쓰여요. 로그인 아이디는 바뀌지 않아요.</Text>

          <View style={styles.stats}>
            <Stat label="프로젝트" value={stats.projects} />
            <Stat label="기록" value={stats.logs} />
            <Stat label="친구" value={state.friendIds.length} />
            <Stat label="총 뜨개 시간" value={hoursMinutes(stats.totalSec)} />
          </View>

          <View style={styles.divider} />
          <View style={styles.bioHead}>
            <Text style={styles.bioLabel}>한 줄 소개</Text>
            {editingBio ? (
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <Button
                  small
                  variant="ghost"
                  title="취소"
                  onPress={() => {
                    setBioDraft(me.bio);
                    setEditingBio(false);
                  }}
                />
                <Button small variant="soft" title="저장" onPress={saveBio} />
              </View>
            ) : (
              <Button small variant="soft" title="수정" onPress={() => setEditingBio(true)} />
            )}
          </View>
          {editingBio ? (
            <TextInput
              value={bioDraft}
              onChangeText={setBioDraft}
              maxLength={40}
              autoFocus
              style={styles.bioInput}
              placeholder="나를 한 줄로 소개해 보세요"
              placeholderTextColor={colors.textMuted}
              onSubmitEditing={saveBio}
              returnKeyType="done"
            />
          ) : (
            <Text style={styles.bio}>{me.bio || '아직 소개가 없어요.'}</Text>
          )}

          <View style={styles.divider} />
          <Text style={styles.rowTitle}>프로필 공개 범위</Text>
          <Text style={[styles.rowDesc, { marginBottom: 10 }]}>{visibilityDesc[me.visibility]}</Text>
          <Segmented<ProfileVisibility>
            value={me.visibility}
            onChange={actions.setVisibility}
            options={[
              { value: 'public', label: '전체 공개' },
              { value: 'friends', label: '친구 공개' },
              { value: 'private', label: '비공개' },
            ]}
          />
        </View>

        {/* 메뉴 */}
        <View style={[styles.card, { paddingVertical: 4 }]}>
          <MenuRow icon="albums-outline" label="내 기록 모아보기" onPress={() => router.push('/logs')} />
          <MenuRow icon="person-circle-outline" label="내 프로필 미리보기" onPress={() => router.push(`/user/${state.meId}`)} />
          <MenuRow
            icon="ban-outline"
            label={`차단한 사용자 ${state.blockedIds.length}`}
            onPress={() => setShowBlocked((v) => !v)}
            expanded={showBlocked}
          />
          {showBlocked && (
            <View style={{ paddingBottom: 10 }}>
              {state.blockedIds.length === 0 && <Text style={[styles.muted, { paddingVertical: 8 }]}>차단한 사용자가 없어요.</Text>}
              {state.blockedIds.map((id) => (
                <View key={id} style={styles.blockedRow}>
                  <Avatar user={state.users[id]} size={30} gray />
                  <Text style={[styles.rowTitle, { flex: 1 }]}>{state.users[id]?.name}</Text>
                  <Button small variant="outline" title="차단 해제" onPress={() => actions.unblock(id)} />
                </View>
              ))}
            </View>
          )}
          {operator && (
            <MenuRow icon="shield-checkmark-outline" label="신고 관리" onPress={() => router.push('/admin/reports')} />
          )}
          <MenuRow icon="key-outline" label="복구 코드 다시 받기" onPress={() => router.push('/recovery-code')} />
          <MenuRow icon="document-text-outline" label="약관 및 정책" onPress={() => router.push('/policy')} last />
        </View>

        {/* 검색 */}
        <View style={styles.search}>
          <Ionicons name="search" size={18} color={colors.textSub} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="계정 ID 또는 닉네임 검색..."
            placeholderTextColor={colors.textMuted}
            style={styles.searchInput}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
          />
          {!!query && <IconButton name="close-circle" size={18} color={colors.textMuted} onPress={() => setQuery('')} />}
        </View>

        {q ? (
          <View style={{ gap: 10 }}>
            <Text style={styles.resultLabel}>{searching ? '찾는 중…' : `검색 결과 ${searchResults.length}`}</Text>
            {!searching && searchResults.length === 0 && <EmptyState title="찾는 뜨개인이 없어요" />}
            {searchResults.map((u) => (
              <PersonRow key={u.id} user={u} right={relationAction(u)} />
            ))}
          </View>
        ) : (
          <>
            <View style={styles.chips}>
              <Chip label={`친구 ${state.friendIds.length}`} active={tab === 'friends'} onPress={() => setTab('friends')} />
              <Chip
                label="요청"
                active={tab === 'requests'}
                onPress={() => setTab('requests')}
                badge={state.incomingRequestIds.length}
              />
            </View>

            {tab === 'friends' ? (
              <View style={{ gap: 10 }}>
                {state.friendIds.length === 0 && (
                  <EmptyState title="아직 친구가 없어요" desc="닉네임이나 핸들로 검색해 친구 요청을 보내 보세요." />
                )}
                {state.friendIds.map((id) => (
                  <PersonRow
                    key={id}
                    user={state.users[id]}
                    right={<Button small variant="outline" title="친구 해제" onPress={() => confirmRemove(state.users[id])} />}
                  />
                ))}
              </View>
            ) : (
              <View style={{ gap: 10 }}>
                <Text style={styles.resultLabel}>받은 요청</Text>
                {state.incomingRequestIds.length === 0 && <Text style={styles.muted}>새로 들어온 친구 요청이 없어요.</Text>}
                {state.incomingRequestIds.map((id) => (
                  <PersonRow
                    key={id}
                    user={state.users[id]}
                    right={
                      <View style={{ flexDirection: 'row', gap: 6 }}>
                        <Button small variant="outline" title="거절" onPress={() => actions.rejectFriend(id)} />
                        <Button small title="수락" onPress={() => actions.acceptFriend(id)} />
                      </View>
                    }
                  />
                ))}
                {state.outgoingRequestIds.length > 0 && (
                  <>
                    <Text style={[styles.resultLabel, { marginTop: 12 }]}>보낸 요청</Text>
                    {state.outgoingRequestIds.map((id) => (
                      <PersonRow
                        key={id}
                        user={state.users[id]}
                        right={<Button small variant="soft" title="요청 취소" onPress={() => actions.cancelFriendRequest(id)} />}
                      />
                    ))}
                  </>
                )}
              </View>
            )}
          </>
        )}

        <Button
          title="로그아웃"
          variant="outline"
          icon="log-out-outline"
          style={{ marginTop: 36 }}
          onPress={() =>
            showAlert('로그아웃', '로그아웃할까요?', [
              { text: '취소', style: 'cancel' },
              { text: '로그아웃', style: 'destructive', onPress: actions.logout },
            ])
          }
        />
        <Text style={styles.withdraw} onPress={() => router.push('/withdraw')} accessibilityRole="link">
          회원 탈퇴
        </Text>
      </ScrollView>
    </View>
  );
}

const visibilityDesc: Record<ProfileVisibility, string> = {
  public: '누구나 내 프로필에서 모든 기록을 볼 수 있어요.',
  friends: '친구만 내 프로필에서 기록을 볼 수 있어요.',
  private: '다른 사람은 내 프로필에서 기록을 볼 수 없어요.',
};

function MenuRow({
  icon,
  label,
  onPress,
  expanded,
  last,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  expanded?: boolean;
  last?: boolean;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.menuRow, last && { borderBottomWidth: 0 }, pressed && { opacity: 0.6 }]}>
      <Ionicons name={icon} size={20} color={colors.text} />
      <Text style={[styles.rowTitle, { flex: 1 }]}>{label}</Text>
      <Ionicons
        name={expanded === undefined ? 'chevron-forward' : expanded ? 'chevron-up' : 'chevron-down'}
        size={16}
        color={colors.textMuted}
      />
    </Pressable>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text style={styles.statNum}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function PersonRow({ user, right }: { user?: User; right: React.ReactNode }) {
  if (!user) return null;
  return (
    <View style={styles.person}>
      <Pressable onPress={() => router.push(`/user/${user.id}`)} style={styles.personLink}>
      <Avatar user={user} size={52} />
      <View style={{ flex: 1 }}>
        <Text style={styles.personName}>{user.name}</Text>
        <Text style={[monoText, { fontSize: 12, marginTop: 2 }]}>@{user.handle}</Text>
        {!!user.bio && (
          <Text style={styles.personBio} numberOfLines={1}>
            {user.bio}
          </Text>
        )}
      </View>
      </Pressable>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingBottom: 6 },
  headerTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  container: { paddingHorizontal: 20, paddingTop: 10 },
  handleRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  handleEdit: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.primaryMuted,
    borderRadius: 10,
    paddingHorizontal: 10,
  },
  handleInput: { flex: 1, paddingVertical: 8, fontFamily: fonts.mono, fontSize: 14, color: colors.text },
  error: { fontSize: 12, color: colors.danger, marginTop: 4 },
  hintText: { fontSize: 11, color: colors.textMuted, marginTop: 10 },
  rowTitle: { fontSize: 15, fontWeight: '600', color: colors.text },
  rowDesc: { fontSize: 12, lineHeight: 17, color: colors.textSub, marginTop: 3 },
  withdraw: { fontSize: 13, color: colors.textMuted, textAlign: 'center', marginTop: 20, textDecorationLine: 'underline' },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 15,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  blockedRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
  personLink: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    marginBottom: 20,
    ...shadow,
  },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  name: { fontSize: 20, fontWeight: '700', color: colors.text, fontFamily: fonts.serif },
  meTag: { backgroundColor: colors.primarySoft, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  meTagText: { fontSize: 12, color: colors.primary, fontWeight: '600' },
  stats: { flexDirection: 'row', marginTop: 18 },
  statNum: { fontFamily: fonts.mono, fontSize: 18, fontWeight: '700', color: colors.text },
  statLabel: { fontSize: 12, color: colors.textSub, marginTop: 2 },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: 16 },
  bioHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  bioLabel: { fontSize: 13, fontWeight: '700', color: colors.textSub },
  bio: { fontSize: 15, color: colors.text, lineHeight: 22 },
  bioInput: {
    fontSize: 15,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.primaryMuted,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    paddingHorizontal: 14,
    marginBottom: 16,
  },
  searchInput: { flex: 1, paddingVertical: 13, fontSize: 15, color: colors.text },
  chips: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  resultLabel: { fontSize: 13, fontWeight: '700', color: colors.textSub },
  muted: { fontSize: 13, color: colors.textMuted },
  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  personName: { fontSize: 16, fontWeight: '700', color: colors.text },
  personBio: { fontSize: 13, color: colors.textSub, marginTop: 2 },
});
