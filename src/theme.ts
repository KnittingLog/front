import { Platform, TextStyle } from 'react-native';

/** 남색·회색 바탕에 빨강은 꼭 필요한 곳(더하기, 수락, 알림)에만 쓴다 */
export const colors = {
  bg: '#F4F5F8',
  surface: '#FFFFFF',
  /** 주 버튼·선택 상태 (남색) */
  primary: '#1F2A44',
  primaryDark: '#141C30',
  primarySoft: '#E9ECF2',
  primaryMuted: '#AEB6C6',
  /** 강조 (빨강): 단 더하기, 수락, 알림 점 */
  accent: '#E8472B',
  accentSoft: '#FDECE8',
  border: '#E6E9EF',
  borderStrong: '#D2D7E0',
  text: '#1F2A44',
  textSub: '#5B6478',
  textMuted: '#7D8599',
  segmentBg: '#E9ECF2',
  chipBg: '#EEF0F4',
  danger: '#D33A20',
  overlay: 'rgba(31, 42, 68, 0.45)',
};

/** 상태는 작은 점과 글자로만 표시한다 */
export const statusStyles = {
  active: { label: '진행중', dot: '#E8472B', fg: '#5B6478' },
  paused: { label: '보관', dot: '#AEB6C6', fg: '#7D8599' },
  done: { label: '종료', dot: '#5B6478', fg: '#7D8599' },
} as const;

/** IBM Plex Sans KR / Mono. 굵기마다 글꼴 파일이 따로라서 components/Text가 fontWeight에 맞는 글꼴을 고른다 */
export const fonts = {
  regular: 'IBMPlexSansKR_400Regular',
  medium: 'IBMPlexSansKR_500Medium',
  semibold: 'IBMPlexSansKR_600SemiBold',
  bold: 'IBMPlexSansKR_700Bold',
  mono: 'IBMPlexMono_500Medium',
  monoBold: 'IBMPlexMono_600SemiBold',
  /** 예전 제목 글꼴 자리. 이제는 굵은 산세리프 */
  serif: 'IBMPlexSansKR_700Bold',
};

const weightOf = (w: TextStyle['fontWeight']) => {
  if (w === 'bold') return 700;
  const n = Number(w);
  return Number.isFinite(n) ? n : 400;
};

/** 스타일의 fontWeight·fontFamily를 실제 글꼴 파일 이름으로 바꾼다 */
export function fontFor(style: TextStyle | undefined): TextStyle {
  const w = weightOf(style?.fontWeight);
  const fam = style?.fontFamily;
  if (fam === fonts.mono || fam === fonts.monoBold) {
    return { fontFamily: w >= 600 || fam === fonts.monoBold ? fonts.monoBold : fonts.mono, fontWeight: 'normal' };
  }
  if (fam && !Object.values(fonts).includes(fam)) return {};
  if (fam === fonts.bold) return { fontFamily: fonts.bold, fontWeight: 'normal' };
  const f = w >= 700 ? fonts.bold : w >= 600 ? fonts.semibold : w >= 500 ? fonts.medium : fonts.regular;
  return { fontFamily: f, fontWeight: 'normal' };
}

export const radius = { sm: 10, md: 16, lg: 20, pill: 999 };

/** 그림자 없이 평평하게 */
export const shadow = Platform.select({ default: {} as object });
