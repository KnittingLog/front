import * as Crypto from 'expo-crypto';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ApiError, server } from '../../../api';
import type { dto } from '../../../api';
import {
  ReportStatusBadge,
  reasonLabel,
  reportActionLabels,
  reportStatusLabels,
  reporterLabel,
  targetLabel,
} from '../../../components/AdminReport';
import { Button, IconButton } from '../../../components/ui';
import { colors, shadow } from '../../../theme';
import { showAlert } from '../../../utils/alert';
import { clockTime, fullDate } from '../../../utils/format';
import { Text, TextInput } from '../../../components/Text';

/** 신고 상세 (운영자 전용): 신고 내용·당시 증거·조치 이력을 보고 검토 시작이나 종결을 한다 */
export default function AdminReportScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [report, setReport] = useState<dto.ReportDetail | null>(null);
  const [error, setError] = useState('');
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const next = await server.adminReport(id);
      setError('');
      setReport(next);
    } catch (e) {
      setError(loadError(e));
    }
  }, [id]);

  useEffect(() => {
    let active = true;
    server
      .adminReport(id)
      .then((next) => active && setReport(next))
      .catch((e: unknown) => active && setError(loadError(e)));
    return () => {
      active = false;
    };
  }, [id]);

  const act = (code: 'review' | 'close') => {
    if (!report) return;
    if (!reason.trim()) return setReasonError('조치 사유를 입력해 주세요. 처리 이력에 남아요.');
    const run = async () => {
      setBusy(true);
      try {
        await server.adminReportAction(report.id, {
          operation_id: Crypto.randomUUID(),
          action_code: code,
          reason: reason.trim(),
          expected_status: report.status,
        });
        setReason('');
        setReasonError('');
      } catch (e) {
        if (e instanceof ApiError && e.code === 'REPORT_STATE') {
          showAlert('상태가 바뀌었어요', '다른 운영자가 먼저 처리했어요. 최신 상태를 불러올게요.');
        } else {
          showAlert('처리하지 못했어요', e instanceof Error ? e.message : undefined);
        }
      } finally {
        await load();
        setBusy(false);
      }
    };
    if (code === 'close') {
      showAlert('신고를 종결할까요?', '종결한 신고는 다시 바꿀 수 없어요.', [
        { text: '취소', style: 'cancel' },
        { text: '종결', style: 'destructive', onPress: () => void run() },
      ]);
    } else {
      void run();
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <IconButton name="chevron-back" size={26} onPress={() => router.back()} />
        <Text style={styles.headerTitle}>신고 상세</Text>
        <View style={{ width: 34 }} />
      </View>
      {!report ? (
        error ? (
          <Text style={styles.error}>{error}</Text>
        ) : (
          <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
        )
      ) : (
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: insets.bottom + 40 }}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.reason}>{reasonLabel(report.reason_code)}</Text>
              <ReportStatusBadge status={report.status} />
            </View>
            <Field label="상세 내용" value={report.detail?.trim() || '(없음)'} />
            <Field label="접수 시각" value={`${fullDate(report.created_at)} ${clockTime(report.created_at)}`} />
            <Field label="신고한 사용자" value={reporterLabel(report)} />
            <Field label="신고 ID" value={report.id} mono />
          </View>

          <Text style={styles.section}>신고된 사용자 (신고 당시)</Text>
          <View style={styles.card}>
            <Field label="닉네임 · 계정 ID" value={targetLabel(report)} />
            <Field label="소개" value={report.target_snapshot.biography?.trim() || '(없음)'} />
            <Field label="사용자 ID" value={report.target_user_id} mono />
            <Text style={styles.hint}>신고 뒤에 프로필이 바뀌어도 여기에는 신고 당시 내용이 그대로 남아요.</Text>
          </View>

          <Text style={styles.section}>처리 이력</Text>
          <View style={styles.card}>
            {report.actions.length === 0 ? (
              <Text style={styles.value}>아직 처리한 내용이 없어요.</Text>
            ) : (
              report.actions.map((a) => (
                <View key={a.id} style={styles.action}>
                  <Text style={styles.actionTitle}>
                    {reportActionLabels[a.action_code]}
                    {a.action_code === 'review' ? ` → ${reportStatusLabels[a.result.status]}` : ''}
                  </Text>
                  <Text style={styles.value}>{a.reason}</Text>
                  <Text style={styles.mono}>
                    {a.actor_user_id === report.reporter_id ? '신고자' : `운영자 ${a.actor_user_id.slice(0, 8)}`}
                  </Text>
                </View>
              ))
            )}
          </View>

          {report.status === 'closed' ? (
            <Text style={styles.hint}>종결한 신고는 다시 바꿀 수 없어요.</Text>
          ) : (
            <>
              <Text style={styles.section}>조치</Text>
              <TextInput
                value={reason}
                onChangeText={(v) => {
                  setReason(v);
                  setReasonError('');
                }}
                placeholder="조치 사유 (예: 프로필 확인 결과 광고 계정)"
                placeholderTextColor={colors.textMuted}
                multiline
                style={[styles.input, !!reasonError && { borderColor: colors.danger }]}
              />
              {!!reasonError && <Text style={styles.reasonError}>{reasonError}</Text>}
              <View style={styles.buttons}>
                {report.status === 'received' && (
                  <Button title="검토 시작" variant="soft" onPress={() => act('review')} disabled={busy} style={{ flex: 1 }} />
                )}
                <Button title="종결" onPress={() => act('close')} disabled={busy} style={{ flex: 1 }} />
              </View>
            </>
          )}
        </ScrollView>
      )}
    </View>
  );
}

function loadError(e: unknown) {
  if (e instanceof ApiError && e.status === 403) return '신고 관리 권한이 없어요.';
  if (e instanceof ApiError && e.status === 404) return '신고를 찾을 수 없어요.';
  return e instanceof Error ? e.message : '신고를 불러오지 못했어요.';
}

function Field({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <View style={{ gap: 2 }}>
      <Text style={styles.label}>{label}</Text>
      <Text style={mono ? styles.mono : styles.value} selectable>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingBottom: 6 },
  headerTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  card: { backgroundColor: colors.surface, borderRadius: 16, padding: 16, marginBottom: 12, gap: 10, ...shadow },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  reason: { fontSize: 16, fontWeight: '700', color: colors.text },
  section: { fontSize: 15, fontWeight: '700', color: colors.text, marginTop: 10, marginBottom: 8 },
  label: { fontSize: 12, fontWeight: '700', color: colors.textSub },
  value: { fontSize: 14, lineHeight: 20, color: colors.text },
  mono: { fontSize: 12, color: colors.textMuted },
  hint: { fontSize: 12, lineHeight: 18, color: colors.textMuted },
  action: { gap: 2, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: colors.border },
  actionTitle: { fontSize: 14, fontWeight: '700', color: colors.text },
  input: {
    minHeight: 80,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 14,
    fontSize: 14,
    color: colors.text,
    textAlignVertical: 'top',
  },
  reasonError: { fontSize: 12, color: colors.danger, marginTop: 5 },
  buttons: { flexDirection: 'row', gap: 10, marginTop: 14 },
  error: { fontSize: 13, color: colors.danger, marginTop: 40, textAlign: 'center' },
});
