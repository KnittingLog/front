import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Image, KeyboardAvoidingView, Modal, Platform, Pressable, StyleProp, StyleSheet, TextStyle, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, Line, Pattern, Rect } from 'react-native-svg';

import { colors, fonts, radius, statusStyles } from '../theme';
import { MemberStatus, User } from '../types';
import { Text } from './Text';

export function Avatar({
  user,
  size = 28,
  ring,
  gray,
  style,
}: {
  user?: User;
  size?: number;
  ring?: boolean;
  /** 흑백 처리 (프로젝트를 종료한 멤버 등) */
  gray?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: gray ? '#9AA1B0' : (user?.color ?? colors.textMuted),
          alignItems: 'center',
          justifyContent: 'center',
        },
        ring && { borderWidth: 2, borderColor: colors.surface },
        style,
      ]}
    >
      <Text style={{ color: '#fff', fontWeight: '700', fontSize: size * 0.42 }}>{user?.name.slice(0, 1) ?? '?'}</Text>
    </View>
  );
}

export function AvatarStack({ users, size = 26 }: { users: (User | undefined)[]; size?: number }) {
  return (
    <View style={{ flexDirection: 'row' }}>
      {users.map((u, i) => (
        <Avatar key={u?.id ?? i} user={u} size={size} ring style={{ marginLeft: i === 0 ? 0 : -size * 0.28 }} />
      ))}
    </View>
  );
}

export const statusDescriptions: Record<MemberStatus, string> = {
  active: '지금 뜨고 있어요',
  paused: '잠시 작업을 멈췄어요',
  done: '내 기록을 마무리해요. 작업 기간이 자동으로 표시돼요',
};

export function StatusBadge({ status, onPress, label }: { status: MemberStatus; onPress?: () => void; label?: string }) {
  const s = statusStyles[status];
  return (
    <Pressable onPress={onPress} disabled={!onPress} hitSlop={8} style={styles.badge} accessibilityLabel={`상태 ${s.label}`}>
      <View style={[styles.badgeDot, { backgroundColor: s.dot }]} />
      <Text style={[styles.badgeText, { color: s.fg }]}>{label ?? s.label}</Text>
      {onPress && <Ionicons name="chevron-down" size={12} color={s.fg} style={{ marginLeft: 1 }} />}
    </Pressable>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string; badge?: number }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <View style={styles.segment}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} onPress={() => onChange(o.value)} style={[styles.segmentItem, on && styles.segmentOn]}>
            <Text style={[styles.segmentText, on && styles.segmentTextOn]}>{o.label}</Text>
            {!!o.badge && (
              <View style={styles.chipBadge}>
                <Text style={styles.chipBadgeText}>{o.badge}</Text>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

export function Chip({
  label,
  active,
  onPress,
  badge,
}: {
  label: string;
  active?: boolean;
  onPress?: () => void;
  badge?: number;
}) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && styles.chipOn]}>
      <Text style={[styles.chipText, active && styles.chipTextOn]}>{label}</Text>
      {!!badge && (
        <View style={[styles.chipBadge, active && { backgroundColor: '#fff' }]}>
          <Text style={[styles.chipBadgeText, active && { color: colors.primary }]}>{badge}</Text>
        </View>
      )}
    </Pressable>
  );
}

/** 사진이 없을 때 쓰는 뜨개 무늬 색 (바탕, 줄) */
const knitTints = [
  ['#8E9AB8', '#B4BDD3'],
  ['#D9A28F', '#EDC6B8'],
  ['#A3B39A', '#C5D1BE'],
  ['#AEB3C2', '#CFD3DD'],
];
const tintIndex = (seed: string) => [...seed].reduce((a, c) => a + c.charCodeAt(0), 0) % knitTints.length;

/** 사진 자리표시자: 사선 뜨개 무늬 */
export function KnitPattern({ seed = '', radius: r = 12 }: { seed?: string; radius?: number }) {
  const [base, line] = knitTints[tintIndex(seed)];
  const id = `k${tintIndex(seed)}`;
  return (
    <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
      <Defs>
        <Pattern id={id} width={10} height={10} patternUnits="userSpaceOnUse">
          <Rect width={10} height={10} fill={base} />
          <Line x1={0} y1={0} x2={10} y2={10} stroke={line} strokeWidth={2} />
          <Line x1={10} y1={0} x2={0} y2={10} stroke={line} strokeWidth={1} opacity={0.6} />
        </Pattern>
      </Defs>
      <Rect width="100%" height="100%" rx={r} fill={`url(#${id})`} />
    </Svg>
  );
}

/** 사진이 있으면 사진을, 없으면 뜨개 무늬를 보여준다 */
export function Thumb({
  uri,
  seed = '',
  size = 88,
  label,
  style,
}: {
  uri?: string;
  seed?: string;
  size?: number;
  label?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const r = size >= 64 ? 14 : 10;
  return (
    <View style={[{ width: size, height: size, borderRadius: r, overflow: 'hidden', backgroundColor: knitTints[tintIndex(seed)][0] }, style]}>
      {uri ? <Image source={{ uri }} style={StyleSheet.absoluteFill} /> : <KnitPattern seed={seed} radius={r} />}
      {label && (
        <View style={styles.thumbLabel}>
          <Text style={styles.thumbLabelText}>{label}</Text>
        </View>
      )}
    </View>
  );
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  disabled,
  style,
  small,
}: {
  title: string;
  onPress?: () => void;
  variant?: 'primary' | 'outline' | 'soft' | 'ghost' | 'accent';
  icon?: keyof typeof Ionicons.glyphMap;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  small?: boolean;
}) {
  const v = buttonVariants[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        small && styles.buttonSmall,
        v.box,
        (pressed || disabled) && { opacity: disabled ? 0.45 : 0.8 },
        style,
      ]}
    >
      {icon && <Ionicons name={icon} size={small ? 15 : 18} color={v.text.color} style={{ marginRight: 4 }} />}
      <Text style={[styles.buttonText, small && { fontSize: 13 }, v.text]}>{title}</Text>
    </Pressable>
  );
}

