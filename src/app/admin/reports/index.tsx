import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ApiError, server } from '../../../api';
import type { dto } from '../../../api';
import { ReportStatusBadge, reasonLabel, reporterLabel, targetLabel } from '../../../components/AdminReport';
import { EmptyState, IconButton, Segmented } from '../../../components/ui';
import { colors, shadow } from '../../../theme';
import { fullDate, clockTime } from '../../../utils/format';
import { Text } from '../../../components/Text';

type Filter = dto.ReportStatus | 'all';

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'received', label: '접수' },
  { value: 'reviewing', label: '검토 중' },
  { value: 'closed', label: '종결' },
  { value: 'all', label: '전체' },
];

/** 신고 관리 (운영자 전용): 상태별 신고 목록. 최신순 */
export default function AdminReportsScreen() {
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<Filter>('received');
  const [reports, setReports] = useState<dto.ReportDetail[] | null>(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (status: Filter) => {
    try {
      setError('');
      setReports(await server.adminReports(status === 'all' ? undefined : status));
    } catch (e) {
      setReports([]);
      setError(e instanceof ApiError && e.status === 403 ? '신고 관리 권한이 없어요.' : e instanceof Error ? e.message : '목록을 불러오지 못했어요.');
    }
  }, []);

  // 상세에서 조치하고 돌아오면 목록을 다시 불러온다
  useFocusEffect(
    useCallback(() => {
      void load(filter);
    }, [load, filter]),
  );

  const change = (next: Filter) => {
    setFilter(next);
    setReports(null);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <IconButton name="chevron-back" size={26} onPress={() => router.back()} />
        <Text style={styles.headerTitle}>신고 관리</Text>
        <View style={{ width: 34 }} />
      </View>
      <View style={{ paddingHorizontal: 20, paddingTop: 6, paddingBottom: 10 }}>
        <Segmented<Filter> options={FILTERS} value={filter} onChange={change} />
      </View>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 40 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await load(filter);
              setRefreshing(false);
            }}
          />
        }
      >
        {!!error && <Text style={styles.error}>{error}</Text>}
        {reports === null ? (
          <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
        ) : reports.length === 0 ? (
          !error && <EmptyState title="해당하는 신고가 없어요" />
        ) : (
          reports.map((r) => (
            <Pressable
              key={r.id}
              onPress={() => router.push(`/admin/reports/${r.id}`)}
              style={({ pressed }) => [styles.card, pressed && { opacity: 0.7 }]}
            >
              <View style={styles.cardTop}>
                <Text style={styles.reason}>{reasonLabel(r.reason_code)}</Text>
                <ReportStatusBadge status={r.status} />
              </View>
              <Text style={styles.target}>신고된 사용자: {targetLabel(r)}</Text>
              {!!r.detail && (
                <Text style={styles.detail} numberOfLines={2}>
                  {r.detail}
                </Text>
              )}
              <Text style={styles.meta}>
                {fullDate(r.created_at)} {clockTime(r.created_at)} · 신고자 {reporterLabel(r)}
              </Text>
            </Pressable>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingBottom: 6 },
  headerTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  card: { backgroundColor: colors.surface, borderRadius: 16, padding: 16, marginBottom: 12, gap: 6, ...shadow },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  reason: { fontSize: 15, fontWeight: '700', color: colors.text },
  target: { fontSize: 14, color: colors.text },
  detail: { fontSize: 13, lineHeight: 19, color: colors.textSub },
  meta: { fontSize: 12, color: colors.textMuted },
  error: { fontSize: 13, color: colors.danger, marginVertical: 12, textAlign: 'center' },
});
