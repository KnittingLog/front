import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar, Button, EmptyState, IconButton } from '../../components/ui';
import { membersOf, useStore } from '../../store/AppStore';
import { colors, fonts, shadow } from '../../theme';
import { KnitLog, Project } from '../../types';
import { showAlert } from '../../utils/alert';
import { clockTime, duration, fullDate, relative } from '../../utils/format';

/** 프로젝트 앨범: 한 프로젝트의 기록을 사진 + 작업 일자·시간 + 문구 + 댓글로 모아 본다 */
export default function AlbumScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { state, actions } = useStore();
  const [loaded, setLoaded] = useState(false);
  const project = state.projects.find((p) => p.id === id);

  // 멤버 전원의 기록을 서버에서 받아 온다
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
          emoji="🧶"
          title={loaded ? '앨범을 찾을 수 없어요' : '불러오는 중…'}
          desc={loaded ? '삭제됐거나 참여하지 않은 프로젝트예요.' : undefined}
        />
        <Button title="돌아가기" variant="outline" onPress={() => router.back()} style={{ alignSelf: 'center' }} />
      </View>
    );
  }

  const shared = membersOf(state, project.id).length > 1;
  const logs = state.logs
    .filter((l) => l.projectId === project.id && !state.hiddenIds.includes(l.authorId))
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt));

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <IconButton name="chevron-back" size={24} color={colors.text} onPress={() => router.back()} />
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {project.title}
          </Text>
          <Text style={styles.headerSub}>기록 {logs.length}개</Text>
        </View>
        <Pressable onPress={() => router.push(`/project/${project.id}`)} hitSlop={8} style={styles.headerLink}>
          <Text style={styles.headerLinkText}>프로젝트</Text>
          <Ionicons name="chevron-forward" size={14} color={colors.primary} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 40 }]} keyboardShouldPersistTaps="handled">
        {logs.length === 0 ? (
          <EmptyState
            emoji="📷"
            title={loaded ? '아직 기록이 없어요' : '불러오는 중…'}
            desc={loaded ? '프로젝트에서 작업을 기록하면 앨범에 모여요.' : undefined}
          />
        ) : (
          logs.map((log) => <AlbumPage key={log.id} log={log} project={project} showAuthor={shared} />)
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** 앨범 한 장: 사진, 작업 일자·시간, 기록 문구, 댓글 */
function AlbumPage({ log, project, showAuthor }: { log: KnitLog; project: Project; showAuthor: boolean }) {
  const { state, actions } = useStore();
  const [draft, setDraft] = useState('');
  const author = state.users[log.authorId];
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
    <View style={styles.page}>
      {/* 기록별 사진이 아직 없어 프로젝트 대표 사진을 보여 준다 */}
      <View style={styles.photo}>
        {project.coverUri ? (
          <Image source={{ uri: project.coverUri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
        ) : (
          <Text style={{ fontSize: 56 }}>🧶</Text>
        )}
      </View>

      <View style={styles.pageBody}>
        {showAuthor && (
          <View style={styles.author}>
            <Avatar user={author} size={20} />
            <Text style={styles.authorName}>{log.authorId === state.meId ? '나' : author?.name}</Text>
          </View>
        )}
        <Text style={styles.date}>{fullDate(log.startedAt)}</Text>
        <Text style={styles.meta}>
          {clockTime(log.startedAt)} · {duration(log.durationSec)}
        </Text>
        {!!log.text && <Text style={styles.text}>{log.text}</Text>}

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

        <View style={styles.comments}>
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
                <Avatar user={who} size={22} />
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
            <Avatar user={me} size={22} />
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
      </View>
    </View>
  );
}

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
    backgroundColor: colors.bg,
  },
  headerTitle: { fontSize: 20, fontWeight: '700', color: colors.text, fontFamily: fonts.serif },
  headerSub: { fontSize: 12, color: colors.textSub, fontFamily: fonts.mono, marginTop: 2 },
  headerLink: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingHorizontal: 4 },
  headerLinkText: { fontSize: 13, fontWeight: '700', color: colors.primary },
  list: { padding: 20, gap: 24, width: '100%', maxWidth: 640, alignSelf: 'center' },
  page: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    ...shadow,
  },
  photo: {
    width: '100%',
    aspectRatio: 4 / 3,
    backgroundColor: colors.chipBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageBody: { padding: 16 },
  author: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  authorName: { fontSize: 13, fontWeight: '700', color: colors.textSub },
  date: { fontFamily: fonts.mono, fontSize: 15, fontWeight: '700', color: colors.primary },
  meta: { fontFamily: fonts.mono, fontSize: 12, color: colors.textSub, marginTop: 2 },
  text: { fontSize: 15, lineHeight: 23, color: colors.text, marginTop: 10 },
  reactions: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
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
  comments: { marginTop: 14, paddingTop: 12, gap: 10, borderTopWidth: 1, borderTopColor: colors.border },
  comment: { flexDirection: 'row', gap: 8 },
  commentText: { fontSize: 14, lineHeight: 20, color: colors.text },
  commentTime: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: {
    flex: 1,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    fontSize: 14,
    color: colors.text,
  },
});