const buttonVariants: Record<string, { box: ViewStyle; text: TextStyle & { color: string } }> = {
  primary: { box: { backgroundColor: colors.primary }, text: { color: '#fff' } },
  outline: {
    box: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
    text: { color: colors.text },
  },
  soft: { box: { backgroundColor: colors.primarySoft }, text: { color: colors.primary } },
  accent: { box: { backgroundColor: colors.accent }, text: { color: '#fff' } },
  ghost: { box: { backgroundColor: 'transparent' }, text: { color: colors.textSub } },
};

export function IconButton({
  name,
  onPress,
  color = colors.text,
  size = 22,
  style,
  accessibilityLabel,
}: {
  name: keyof typeof Ionicons.glyphMap;
  onPress?: () => void;
  color?: string;
  size?: number;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}) {
  return (
    <Pressable onPress={onPress} hitSlop={10} accessibilityLabel={accessibilityLabel} style={({ pressed }) => [{ padding: 4 }, pressed && { opacity: 0.5 }, style]}>
      <Ionicons name={name} size={size} color={color} />
    </Pressable>
  );
}

export type MenuItem = {
  label: string;
  icon?: keyof typeof Ionicons.glyphMap;
  destructive?: boolean;
  onPress: () => void;
};

/** `…` 버튼 등에서 여는 선택지 목록 (하단 시트) */
export function ActionMenu({
  visible,
  onClose,
  title,
  items,
}: {
  visible: boolean;
  onClose: () => void;
  title?: string;
  items: MenuItem[];
}) {
  return (
    <Sheet visible={visible} onClose={onClose} title={title}>
      {items.map((it) => (
        <Pressable
          key={it.label}
          style={({ pressed }) => [styles.menuItem, pressed && { opacity: 0.6 }]}
          onPress={() => {
            onClose();
            // 시트가 닫힌 뒤 다음 동작(알림창, 다른 시트)을 연다
            setTimeout(it.onPress, 250);
          }}
        >
          {it.icon && <Ionicons name={it.icon} size={20} color={it.destructive ? colors.danger : colors.text} />}
          <Text style={[styles.menuText, it.destructive && { color: colors.danger }]}>{it.label}</Text>
        </Pressable>
      ))}
      <Pressable style={[styles.menuItem, { justifyContent: 'center', borderBottomWidth: 0 }]} onPress={onClose}>
        <Text style={styles.menuClose}>닫기</Text>
      </Pressable>
    </Sheet>
  );
}

/** 하단에서 올라오는 시트 */
export function Sheet({
  visible,
  onClose,
  title,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
          <View style={styles.grabber} />
          {title && <Text style={styles.sheetTitle}>{title}</Text>}
          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function SectionLabel({ children }: { children: React.ReactNode }) {
  return <Text style={styles.sectionLabel}>{children}</Text>;
}

export function EmptyState({ title, desc }: { title: string; desc?: string }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: 48, gap: 6 }}>
      <Text style={{ fontSize: 15, fontWeight: '700', color: colors.text }}>{title}</Text>
      {desc && <Text style={{ fontSize: 13, color: colors.textSub, textAlign: 'center', lineHeight: 19 }}>{desc}</Text>}
    </View>
  );
}

export const monoText: TextStyle = { fontFamily: fonts.mono, fontSize: 13, color: colors.textSub };

const styles = StyleSheet.create({
  badge: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 2 },
  badgeDot: { width: 6, height: 6, borderRadius: 3 },
  badgeText: { fontSize: 12, fontWeight: '500' },
  segment: {
    flexDirection: 'row',
    backgroundColor: colors.segmentBg,
    borderRadius: 14,
    padding: 4,
  },
  segmentItem: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 10, borderRadius: 10 },
  segmentOn: { backgroundColor: colors.surface },
  segmentText: { fontSize: 14, fontWeight: '500', color: colors.textSub },
  segmentTextOn: { color: colors.text, fontWeight: '700' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 14, fontWeight: '600', color: colors.textSub },
  chipTextOn: { color: '#fff', fontWeight: '700' },
  chipBadge: {
    marginLeft: 6,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 5,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipBadgeText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  thumbLabel: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(31, 42, 68, 0.8)',
    paddingVertical: 4,
    alignItems: 'center',
  },
  thumbLabelText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderRadius: 14,
    minHeight: 48,
  },
  buttonSmall: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10, minHeight: 34 },
  buttonText: { fontSize: 15, fontWeight: '700' },
  backdrop: { flex: 1, backgroundColor: colors.overlay },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 10,
    maxHeight: '92%',
  },
  grabber: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borderStrong,
    marginBottom: 14,
  },
  sheetTitle: { fontSize: 18, fontWeight: '700', color: colors.text, marginBottom: 14 },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 15,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  menuText: { flex: 1, fontSize: 16, color: colors.text },
  menuClose: { fontSize: 16, color: colors.textSub },
  sectionLabel: { fontSize: 13, fontWeight: '700', color: colors.textSub, marginBottom: 8 },
});
