import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { Animated, PanResponder, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';

import { useStore } from '../store/AppStore';
import { colors } from '../theme';
import { Counter, TimerState } from '../types';
import { showAlert } from '../utils/alert';
import { relative, stopwatch } from '../utils/format';
import { CounterManager } from './CounterManager';
import { Text } from './Text';

/** 지금까지 잰 시간. 화면 시계(now)가 시작 시각보다 늦게 갱신돼도 음수가 되지 않게 한다 */
export const elapsedMs = (t: TimerState | undefined, now = Date.now()) =>
  t ? t.accumulatedMs + (t.runningSince ? Math.max(0, now - t.runningSince) : 0) : 0;

const RING = 34;
const STROKE = 3;
/** 기본 높이에서 보이는 카운터 수 */
const PEEK_COUNTERS = 2;
const HANDLE_H = 18;
const TIMER_H = 48;
const ROW_H = 46;
const MANAGE_H = 36;

/** 웹에서 시트를 끌 때 마우스가 지나간 글자가 선택(드래그)되지 않게 한다 */
const clearWebSelection = () => {
  if (Platform.OS === 'web') window.getSelection?.()?.removeAllRanges();
};

/** 현재값/목표값만큼 채워지는 원형 프로그레스. 목표를 넘으면 100%로 고정되고 숫자만 올라간다 */
export function CounterRing({ value, max, size = RING }: { value: number; max: number; size?: number }) {
  const r = (size - STROKE) / 2;
  const circumference = 2 * Math.PI * r;
  const ratio = Math.min(1, max > 0 ? value / max : 0);
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.segmentBg} strokeWidth={STROKE} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={max > 0 && value >= max ? '#2E9E6A' : colors.text}
          strokeWidth={STROKE}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={circumference * (1 - ratio)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={styles.ringCenter} pointerEvents="none">
        <Text style={styles.ringValue} numberOfLines={1} adjustsFontSizeToFit>
          {value}
        </Text>
      </View>
    </View>
  );
}

function CounterRow({ projectId, counter }: { projectId: string; counter: Counter }) {
  const { actions } = useStore();
  const set = (value: number) => actions.setCounter(projectId, counter.id, { value });
  const reset = () =>
    showAlert(`${counter.label} 초기화`, '현재 단을 0으로 되돌릴까요?', [
      { text: '취소', style: 'cancel' },
      { text: '초기화', style: 'destructive', onPress: () => set(0) },
    ]);
  return (
    <View style={styles.counterRow}>
      <Text style={styles.counterLabel} numberOfLines={1}>
        {counter.label}
      </Text>
      <Pressable
        style={({ pressed }) => [styles.roundBtn, pressed && { opacity: 0.6 }]}
        onPress={() => set(counter.value - 1)}
        disabled={counter.value <= 0}
        accessibilityLabel={`${counter.label} 빼기`}
      >
        <Ionicons name="remove" size={17} color={counter.value <= 0 ? colors.textMuted : colors.text} />
      </Pressable>
      <CounterRing value={counter.value} max={counter.max} />
      <Pressable
        style={({ pressed }) => [styles.roundBtn, pressed && { opacity: 0.6 }]}
        onPress={() => set(counter.value + 1)}
        accessibilityLabel={`${counter.label} 더하기`}
      >
        <Ionicons name="add" size={17} color={colors.text} />
      </Pressable>
      <Pressable onPress={reset} style={styles.meta} hitSlop={6} accessibilityLabel={`${counter.label} 초기화`}>
        {!!counter.updatedAt && (
          <Text style={styles.metaText} numberOfLines={1}>
            {relative(counter.updatedAt)}
          </Text>
        )}
        <Ionicons name="refresh" size={14} color={colors.textMuted} />
      </Pressable>
    </View>
  );
}

/**
 * 프로젝트 상세 하단에 고정된 작업바(바텀시트): 타이머 + 단수 카운터.
 * 높이는 세 단계: 최소(타이머 줄만) · 기본(카운터 2개) · 펼침(모든 카운터와 관리 버튼).
 * 손잡이·타이머 줄을 잡고 위아래로 끌거나, 손잡이를 눌러 바꾼다.
 */
