import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { colors, fonts } from '../theme';
import { KnitLog } from '../types';
import { dayKey } from '../utils/date';
import { hoursMinutes } from '../utils/format';
import { LogRow } from './LogRow';
import { Text } from './Text';
import { EmptyState, KnitPattern } from './ui';

const WEEK = ['일', '월', '화', '수', '목', '금', '토'];

/**
 * 뜨개 달력: 뜬 날 칸에는 그날 사진이, 사진 없이 기록만 한 날은 점이 들어간다.
 * 하루에 기록이 여럿이면 칸 구석에 개수를 붙인다. 날짜를 누르면 아래에 그날 기록이 나온다.
 */
export function KnitCalendar({
  logs,
  rowTitle,
  emptyText = '아직 기록이 없어요',
}: {
  logs: KnitLog[];
  /** 아래 기록 줄의 맨 앞 글자 (예: 프로젝트 이름). 없으면 작성자 */
  rowTitle?: (log: KnitLog) => string | undefined;
  emptyText?: string;
}) {
  const today = new Date();
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [picked, setPicked] = useState<string | null>(null);

  const byDay = useMemo(() => {
    const map = new Map<string, KnitLog[]>();
    for (const l of logs) {
      const k = dayKey(new Date(l.startedAt));
      map.set(k, [...(map.get(k) ?? []), l]);
    }
    for (const list of map.values()) list.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
    return map;
  }, [logs]);

  const y = month.getFullYear();
  const m = month.getMonth();
  const days = new Date(y, m + 1, 0).getDate();
  const lead = new Date(y, m, 1).getDay();
  const monthKeys = Array.from({ length: days }, (_, i) => dayKey(new Date(y, m, i + 1)));
  const knitDays = monthKeys.filter((k) => byDay.has(k));
  const monthSec = knitDays.reduce((s, k) => s + byDay.get(k)!.reduce((a, l) => a + l.durationSec, 0), 0);

  // 고른 날이 없으면 이달에 뜬 마지막 날을 보여 준다
  const selected = picked && monthKeys.includes(picked) ? picked : (knitDays[knitDays.length - 1] ?? null);
  const selectedLogs = selected ? (byDay.get(selected) ?? []) : [];
  const selDate = selected ? new Date(selected + 'T00:00:00') : null;

  const move = (d: number) => {
    setMonth(new Date(y, m + d, 1));
    setPicked(null);
  };
  const isFuture = (k: string) => k > dayKey(today);

  return (
    <View>
      <View style={styles.nav}>
        <Pressable onPress={() => move(-1)} hitSlop={8} style={styles.navBtn} accessibilityLabel="이전 달">
          <Ionicons name="chevron-back" size={20} color={colors.text} />
        </Pressable>
        <View style={{ alignItems: 'center' }}>
          <Text style={styles.month}>
            {y}년 {m + 1}월
          </Text>
          <Text style={styles.monthSub}>
            {knitDays.length > 0 ? (
              <>
                {knitDays.length}일 · 총 <Text style={styles.mono}>{hoursMinutes(monthSec)}</Text> 떴어요
              </>
            ) : (
              '이달에는 기록이 없어요'
            )}
          </Text>
        </View>
        <Pressable onPress={() => move(1)} hitSlop={8} style={styles.navBtn} accessibilityLabel="다음 달">
          <Ionicons name="chevron-forward" size={20} color={colors.text} />
        </Pressable>
      </View>

      <View style={styles.grid}>
        {WEEK.map((w) => (
          <View key={w} style={styles.cellBox}>
            <Text style={styles.week}>{w}</Text>
          </View>
        ))}
        {Array.from({ length: lead }, (_, i) => (
          <View key={`e${i}`} style={styles.cellBox} />
        ))}
        {monthKeys.map((k, i) => {
          const list = byDay.get(k);
          const d = i + 1;
          if (!list) {
            return (
              <View key={k} style={styles.cellBox}>
                <View style={styles.cell}>
                  <Text style={[styles.dayEmpty, isFuture(k) && { opacity: 0.55 }]}>{d}</Text>
                </View>
              </View>
            );
          }
          const photo = list.find((l) => l.photoUri);
          const on = k === selected;
          return (
            <View key={k} style={styles.cellBox}>
              <Pressable
                onPress={() => setPicked(k)}
                style={[styles.ring, on && styles.ringOn]}
                accessibilityLabel={`${m + 1}월 ${d}일 기록 ${list.length}개`}
                accessibilityState={{ selected: on }}
              >
                {photo ? (
                  <View style={[styles.cell, styles.photoCell]}>
                    <Image source={{ uri: photo.photoUri }} style={StyleSheet.absoluteFill} />
                    <Text style={styles.dayOnPhoto}>{d}</Text>
                  </View>
                ) : list.some((l) => l.photoObjectId) ? (
                  <View style={[styles.cell, styles.photoCell]}>
                    <KnitPattern seed={list[0].id} radius={10} />
                    <Text style={styles.dayOnPhoto}>{d}</Text>
                  </View>
                ) : (
                  <View style={[styles.cell, styles.dotCell]}>
                    <Text style={styles.day}>{d}</Text>
                    <View style={styles.dot} />
                  </View>
                )}
                {list.length > 1 && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{list.length}</Text>
                  </View>
                )}
              </Pressable>
            </View>
          );
        })}
      </View>

      {selDate ? (
        <View style={{ marginTop: 18, gap: 8 }}>
          <Text style={styles.dayTitle}>
            {selDate.getMonth() + 1}월 {selDate.getDate()}일 ({WEEK[selDate.getDay()]})
          </Text>
          {selectedLogs.map((l) => (
            <LogRow key={l.id} log={l} title={rowTitle?.(l)} timeOnly />
          ))}
        </View>
      ) : (
        logs.length === 0 && <EmptyState title={emptyText} desc="기록을 남기면 그날 칸에 사진이 들어가요." />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  navBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  month: { fontSize: 16, fontWeight: '700', color: colors.text },
  monthSub: { fontSize: 12, color: colors.textSub, marginTop: 2 },
  mono: { fontFamily: fonts.mono, color: colors.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cellBox: { width: `${100 / 7}%`, padding: 2 },
  week: { textAlign: 'center', fontSize: 11, color: colors.textSub, paddingBottom: 4 },
  ring: { borderRadius: 12, borderWidth: 2.5, borderColor: 'transparent', padding: 1 },
  ringOn: { borderColor: colors.primary },
  cell: { aspectRatio: 1, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  photoCell: { overflow: 'hidden', backgroundColor: colors.primarySoft },
  dotCell: { backgroundColor: colors.surface, gap: 3 },
  day: { fontSize: 12, fontFamily: fonts.mono, color: colors.text },
  dayEmpty: { fontSize: 12, fontFamily: fonts.mono, color: colors.textSub },
  dayOnPhoto: {
    position: 'absolute',
    left: 4,
    top: 2,
    fontSize: 10,
    fontFamily: fonts.monoBold,
    color: '#fff',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowRadius: 3,
  },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.primary },
  badge: {
    position: 'absolute',
    right: 2,
    bottom: 2,
    minWidth: 15,
    height: 15,
    borderRadius: 8,
    paddingHorizontal: 3,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#fff', fontSize: 9, fontFamily: fonts.monoBold },
  dayTitle: { fontSize: 13, fontWeight: '700', color: colors.text },
});
