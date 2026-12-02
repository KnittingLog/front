import { router } from 'expo-router';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { useStore } from '../store/AppStore';
import { colors, fonts, shadow } from '../theme';
import { Membership } from '../types';
import { period, sortMemberships } from '../utils/format';
import { EmptyState } from './ui';

const tints = ['#F4E1D6', '#E3EDE4', '#E6E4F2', '#F6ECD5', '#DFEBF1'];
const tintOf = (seed: string) => tints[[...seed].reduce((a, c) => a + c.charCodeAt(0), 0) % tints.length];

/** 앨범 탭: 내가 참여한 프로젝트를 대표 사진 그리드로 모아 본다. 누르면 그 프로젝트의 기록 앨범이 열린다 */
export function AlbumGrid() {
  const { state } = useStore();
  const mine = sortMemberships(
    state.memberships.filter((m) => m.userId === state.meId),
    state.logs,
  );

  if (mine.length === 0) {
    return state.loading ? (
      <EmptyState emoji="🧶" title="불러오는 중…" />
    ) : (
      <EmptyState emoji="📷" title="아직 앨범이 없어요" desc="프로젝트를 만들고 기록을 남기면 여기에 모여요." />
    );
  }

  return (
    <View style={styles.grid}>
      {mine.map((m) => (
        <AlbumTile key={m.projectId} membership={m} />
      ))}
    </View>
  );
}

function AlbumTile({ membership }: { membership: Membership }) {
  const { state } = useStore();
  const project = state.projects.find((p) => p.id === membership.projectId);
  if (!project) return null;
  const count = state.logs.filter((l) => l.projectId === project.id && !state.hiddenIds.includes(l.authorId)).length;

  return (
    <Pressable
      onPress={() => router.push(`/album/${project.id}`)}
      style={({ pressed }) => [styles.tile, pressed && { opacity: 0.85 }]}
      accessibilityLabel={`${project.title} 앨범`}
    >
      <View style={[styles.cover, { backgroundColor: tintOf(project.id) }]}>
        {project.coverUri ? (
          <Image source={{ uri: project.coverUri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
        ) : (
          <Text style={styles.yarn}>🧶</Text>
        )}
        {count > 0 && (
          <View style={styles.count}>
            <Text style={styles.countText}>{count}</Text>
          </View>
        )}
      </View>
      <Text style={styles.title} numberOfLines={1}>
        {project.title}
      </Text>
      <Text style={styles.period} numberOfLines={1}>
        {period(membership)}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 18, marginTop: 20 },
  tile: { width: '48%' },
  cover: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 16,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow,
  },
  yarn: { fontSize: 48 },
  count: {
    position: 'absolute',
    right: 8,
    bottom: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: 'rgba(43, 37, 34, 0.6)',
  },
  countText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  title: { marginTop: 8, fontSize: 15, fontWeight: '700', color: colors.text, fontFamily: fonts.serif },
  period: { marginTop: 2, fontSize: 12, color: colors.textSub, fontFamily: fonts.mono },
});
