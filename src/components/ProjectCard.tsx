import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { membersOf, useStore } from '../store/AppStore';
import { colors, fonts } from '../theme';
import { Membership, ProjectInvite } from '../types';
import { hoursMinutes, lastLogAt } from '../utils/format';
import { monthDay } from '../utils/date';
import { Text } from './Text';
import { Button, StatusBadge, Thumb } from './ui';

/** 방장 표시 */
export function OwnerTag({ ownerId, size = 12 }: { ownerId: string; size?: number }) {
  const { state } = useStore();
  const isMe = ownerId === state.meId;
  return (
    <View style={styles.owner}>
      <MaterialCommunityIcons name="crown-outline" size={size + 1} color={colors.textSub} />
      <Text style={[styles.ownerText, { fontSize: size }]}>{isMe ? '내가 방장' : state.users[ownerId]?.name}</Text>
    </View>
  );
}

/** 내 프로젝트 한 줄: 실 · 바늘 · 지금 단 · 누적 시간을 한 줄로 */
export function ProjectCard({ membership }: { membership: Membership }) {
  const { state } = useStore();
  const project = state.projects.find((p) => p.id === membership.projectId);
  if (!project) return null;
  const members = membersOf(state, project.id);
  const shared = members.length > 1;
  const myLogs = state.logs.filter((l) => l.projectId === project.id && l.authorId === state.meId);
  const totalSec = myLogs.reduce((s, l) => s + l.durationSec, 0);
  const row = membership.counters.find((c) => c.visible) ?? membership.counters[0];
  const done = membership.status !== 'active';

  const meta = [membership.yarn, membership.needle, row ? `${row.value}단` : ''].filter(Boolean);
  const last = lastLogAt(state.logs, project.id, state.meId);
  const label = membership.status === 'active' ? (shared ? `${members.length}명` : '개인') : undefined;

  return (
    <Pressable
      onPress={() => router.push(`/project/${project.id}`)}
      style={({ pressed }) => [styles.card, done && styles.cardDone, pressed && { opacity: 0.85 }]}
    >
      <Thumb uri={project.coverUri} seed={project.id} size={56} style={done && { opacity: 0.7 }} />
      <View style={styles.body}>
        <View style={styles.titleRow}>
          <Text style={styles.title} numberOfLines={1}>
            {project.title}
          </Text>
          <StatusBadge status={membership.status} label={label} />
        </View>
        <Text style={styles.meta} numberOfLines={1}>
          {done && last ? (
            `${monthDay(last)} 마지막 기록`
          ) : (
            <>
              {meta.length > 0 && `${meta.join(' · ')} · `}
              <Text style={styles.mono}>{hoursMinutes(totalSec)}</Text>
            </>
          )}
        </Text>
      </View>
    </Pressable>
  );
}

/** 받은 프로젝트 초대. 서버는 수락하기 전에는 프로젝트 이름·멤버를 보여 주지 않는다 */
export function InviteCard({ invite }: { invite: ProjectInvite }) {
  const { actions } = useStore();

  const accept = async () => {
    const projectId = await actions.acceptInvite(invite.id);
    if (projectId) router.push(`/project/${projectId}`);
  };

  return (
    <View style={[styles.card, { alignItems: 'center' }]}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.title} numberOfLines={1}>
          함뜨 프로젝트 초대
        </Text>
        <Text style={styles.meta} numberOfLines={2}>
          수락하면 프로젝트와 멤버의 기록을 볼 수 있어요
        </Text>
      </View>
      <Button small variant="soft" title="거절" onPress={() => actions.declineInvite(invite.id)} />
      <Button small variant="accent" title="수락" onPress={accept} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, backgroundColor: colors.surface, borderRadius: 16 },
  cardDone: { backgroundColor: '#ECEEF2' },
  body: { flex: 1, gap: 3 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flex: 1, fontSize: 16, fontWeight: '700', color: colors.text },
  meta: { fontSize: 13, color: colors.textSub },
  mono: { fontFamily: fonts.monoBold, color: colors.textSub },
  owner: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  ownerText: { color: colors.textSub, fontWeight: '500' },
});
