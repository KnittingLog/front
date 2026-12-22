import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { KnitCalendar } from '../../components/KnitCalendar';
import { Text } from '../../components/Text';
import { Button, EmptyState, IconButton } from '../../components/ui';
import { useStore } from '../../store/AppStore';
import { colors } from '../../theme';

/** 프로젝트 뜨개 달력: 이 프로젝트 멤버 모두의 기록 */
export default function ProjectCalendarScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { state, actions } = useStore();
  const [loaded, setLoaded] = useState(false);
  const project = state.projects.find((p) => p.id === id);

  useEffect(() => {
    let active = true;
    actions.loadProject(id).finally(() => active && setLoaded(true));
    return () => {
      active = false;
    };
  }, [id, actions]);

  if (!project) {
    return (
      <View style={[styles.flex, { paddingTop: insets.top + 40 }]}>
        <EmptyState
          title={loaded ? '프로젝트를 찾을 수 없어요' : '불러오는 중…'}
          desc={loaded ? '삭제됐거나 참여하지 않은 프로젝트예요.' : undefined}
        />
        <Button title="돌아가기" variant="outline" onPress={() => router.back()} style={{ alignSelf: 'center' }} />
      </View>
    );
  }

  const logs = state.logs.filter((l) => l.projectId === id && !state.hiddenIds.includes(l.authorId));

  return (
    <View style={styles.flex}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <IconButton name="chevron-back" size={24} onPress={() => router.back()} accessibilityLabel="뒤로" />
        <View style={{ flex: 1, marginLeft: 4 }}>
          <Text style={styles.title} numberOfLines={1}>
            {project.title}
          </Text>
          <Text style={styles.sub}>뜨개 달력</Text>
        </View>
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 40 }}>
        <KnitCalendar logs={logs} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingBottom: 8 },
  title: { fontSize: 18, fontWeight: '700', color: colors.text },
  sub: { fontSize: 12, color: colors.textSub, marginTop: 1 },
});
