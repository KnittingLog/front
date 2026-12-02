import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar, Button, EmptyState, IconButton } from '../../components/ui';
import { membersOf, useStore } from '../../store/AppStore';
import { colors, fonts } from '../../theme';
import { KnitLog, Project } from '../../types';
import { showAlert } from '../../utils/alert';
import { clockTime, duration, fullDate, relative } from '../../utils/format';

/** 프로젝트 앨범: 기록을 한 장씩 사진·작업 일자·시간·문구·댓글로 보고, 양옆 화살표로 넘긴다 */
export default function AlbumScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { state, actions } = useStore();
  const [loaded, setLoaded] = useState(false);
  const [index, setIndex] = useState(0);
  const project = state.projects.find((p) => p.id === id);

  // 멤버 전원의 기록을 서버에서 받아 온다
  useEffect(() => {
    let active = true;
    actions.loadProject(id).finally(() => active && setLoaded(true));
    return () => {
      active = false;
    };
  }, [id, actions]);

  // 앨범은 처음 기록부터 시간 순서대로 넘긴다
  const logs = state.logs
    .filter((l) => l.projectId === id && !state.hiddenIds.includes(l.authorId))
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  const total = logs.length;
  const page = Math.min(index, Math.max(total - 1, 0));
  const prev = () => setIndex(Math.max(page - 1, 0));
  const next = () => setIndex(Math.min(page + 1, total - 1));

  // 웹에서는 키보드 ← → 로도 넘긴다
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement | null)?.tagName === 'INPUT') return;
      if (e.key === 'ArrowLeft') setIndex((i) => Math.max(Math.min(i, total - 1) - 1, 0));
      if (e.key === 'ArrowRight') setIndex((i) => Math.min(i + 1, total - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [total]);

  if (!project) {
    return (
      <View style={[styles.flex, { paddingTop: insets.top + 40 }]}>
        <EmptyState
          emoji="🧶"
          title={loaded ? '앨범을 찾을 수 없어요' : '불러오는 중…'}
          desc={loaded ? '삭제됐거나 참여하지 않은 프로젝트예요.' : undefined}
        />
        <Button title="돌아가기" variant="outline" onPress={() => router.back()} style={{ alignSelf: 'center' }} />
      </View>
    );
  }

  const shared = membersOf(state, project.id).length > 1;
  const log = logs[page];

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <IconButton name="chevron-back" size={24} color={colors.text} onPress={() => router.back()} />
        <Text style={styles.headerTitle} numberOfLines={1}>
          {project.title}
        </Text>
        <Pressable onPress={() => router.push(`/project/${project.id}`)} hitSlop={8} style={styles.headerLink}>
          <Text style={styles.headerLinkText}>프로젝트</Text>
          <Ionicons name="chevron-forward" size={14} color={colors.primary} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]} keyboardShouldPersistTaps="handled">
        {!log ? (
          <EmptyState
            emoji="📷"
            title={loaded ? '아직 기록이 없어요' : '불러오는 중…'}
            desc={loaded ? '프로젝트에서 작업을 기록하면 앨범에 한 장씩 모여요.' : undefined}
          />
        ) : (
          <>
            <View style={styles.spread}>
              <Arrow dir="back" disabled={page === 0} onPress={prev} />
              <AlbumPage log={log} project={project} showAuthor={shared} />
              <Arrow dir="forward" disabled={page >= total - 1} onPress={next} />
            </View>

            <Text style={styles.pageNo}>
              {page + 1} / {total}
            </Text>

            <Comments log={log} />
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Arrow({ dir, disabled, onPress }: { dir: 'back' | 'forward'; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel={dir === 'back' ? '이전 기록' : '다음 기록'}
      style={({ pressed }) => [styles.arrow, disabled && styles.arrowDisabled, pressed && { opacity: 0.7 }]}
    >
      <Ionicons name={dir === 'back' ? 'chevron-back' : 'chevron-forward'} size={22} color={disabled ? colors.textMuted : colors.primary} />
    </Pressable>
  );
}

/** 앨범 한 장: 사진을 끼운 종이 위에 작업 일자·시간과 기록한 문구 */
function AlbumPage({ log, project, showAuthor }: { log: KnitLog; project: Project; showAuthor: boolean }) {
  const { state } = useStore();
  const author = state.users[log.authorId];

  return (
    <View style={styles.paper}>
      {/* 기록별 사진이 아직 없어 프로젝트 대표 사진을 끼운다 */}
      <View style={styles.photoFrame}>
        <View style={styles.photo}>
          {project.coverUri ? (
            <Image source={{ uri: project.coverUri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
          ) : (
            <Text style={{ fontSize: 56 }}>🧶</Text>
          )}
        </View>
        <View style={[styles.corner, styles.cornerTL]} />
        <View style={[styles.corner, styles.cornerTR]} />
        <View style={[styles.corner, styles.cornerBL]} />
        <View style={[styles.corner, styles.cornerBR]} />
      </View>

      <View style={styles.caption}>
        <Text style={styles.date}>{fullDate(log.startedAt)}</Text>
        <Text style={styles.meta}>
          {clockTime(log.startedAt)} · {duration(log.durationSec)}
        </Text>
        {showAuthor && (
          <View style={styles.author}>
            <Avatar user={author} size={18} />
            <Text style={styles.authorName}>{log.authorId === state.meId ? '나' : author?.name}</Text>
          </View>
        )}
        <Text style={[styles.text, !log.text && styles.textEmpty]}>{log.text || '남긴 문구가 없어요'}</Text>

        {log.reactions.length > 0 && (
          <View style={styles.reactions}>
            {log.reactions.map((r) => (
              <View key={r.emoji} style={styles.reaction}>
                <Text style={{ fontSize: 13 }}>{r.emoji}</Text>
                <Text style={styles.reactionCount}>{r.userIds.length}</Text>
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}

/** 지금 펼친 기록의 댓글 */
function Comments({ log }: { log: KnitLog }) {
  const { state, actions } = useStore();
  const [draft, setDraft] = useState('');
  const me = state.users[state.meId];
  const comments = log.comments.filter((c) => !state.hiddenIds.includes(c.authorId));

  // 댓글·반응은 기록마다 따로 받아 온다
  useEffect(() => {
    actions.loadLogSocial(log.id);
  }, [actions, log.id]);

  const submit = () => {
    const text = draft.trim();
    if (!text) return;
    actions.addComment(log.id, text);
    setDraft('');
  };

  return (
    <View style={styles.comments}>
      <Text style={styles.commentsTitle}>
        댓글 <Text style={{ color: colors.primary }}>{comments.length}</Text>
      </Text>
      {comments.map((c) => {
        const who = state.users[c.authorId];
        return (
          <Pressable
            key={c.id}
            style={styles.comment}
            onLongPress={() =>
              c.authorId === state.meId &&
              showAlert('댓글 삭제', '이 댓글을 삭제할까요?', [
                { text: '취소', style: 'cancel' },
                { text: '삭제', style: 'destructive', onPress: () => actions.deleteComment(log.id, c.id) },
              ])
            }
          >
            <Avatar user={who} size={24} />
            <View style={{ flex: 1 }}>
              <Text style={styles.commentText}>
                <Text style={{ fontWeight: '700' }}>{who?.name} </Text>
                {c.text}
              </Text>
              {!!c.createdAt && <Text style={styles.commentTime}>{relative(c.createdAt)}</Text>}
            </View>
          </Pressable>
        );
      })}
      <View style={styles.inputRow}>
        <Avatar user={me} size={24} />
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder="댓글 달기..."
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          returnKeyType="send"
          onSubmitEditing={submit}
        />
        <IconButton name="send-outline" size={18} color={draft.trim() ? colors.primary : colors.textMuted} onPress={submit} />
      </View>
    </View>
  );
}

const paperShadow = Platform.select({
  ios: { shadowColor: '#6B4B38', shadowOpacity: 0.14, shadowRadius: 14, shadowOffset: { width: 0, height: 6 } },
  android: { elevation: 4 },
  default: { boxShadow: '0 6px 18px rgba(107, 75, 56, 0.14)' },
});

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: { flex: 1, fontSize: 20, fontWeight: '700', color: colors.text, fontFamily: fonts.serif },
  headerLink: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingHorizontal: 4 },
  headerLinkText: { fontSize: 13, fontWeight: '700', color: colors.primary },
  content: { paddingHorizontal: 8, paddingTop: 24, width: '100%', maxWidth: 640, alignSelf: 'center' },

  spread: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  arrow: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  arrowDisabled: { backgroundColor: 'transparent', borderColor: 'transparent' },

  // 앨범 속지: 크림색 종이 + 사진 모서리 끼움
  paper: {
    flex: 1,
    backgroundColor: '#FFFDF8',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#EFE6D8',
    padding: 14,
    paddingBottom: 18,
    ...paperShadow,
  },
  photoFrame: { padding: 8, backgroundColor: '#fff', borderWidth: 1, borderColor: '#EFE6D8' },
  photo: { width: '100%', aspectRatio: 1, backgroundColor: colors.chipBg, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  corner: { position: 'absolute', width: 18, height: 18, backgroundColor: colors.primaryMuted, opacity: 0.85 },
  cornerTL: { top: -3, left: -3, transform: [{ rotate: '-45deg' }, { translateY: -6 }] },
  cornerTR: { top: -3, right: -3, transform: [{ rotate: '45deg' }, { translateY: -6 }] },
  cornerBL: { bottom: -3, left: -3, transform: [{ rotate: '45deg' }, { translateY: 6 }] },
  cornerBR: { bottom: -3, right: -3, transform: [{ rotate: '-45deg' }, { translateY: 6 }] },

  caption: { paddingTop: 16, paddingHorizontal: 4, alignItems: 'center' },
  date: { fontFamily: fonts.mono, fontSize: 15, fontWeight: '700', color: colors.primary },
  meta: { fontFamily: fonts.mono, fontSize: 12, color: colors.textSub, marginTop: 3 },
  author: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 8 },
  authorName: { fontSize: 12, fontWeight: '700', color: colors.textSub },
  text: { fontSize: 16, lineHeight: 25, color: colors.text, marginTop: 12, textAlign: 'center', fontFamily: fonts.serif },
  textEmpty: { color: colors.textMuted, fontSize: 14 },
  reactions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6, marginTop: 12 },
  reaction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: colors.chipBg,
  },
  reactionCount: { fontSize: 12, color: colors.textSub, fontWeight: '600' },

  pageNo: { marginTop: 16, textAlign: 'center', fontFamily: fonts.mono, fontSize: 13, color: colors.textSub, letterSpacing: 1 },

  comments: { marginTop: 24, marginHorizontal: 12, paddingTop: 16, gap: 12, borderTopWidth: 1, borderTopColor: colors.border },
  commentsTitle: { fontSize: 14, fontWeight: '700', color: colors.text },
  comment: { flexDirection: 'row', gap: 8 },
  commentText: { fontSize: 14, lineHeight: 20, color: colors.text },
  commentTime: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    fontSize: 14,
    color: colors.text,
  },
});
