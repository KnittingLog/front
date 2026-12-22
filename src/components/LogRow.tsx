import { router } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useStore } from '../store/AppStore';
import { colors, fonts } from '../theme';
import { KnitLog } from '../types';
import { hoursMinutes } from '../utils/format';
import { ampm, monthDay } from '../utils/date';
import { Text } from './Text';
import { Thumb } from './ui';

/**
 * 기록 한 줄: 사진이 있으면 작게, 누가·언제·얼마나, 내용, 반응·댓글 수.
 * 누르면 기록 상세가 열린다.
 */
export function LogRow({
  log,
  title,
  timeOnly,
}: {
  log: KnitLog;
  /** 맨 앞 굵은 글자. 기본은 작성자 이름(나) */
  title?: string;
  /** 날짜 대신 시각만 (달력에서 하루를 고른 경우) */
  timeOnly?: boolean;
}) {
  const { state, actions } = useStore();
  const social = !!log.projectId;

  useEffect(() => {
    if (social) actions.loadLogSocial(log.id);
  }, [actions, log.id, social]);

  const who = title ?? (log.authorId === state.meId ? '나' : (state.users[log.authorId]?.name ?? '알 수 없음'));
  const when = timeOnly ? ampm(log.startedAt) : monthDay(log.startedAt);
  const comments = log.comments.filter((c) => !state.hiddenIds.includes(c.authorId)).length;
  const summary = [
    ...log.reactions.map((r) => `${r.emoji} ${r.userIds.length}`),
    ...(comments ? [`댓글 ${comments}`] : []),
  ].join(' · ');

  return (
    <Pressable
      onPress={() => router.push(`/record/${log.id}`)}
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.85 }]}
      accessibilityLabel={`${who} ${when} 기록`}
    >
      {log.photoObjectId && <Thumb uri={log.photoUri} seed={log.id} size={64} />}
      <View style={{ flex: 1 }}>
        <Text style={styles.meta} numberOfLines={1}>
          <Text style={styles.who}>{who}</Text> · {when} · <Text style={styles.mono}>{hoursMinutes(log.durationSec)}</Text>
        </Text>
        {!!log.text && (
          <Text style={styles.text} numberOfLines={3}>
            {log.text}
          </Text>
        )}
        {!!summary && <Text style={styles.summary}>{summary}</Text>}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12, backgroundColor: colors.surface, borderRadius: 16, padding: 12 },
  meta: { fontSize: 12, color: colors.textSub },
  who: { fontWeight: '700', color: colors.text },
  mono: { fontFamily: fonts.mono, color: colors.textSub },
  text: { fontSize: 14, lineHeight: 21, color: colors.text, marginTop: 4 },
  summary: { fontSize: 12, color: colors.textSub, marginTop: 4 },
});