export function WorkBar({
  projectId,
  counters,
  onFinish,
  onHeight,
  onAddLog,
}: {
  projectId: string;
  counters: Counter[];
  onFinish: (startedAt: number, durationSec: number) => void;
  onHeight?: (h: number) => void;
  /** 타이머 없이 기록을 직접 추가 */
  onAddLog?: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { height: screenH } = useWindowDimensions();
  const { state, actions } = useStore();
  const timer = state.timers[projectId];
  const running = !!timer?.runningSince;
  const [now, setNow] = useState(() => Date.now());
  const [managing, setManaging] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const visible = counters.filter((c) => c.visible);
  const bottomPad = Math.max(insets.bottom, 8);
  const chrome = HANDLE_H + TIMER_H + bottomPad + 4;
  // 최소: 타이머 줄만. 기본: 카운터 2개까지 (카운터가 없으면 추가 버튼).
  const miniH = chrome;
  const peekH = chrome + (visible.length ? Math.min(PEEK_COUNTERS, visible.length) * ROW_H : MANAGE_H);
  // 펼침: 모든 카운터 + 관리 버튼, 화면의 75%를 넘지 않게
  const fullH = Math.max(peekH, Math.min(Math.round(screenH * 0.75), chrome + visible.length * ROW_H + MANAGE_H));
  const stops = [miniH, peekH, fullH].filter((h, i, all) => all.indexOf(h) === i);

  const [height] = useState(() => new Animated.Value(peekH));
  const base = useRef(peekH);
  const stopsRef = useRef(stops);
  /** 현재 단계: 0 최소, 1 기본, 2 펼침 */
  const level = useRef(1);
  const listRef = useRef<ScrollView>(null);

  // 화면 크기나 카운터 수가 바뀌면 현재 단계의 높이로 다시 맞춘다
  useEffect(() => {
    stopsRef.current = [miniH, peekH, fullH];
    const target = [miniH, peekH, fullH][level.current];
    base.current = target;
    height.setValue(target);
    onHeight?.(Math.min(target, peekH));
  }, [miniH, peekH, fullH, height, onHeight]);

  useEffect(() => {
    if (!running) return;
    const first = setTimeout(() => setNow(Date.now()), 0);
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [running]);

  function goTo(lv: number) {
    const [lo, mid, hi] = stopsRef.current;
    const target = [lo, mid, hi][lv];
    level.current = lv;
    base.current = target;
    Animated.spring(height, { toValue: target, useNativeDriver: false, bounciness: 0, speed: 18 }).start();
    if (lv < 2) listRef.current?.scrollTo({ y: 0, animated: true });
    setExpanded(lv === 2);
    onHeight?.(Math.min(target, mid));
  }

  /** 손을 뗐을 때: 거의 안 움직였으면 손잡이 탭(최소↔기본), 빠르게 튕기면 그 방향 다음 단계, 아니면 가장 가까운 단계 */
  function settle(dy: number, vy: number) {
    const all = stopsRef.current;
    const current = Math.min(all[2], Math.max(all[0], base.current - dy));
    if (Math.abs(dy) < 4) return goTo(level.current === 0 ? 1 : level.current === 1 ? 0 : 1);
    if (vy < -0.5) return goTo(all.findIndex((h, i) => h > current + 1 || i === 2));
    if (vy > 0.5) {
      const below = [2, 1, 0].find((i) => all[i] < current - 1);
      return goTo(below ?? 0);
    }
    let best = 0;
    all.forEach((h, i) => Math.abs(h - current) < Math.abs(all[best] - current) && (best = i));
    goTo(best);
  }

  // 제스처 핸들러는 렌더 중이 아니라 드래그할 때만 ref를 읽는다 (린터가 이를 구분하지 못해 이 줄만 예외 처리)
  // eslint-disable-next-line react-hooks/refs
  const [pan] = useState(() =>
    PanResponder.create({
      // 손잡이·타이머 영역을 누르면 바로 잡는다. 버튼은 더 안쪽에 있어서 버튼 탭이 먼저 처리된다.
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 6 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderGrant: () => {
        height.stopAnimation((v) => (base.current = v));
        clearWebSelection();
      },
      onPanResponderMove: (_, g) => {
        clearWebSelection();
        const all = stopsRef.current;
        height.setValue(Math.min(all[2], Math.max(all[0], base.current - g.dy)));
      },
      // 끄는 도중에 아래 카운터 목록(ScrollView)이 제스처를 가져가지 못하게 한다
      onPanResponderTerminationRequest: () => false,
      onPanResponderTerminate: (_, g) => settle(g.dy, g.vy),
      onPanResponderRelease: (_, g) => settle(g.dy, g.vy),
    }),
  );

  const ms = elapsedMs(timer, running ? now : undefined);

  const finish = () => {
    if (ms <= 0) return;
    actions.timerPause(projectId);
    const end = Date.now();
    onFinish(timer?.firstStartedAt ?? end, Math.round(elapsedMs(timer, end) / 1000));
  };

  return (
    <Animated.View style={[styles.bar, { height, paddingBottom: bottomPad }]}>
      {/* 잡고 끄는 영역: 손잡이 + 타이머 줄 */}
      <View {...pan.panHandlers}>
        <View style={styles.handleArea} accessibilityLabel="작업바 손잡이">
          <View style={styles.handle} />
        </View>
        <View style={styles.timerRow}>
          <Text style={[styles.time, running && { color: colors.primary }]}>{stopwatch(ms)}</Text>
          {onAddLog && (
            <Pressable
              onPress={onAddLog}
              style={({ pressed }) => [styles.add, pressed && { opacity: 0.7 }]}
              accessibilityLabel="기록 직접 추가"
            >
              <Ionicons name="create-outline" size={14} color={colors.text} />
              <Text style={styles.addText}>기록 추가</Text>
            </Pressable>
          )}
          <Pressable
            onPress={() => (running ? actions.timerPause(projectId) : actions.timerStart(projectId))}
            style={({ pressed }) => [styles.play, pressed && { opacity: 0.8 }]}
            accessibilityLabel={running ? '일시 정지' : '시작'}
          >
            <Ionicons name={running ? 'pause' : 'play'} size={18} color="#fff" style={!running && { marginLeft: 2 }} />
          </Pressable>
          <Pressable
            onPress={finish}
            disabled={ms <= 0}
            style={({ pressed }) => [styles.stop, pressed && { opacity: 0.7 }, ms <= 0 && { opacity: 0.4 }]}
            accessibilityLabel="타이머 종료"
          >
            <Ionicons name="stop" size={14} color={colors.text} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        ref={listRef}
        style={{ flex: 1 }}
        scrollEnabled={expanded}
        showsVerticalScrollIndicator={expanded}
        bounces={false}
      >
        {visible.map((c) => (
          <CounterRow key={c.id} projectId={projectId} counter={c} />
        ))}
        <Pressable onPress={() => setManaging(true)} style={styles.manage} hitSlop={6}>
          <Ionicons name={visible.length ? 'options-outline' : 'add'} size={15} color={colors.textSub} />
          <Text style={styles.manageText}>
            {visible.length ? `단수 카운터 관리 (${visible.length}/${counters.length})` : '단수 카운터 추가'}
          </Text>
        </Pressable>
      </ScrollView>

      {managing && (
        <CounterManager
          projectId={projectId}
          counters={counters}
          onClose={() => {
            setManaging(false);
            // 접힌 상태면 목록을 다시 맨 위(카운터 2개)로 맞춘다
            setTimeout(() => level.current < 2 && listRef.current?.scrollTo({ y: 0, animated: false }), 50);
          }}
        />
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: -4 },
    elevation: 12,
  },
  handleArea: { height: HANDLE_H, alignItems: 'center', justifyContent: 'center' },
  handle: { width: 36, height: 4, borderRadius: 3, backgroundColor: colors.borderStrong },
  timerRow: { height: TIMER_H, flexDirection: 'row', alignItems: 'center', gap: 8 },
  // userSelect: 웹에서 끌 때 숫자가 선택되지 않도록
  time: {
    flex: 1,
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
    fontVariant: ['tabular-nums'],
    userSelect: 'none',
  },
  play: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  add: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 34,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: colors.primarySoft,
    marginRight: 4,
  },
  addText: { fontSize: 12, fontWeight: '700', color: colors.text },
  stop: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.segmentBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterRow: { height: ROW_H, flexDirection: 'row', alignItems: 'center', gap: 8 },
  counterLabel: { flex: 1, fontSize: 14, color: colors.text, userSelect: 'none' },
  roundBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.segmentBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringCenter: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
  },
  ringValue: { fontSize: 13, fontWeight: '700', color: colors.text, userSelect: 'none' },
  meta: { width: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 3 },
  metaText: { flexShrink: 1, fontSize: 12, color: colors.textMuted },
  manage: { height: MANAGE_H, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  manageText: { fontSize: 13, color: colors.textSub, fontWeight: '600', userSelect: 'none' },
});
