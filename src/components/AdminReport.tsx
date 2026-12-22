import { StyleSheet, View } from 'react-native';

import type { dto } from '../api';
import { colors } from '../theme';
import { REPORT_REASONS } from './ReportSheet';
import { Text } from './Text';

export const reportStatusLabels: Record<dto.ReportStatus, string> = {
  received: '접수',
  reviewing: '검토 중',
  closed: '종결',
};

export const reportActionLabels: Record<dto.ReportAction['action_code'], string> = {
  review: '검토 시작',
  close: '종결',
  block: '신고자가 함께 차단',
};

export const reasonLabel = (code: dto.ReasonCode) => REPORT_REASONS.find((r) => r.value === code)?.label ?? code;

/** 신고 당시 상대 프로필 표시 (닉네임 @계정ID) */
export const targetLabel = (report: dto.ReportDetail) =>
  `${report.target_snapshot.nickname ?? '(닉네임 없음)'} @${report.target_snapshot.handle ?? '(계정 ID 없음)'}`;

export const reporterLabel = (report: dto.ReportDetail) =>
  report.reporter ? `${report.reporter.nickname ?? '(닉네임 없음)'} @${report.reporter.handle ?? '(계정 ID 없음)'}` : '탈퇴한 사용자';

const statusTone: Record<dto.ReportStatus, { bg: string; fg: string }> = {
  received: { bg: '#FBE3DC', fg: colors.danger },
  reviewing: { bg: colors.primarySoft, fg: colors.primary },
  closed: { bg: colors.surface, fg: colors.textSub },
};

export function ReportStatusBadge({ status }: { status: dto.ReportStatus }) {
  const tone = statusTone[status];
  return (
    <View style={[styles.badge, { backgroundColor: tone.bg }]}>
      <Text style={[styles.badgeText, { color: tone.fg }]}>{reportStatusLabels[status]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, borderWidth: 1, borderColor: colors.border },
  badgeText: { fontSize: 12, fontWeight: '700' },
});
