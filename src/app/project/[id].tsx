import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EditorMode, LogEditor } from '../../components/LogEditor';
import { LogRow } from '../../components/LogRow';
import { OwnerTag } from '../../components/ProjectCard';
import { EditProjectSheet, InviteSheet, StatusSheet, TransferSheet } from '../../components/ProjectSheets';
import { WorkBar } from '../../components/WorkBar';
import { ActionMenu, Button, EmptyState, IconButton, MenuItem, StatusBadge } from '../../components/ui';
import { LogInput, membersOf, useStore } from '../../store/AppStore';
import { colors, fonts } from '../../theme';
import { showAlert } from '../../utils/alert';
import { hoursMinutes, period } from '../../utils/format';
import { Text } from '../../components/Text';

/** 받침이 있으면 '과', 없으면 '와' (지은과, 하늘과, 세아와) */
const withParticle = (name: string) => {
  const c = name.charCodeAt(name.length - 1) - 0xac00;
  return c >= 0 && c < 11172 && c % 28 !== 0 ? '과' : '와';
};

/** 멤버 필터의 '모두' */
const ALL = 'all';

type SheetName = 'menu' | 'edit' | 'invite' | 'transfer' | 'status' | 'member' | null;

export default function ProjectDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { state, actions } = useStore();
  const project = state.projects.find((p) => p.id === id);
  const members = useMemo(() => (project ? membersOf(state, project.id) : []), [state, project]);
  const me = members.find((m) => m.userId === state.meId);
  const others = members.filter((m) => m.userId !== state.meId);
  const shared = members.length > 1;

  // '모두'를 기본으로 멤버 전원의 기록을 시간순으로 본다
  const [viewId, setViewId] = useState<string>(ALL);
  const [editor, setEditor] = useState<EditorMode | null>(null);
  const [sheet, setSheet] = useState<SheetName>(null);
  const [barHeight, setBarHeight] = useState(0);
  const [loaded, setLoaded] = useState(false);

  // 멤버 전원의 기록과 내 카운터·타이머를 서버에서 받아 온다
  useEffect(() => {
    let active = true;
    actions.loadProject(id).finally(() => active && setLoaded(true));
    return () => {
      active = false;
    };
  }, [id, actions]);

  if (!project || !me) {
    return (
      <View style={[styles.flex, { paddingTop: insets.top + 40 }]}>
        {loaded ? (
          <EmptyState title="프로젝트를 찾을 수 없어요" desc="삭제됐거나 참여하지 않은 프로젝트예요." />
        ) : (
          <EmptyState title="불러오는 중…" />
        )}
        <Button title="돌아가기" variant="outline" onPress={() => router.back()} style={{ alignSelf: 'center' }} />
      </View>
    );
  }

  const isOwner = project.ownerId === state.meId;
  const viewAll = viewId === ALL || !shared;
  // 보고 있던 멤버가 나가거나 추방되면 '모두'로 돌아온다
  const viewing = viewAll ? me : (members.find((m) => m.userId === viewId) ?? me);
  const viewingMe = viewing.userId === state.meId;
  const viewUser = state.users[viewing.userId];
  const hidden = !viewAll && !viewingMe && state.hiddenIds.includes(viewing.userId);
  const logs = hidden
    ? []
    : state.logs
        .filter(
          (l) =>
            l.projectId === project.id &&
            (viewAll ? !state.hiddenIds.includes(l.authorId) : l.authorId === viewing.userId),
        )
        .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  const myTotal = state.logs
    .filter((l) => l.projectId === project.id && l.authorId === state.meId)
    .reduce((s, l) => s + l.durationSec, 0);
  const viewTotal = logs.reduce((s, l) => s + l.durationSec, 0);
  const ended = me.status === 'done';
  const showBar = !ended;
  const othersNames = others.map((m) => state.users[m.userId]?.name).filter(Boolean);
  const subtitle = [me.yarn, me.needle, othersNames.length ? `${othersNames.join(', ')}${withParticle(othersNames[othersNames.length - 1]!)} 함께` : '']
    .filter(Boolean)
    .join(' · ');

  // ── 프로젝트 메뉴 ──
  const leave = () => {
    if (isOwner) {
      showAlert('먼저 방장을 양도해 주세요', '멤버가 있는 프로젝트는 방장을 다른 멤버에게 넘긴 뒤 나갈 수 있어요.', [
        { text: '취소', style: 'cancel' },
        { text: '양도하기', onPress: () => setSheet('transfer') },
      ]);
      return;
    }
    showAlert('프로젝트 나가기', '방에서 나오고, 내 기록은 혼자 진행하는 프로젝트로 그대로 남아 이어서 기록할 수 있어요.', [
      { text: '취소', style: 'cancel' },
      {
        text: '나가기',
        style: 'destructive',
        onPress: async () => {
          const newId = await actions.leaveProject(project.id);
          if (newId) router.replace(`/project/${newId}`);
        },
      },
    ]);
  };

  const remove = () => {
    if (others.length > 0) {
      showAlert(
        '삭제할 수 없어요',
        '멤버가 있는 프로젝트는 삭제할 수 없어요. 방장을 다른 멤버에게 양도한 뒤 나가기를 하면 내 기록은 혼자 진행하는 프로젝트로 남아요.',
        [
          { text: '닫기', style: 'cancel' },
          { text: '방장 양도', onPress: () => setSheet('transfer') },
        ],
      );
      return;
    }
    showAlert('프로젝트 삭제', `'${project.title}'와 내 기록이 모두 삭제돼요. 되돌릴 수 없어요.`, [
      { text: '취소', style: 'cancel' },
      {
        text: '삭제',
        style: 'destructive',
        onPress: async () => {
          if (await actions.deleteProject(project.id)) router.back();
        },
      },
    ]);
  };

  const menuItems: MenuItem[] = [
    { label: '수정', icon: 'create-outline', onPress: () => setSheet('edit') },
    // 친구 초대는 방장만
    ...(isOwner ? [{ label: '친구 초대', icon: 'person-add-outline' as const, onPress: () => setSheet('invite') }] : []),
    ...(isOwner && others.length > 0
      ? [{ label: '방장 양도', icon: 'swap-horizontal-outline' as const, onPress: () => setSheet('transfer') }]
      : []),
    ...(shared ? [{ label: '나가기', icon: 'exit-outline' as const, destructive: true, onPress: leave }] : []),
    ...(isOwner ? [{ label: '삭제', icon: 'trash-outline' as const, destructive: true, onPress: remove }] : []),
  ];

  // ── 멤버 관리 (방장) ──
  const memberItems: MenuItem[] = [
    {
      label: '방장 양도',
      icon: 'swap-horizontal-outline',
      onPress: () =>
        showAlert('방장 양도', `${viewUser?.name}님에게 방장을 넘길까요? 양도하면 나는 일반 멤버가 돼요.`, [
          { text: '취소', style: 'cancel' },
          { text: '양도', onPress: () => actions.transferOwner(project.id, viewing.userId) },
        ]),
    },
    {
      label: '내보내기',
      icon: 'remove-circle-outline',
      destructive: true,
      onPress: () =>
        showAlert(
          `${viewUser?.name}님 내보내기`,
          `${viewUser?.name}님이 방에서 나가요. ${viewUser?.name}님의 기록은 혼자 진행하는 프로젝트로 남아요.`,
          [
            { text: '취소', style: 'cancel' },
            { text: '내보내기', style: 'destructive', onPress: () => actions.kickMember(project.id, viewing.userId) },
          ],
        ),
    },
  ];

  const saveLog = async (input: LogInput) => {
    const ok =
      editor?.kind === 'edit'
        ? await actions.updateLog(editor.log.id, input)
        : editor?.kind === 'timer'
          ? // 타이머 기록은 서버가 잰 시간으로 만들어진다
            await actions.finishTimer(project.id, input.text, input.photoUri)
          : await actions.addLog(project.id, input);
    // 실패하면 쓰던 내용을 잃지 않게 창을 열어 둔다
    if (ok) setEditor(null);
  };

  const isFriend = state.friendIds.includes(viewing.userId);
  const requested = state.outgoingRequestIds.includes(viewing.userId);

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* 헤더 */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <IconButton name="chevron-back" onPress={() => router.back()} size={24} accessibilityLabel="뒤로" />
        <Pressable style={{ flex: 1, marginLeft: 4 }} onPress={() => setSheet('edit')} accessibilityLabel="실과 바늘 정보 고치기">
          <Text style={styles.title} numberOfLines={1}>
            {project.title}
          </Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {subtitle || '실·바늘 정보를 입력해 보세요'}
          </Text>
        </Pressable>
        <StatusBadge status={me.status} onPress={() => setSheet('status')} />
        <IconButton
          name="ellipsis-horizontal"
          onPress={() => setSheet('menu')}
          style={{ marginLeft: 8 }}
          accessibilityLabel="프로젝트 메뉴"
        />
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: (showBar ? barHeight : insets.bottom) + 40 }} keyboardShouldPersistTaps="handled">
        {/* 한 줄 요약: 내 누적 시간 · 기간 */}
        <View style={styles.summary}>
          <Text style={styles.summaryText} numberOfLines={1}>
            누적 <Text style={styles.mono}>{hoursMinutes(myTotal)}</Text> · {period(me)}
          </Text>
          <OwnerTag ownerId={project.ownerId} />
        </View>

        {/* 멤버별로 걸러 보기 + 달력 */}
        <View style={styles.tabsRow}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
            {shared &&
              [{ id: ALL, name: '모두' }, ...members.map((m) => ({ id: m.userId, name: m.userId === state.meId ? '나' : (state.users[m.userId]?.name ?? '') }))].map(
                (t) => {
                  const on = viewAll ? t.id === ALL : t.id === viewing.userId;
                  return (
                    <Pressable key={t.id} onPress={() => setViewId(t.id)} style={[styles.tab, on && styles.tabOn]} accessibilityState={{ selected: on }}>
                      <Text style={[styles.tabText, on && styles.tabTextOn]}>{t.name}</Text>
                    </Pressable>
                  );
                },
              )}
            {!shared && <Text style={styles.tabTextOn}>기록 {logs.length}</Text>}
            {isOwner && (
              <Pressable onPress={() => setSheet('invite')} style={styles.tab} accessibilityLabel="친구 초대">
                <Ionicons name="person-add-outline" size={15} color={colors.textSub} />
              </Pressable>
            )}
          </ScrollView>
          <Pressable onPress={() => router.push(`/calendar/${project.id}`)} hitSlop={8} accessibilityLabel="뜨개 달력 보기">
            <Text style={styles.link}>달력 보기</Text>
          </Pressable>
        </View>

        <View style={styles.content}>
          {ended && (
            <View style={styles.notice}>
              <Ionicons name="flag-outline" size={16} color={colors.textSub} />
              <Text style={styles.noticeText}>종료한 프로젝트예요. 상태를 진행중으로 바꾸면 이어서 기록할 수 있어요.</Text>
            </View>
          )}

          {!viewAll && !viewingMe && (
            <>
              <Text style={styles.memberLine}>
                {viewUser?.name} · 기록 {logs.length}개 · <Text style={styles.mono}>{hoursMinutes(viewTotal)}</Text> · {period(viewing)}
              </Text>
              <View style={styles.memberActions}>
                <Button small variant="outline" icon="person-outline" title="프로필" onPress={() => router.push(`/user/${viewing.userId}`)} />
                {!hidden &&
                  (isFriend ? (
                    <Button small variant="soft" icon="checkmark" title="친구" disabled />
                  ) : requested ? (
                    <Button small variant="soft" title="요청됨" onPress={() => actions.cancelFriendRequest(viewing.userId)} />
                  ) : (
                    <Button small icon="person-add-outline" title="친구 추가" onPress={() => actions.sendFriendRequest(viewing.userId)} />
                  ))}
                {isOwner && <Button small variant="ghost" icon="ellipsis-horizontal" title="관리" onPress={() => setSheet('member')} />}
              </View>
              {viewing.status === 'done' && <Text style={styles.endedText}>프로젝트를 마친 멤버예요</Text>}
            </>
          )}

          {!shared && !ended && isOwner && logs.length > 0 && (
            <Pressable onPress={() => setSheet('invite')} style={styles.shareHint}>
              <Ionicons name="people-outline" size={16} color={colors.textSub} />
              <Text style={styles.shareHintText}>친구를 초대하면 서로의 기록을 함께 볼 수 있어요</Text>
              <Ionicons name="chevron-forward" size={14} color={colors.textSub} />
            </Pressable>
          )}

          {hidden ? (
            <EmptyState title="차단한 사용자의 기록은 보이지 않아요" />
          ) : logs.length === 0 ? (
            <EmptyState
              title="아직 기록이 없어요"
              desc={viewAll || viewingMe ? '타이머로 뜨개를 시작하거나 기록을 추가해 보세요.' : `${viewUser?.name}님의 기록을 기다려요.`}
            />
          ) : (
            <View style={{ gap: 8 }}>
              {logs.map((l) => (
                <LogRow key={l.id} log={l} />
              ))}
            </View>
          )}

        </View>
      </ScrollView>

      {/* 하단 고정 작업바: 타이머 + 단수 카운터 (내 기록을 볼 때만) */}
      {showBar && (
        <WorkBar
          projectId={project.id}
          counters={me.counters}
          onHeight={setBarHeight}
          onAddLog={() => setEditor({ kind: 'manual' })}
          onFinish={(startedAt, durationSec) => setEditor({ kind: 'timer', startedAt, durationSec })}
        />
      )}

      {editor && (
        <LogEditor
          key={editor.kind === 'edit' ? editor.log.id : editor.kind}
          mode={editor}
          onClose={() => setEditor(null)}
          onSave={saveLog}
          onSkip={() => {
            actions.discardTimer(project.id);
            setEditor(null);
          }}
        />
      )}
      <ActionMenu visible={sheet === 'menu'} onClose={() => setSheet(null)} items={menuItems} />
      <ActionMenu visible={sheet === 'member'} onClose={() => setSheet(null)} title={`${viewUser?.name}님`} items={memberItems} />
      {sheet === 'edit' && <EditProjectSheet project={project} membership={me} onClose={() => setSheet(null)} />}
      {sheet === 'invite' && <InviteSheet project={project} onClose={() => setSheet(null)} />}
      {sheet === 'transfer' && <TransferSheet project={project} onClose={() => setSheet(null)} />}
      {sheet === 'status' && (
        <StatusSheet current={me.status} onSelect={(s) => actions.setMyStatus(project.id, s)} onClose={() => setSheet(null)} />
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingBottom: 8 },
  title: { fontSize: 20, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: 12, color: colors.textSub, marginTop: 2 },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginHorizontal: 20,
    marginTop: 4,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderRadius: 16,
  },
  summaryText: { flexShrink: 1, fontSize: 13, color: colors.textSub },
  mono: { fontFamily: fonts.monoBold, color: colors.text },
  tabsRow: { flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: 20, marginTop: 14 },
  tabs: { gap: 16, alignItems: 'center', paddingRight: 12 },
  tab: { paddingVertical: 6, borderBottomWidth: 2, borderColor: 'transparent' },
  tabOn: { borderColor: colors.text },
  tabText: { fontSize: 14, color: colors.textSub },
  tabTextOn: { fontSize: 14, fontWeight: '700', color: colors.text },
  link: { fontSize: 13, color: colors.textSub },
  content: { paddingHorizontal: 20, paddingTop: 12 },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.chipBg,
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
  },
  noticeText: { flex: 1, color: colors.textSub, fontSize: 13, lineHeight: 18 },
  memberLine: { fontSize: 13, color: colors.textSub, marginBottom: 10 },
  memberActions: { flexDirection: 'row', gap: 8, marginBottom: 12, flexWrap: 'wrap' },
  endedText: { fontSize: 13, fontWeight: '700', color: colors.textSub, marginBottom: 12 },
  shareHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: colors.surface,
    marginBottom: 12,
  },
  shareHintText: { flex: 1, fontSize: 13, color: colors.textSub },
});
