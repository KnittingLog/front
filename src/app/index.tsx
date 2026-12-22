import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { KnitCalendar } from '../components/KnitCalendar';
import { InviteCard, ProjectCard } from '../components/ProjectCard';
import { Text } from '../components/Text';
import { Button, EmptyState, Segmented } from '../components/ui';
import { useStore } from '../store/AppStore';
import { colors, fonts, statusStyles } from '../theme';
import { MemberStatus } from '../types';
import { weekStart } from '../utils/date';
import { hoursMinutes, sortMemberships } from '../utils/format';

type Tab = 'projects' | 'calendar';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { state, actions } = useStore();
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState<Tab>('projects');

  // 다른 화면에서 돌아오면 서버의 최신 상태(초대·친구 요청·기록)를 다시 받는다
  useFocusEffect(useCallback(() => actions.refreshIfStale(), [actions]));
  const onRefresh = async () => {
    setRefreshing(true);
    await actions.refresh();
    setRefreshing(false);
  };

  const mine = useMemo(
    () => sortMemberships(state.memberships.filter((m) => m.userId === state.meId), state.logs),
    [state.memberships, state.logs, state.meId],
  );
  const sections = (['active', 'paused', 'done'] as MemberStatus[])
    .map((status) => ({ status, items: mine.filter((m) => m.status === status) }))
    .filter((s) => s.items.length > 0);

  const myLogs = useMemo(() => state.logs.filter((l) => l.authorId === state.meId), [state.logs, state.meId]);
  const since = weekStart().toISOString();
  const weekSec = myLogs.filter((l) => l.startedAt >= since).reduce((s, l) => s + l.durationSec, 0);
  const titleOf = (projectId: string) => state.projects.find((p) => p.id === projectId)?.title;
  const alerts = state.incomingRequestIds.length;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top }}>
      {/* 두 번째 자식(탭)은 스크롤해도 상단에 고정된다 */}
      <ScrollView
        stickyHeaderIndices={[1]}
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        <View style={[styles.header, styles.container]}>
          <Text style={styles.title}>뜨개로그</Text>
          <Pressable
            onPress={() => router.push('/mypage')}
            hitSlop={6}
            style={styles.round}
            accessibilityLabel={alerts ? `마이페이지, 받은 친구 요청 ${alerts}개` : '마이페이지'}
          >
            <Ionicons name="person-outline" size={20} color={colors.text} />
            {alerts > 0 && <View style={styles.alertDot} />}
          </Pressable>
        </View>

        <View style={[styles.container, styles.sticky]}>
          <Segmented<Tab>
            value={tab}
            onChange={setTab}
            options={[
              { value: 'projects', label: '내 프로젝트', badge: state.incomingInvites.length },
              { value: 'calendar', label: '뜨개 달력' },
            ]}
          />
        </View>

        <View style={styles.container}>
          {tab === 'projects' ? (
            <>
              <View style={styles.weekRow}>
                <Text style={styles.week}>
                  이번 주 <Text style={styles.weekNum}>{hoursMinutes(weekSec)}</Text> 떴어요
                </Text>
                <Button small title="새 프로젝트" icon="add" onPress={() => router.push('/project/new')} />
              </View>

              {state.incomingInvites.length > 0 && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>받은 초대</Text>
                  {state.incomingInvites.map((inv) => (
                    <InviteCard key={inv.id} invite={inv} />
                  ))}
                </View>
              )}

              {sections.length === 0 &&
                (state.loading ? (
                  <EmptyState title="불러오는 중…" />
                ) : (
                  <EmptyState title="아직 프로젝트가 없어요" desc="새 프로젝트를 만들어 뜨개 기록을 시작해 보세요." />
                ))}
              {sections.map((s) => (
                <View key={s.status} style={styles.section}>
                  <Text style={styles.sectionTitle}>
                    {statusStyles[s.status].label} {s.items.length}
                  </Text>
                  {s.items.map((m) => (
                    <ProjectCard key={m.projectId} membership={m} />
                  ))}
                </View>
              ))}
            </>
          ) : (
            <View style={{ marginTop: 8 }}>
              <KnitCalendar logs={myLogs} rowTitle={(l) => titleOf(l.projectId)} />
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 16, paddingBottom: 12 },
  title: { fontSize: 24, fontWeight: '700', color: colors.text, letterSpacing: -0.5 },
  round: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertDot: {
    position: 'absolute',
    top: 10,
    right: 11,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.accent,
    borderWidth: 1.5,
    borderColor: colors.surface,
  },
  sticky: { backgroundColor: colors.bg, paddingVertical: 8 },
  weekRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  week: { fontSize: 13, color: colors.textSub },
  weekNum: { fontFamily: fonts.monoBold, color: colors.text },
  section: { gap: 8, marginTop: 20 },
  sectionTitle: { fontSize: 12, fontWeight: '700', color: colors.textSub },
});
