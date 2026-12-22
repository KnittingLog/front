import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LogEditor } from '../../components/LogEditor';
import { Text, TextInput } from '../../components/Text';
import { ActionMenu, Avatar, Button, EmptyState, IconButton } from '../../components/ui';
import { LogInput, REACTIONS, useStore } from '../../store/AppStore';
import { colors, fonts } from '../../theme';
import { showAlert } from '../../utils/alert';
import { ampm, monthDay } from '../../utils/date';
import { hoursMinutes, relative } from '../../utils/format';

/** 서버가 허용하는 반응만 고를 수 있다 */
const EMOJIS = REACTIONS.map((r) => r.emoji);

/** 기록 상세: 사진을 크게 보고, 반응과 댓글을 단다 */
export default function RecordScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { state, actions } = useStore();
  const log = state.logs.find((l) => l.id === id);
  const [draft, setDraft] = useState('');
  const [picker, setPicker] = useState(false);
  const [menu, setMenu] = useState(false);
  const [editing, setEditing] = useState(false);
  const [zoom, setZoom] = useState(false);

  // 반응·댓글은 같은 프로젝트 멤버만 볼 수 있다 (프로필에서 본 남의 기록은 내용만 보인다)
  const social = !!log?.projectId;
  useEffect(() => {
    if (social) actions.loadLogSocial(id);
  }, [actions, id, social]);

  if (!log) {
    return (
      <View style={[styles.flex, { paddingTop: insets.top + 40 }]}>
        <EmptyState title="기록을 찾을 수 없어요" desc="삭제됐거나 볼 수 없는 기록이에요." />
        <Button title="돌아가기" variant="outline" onPress={() => router.back()} style={{ alignSelf: 'center' }} />
      </View>
    );
  }

  const mine = log.authorId === state.meId;
  const author = state.users[log.authorId];
  const project = state.projects.find((p) => p.id === log.projectId);
  const comments = log.comments.filter((c) => !state.hiddenIds.includes(c.authorId));

  const submit = () => {
    const text = draft.trim();
    if (!text) return;
    actions.addComment(log.id, text);
    setDraft('');
  };

  const confirmDelete = () =>
    showAlert('기록 삭제', '이 기록을 삭제할까요? 되돌릴 수 없어요.', [
      { text: '취소', style: 'cancel' },
      {
        text: '삭제',
        style: 'destructive',
        onPress: async () => {
          await actions.deleteLog(log.id);
          router.back();
        },
      },
    ]);

  const save = async (input: LogInput) => {
    if (await actions.updateLog(log.id, input)) setEditing(false);
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <IconButton name="chevron-back" size={24} onPress={() => router.back()} accessibilityLabel="뒤로" />
        <View style={{ flex: 1, marginLeft: 4 }}>
          <Text style={styles.headerTitle}>기록</Text>
          {!!project && (
            <Text style={styles.headerSub} numberOfLines={1}>
              {project.title}
            </Text>
          )}
        </View>
        {mine && <IconButton name="ellipsis-horizontal" size={20} onPress={() => setMenu(true)} accessibilityLabel="기록 메뉴" />}
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.author}>
          <Avatar user={author} size={36} />
          <View>
            <Text style={styles.authorName}>{mine ? '나' : author?.name}</Text>
            <Text style={styles.when}>
              {monthDay(log.startedAt)} {ampm(log.startedAt)} · <Text style={styles.mono}>{hoursMinutes(log.durationSec)}</Text>
            </Text>
          </View>
        </View>

        {!!log.photoObjectId && (
          <Pressable onPress={() => log.photoUri && setZoom(true)} accessibilityLabel="사진 크게 보기" style={styles.photo}>
            {log.photoUri && <Image source={{ uri: log.photoUri }} style={StyleSheet.absoluteFill} resizeMode="cover" />}
            <View style={styles.zoomIcon}>
              <Ionicons name="expand-outline" size={16} color="#fff" />
            </View>
          </Pressable>
        )}

        {!!log.text && <Text style={styles.text}>{log.text}</Text>}

        {social && (
          <>
            <View style={styles.reactions}>
              {log.reactions.map((r) => {
                const on = r.userIds.includes(state.meId);
                return (
                  <Pressable
                    key={r.emoji}
                    onPress={() => actions.toggleReaction(log.id, r.emoji)}
                    onLongPress={() => showAlert(r.emoji, r.userIds.map((u) => state.users[u]?.name ?? '알 수 없음').join(', '))}
                    style={[styles.reaction, on && styles.reactionOn]}
                    accessibilityLabel={`${r.emoji} ${r.userIds.length}명`}
                  >
                    <Text style={{ fontSize: 14 }}>{r.emoji}</Text>
                    <Text style={[styles.reactionCount, on && { color: '#C4361D' }]}>{r.userIds.length}</Text>
                  </Pressable>
                );
              })}
              <Pressable onPress={() => setPicker((v) => !v)} style={styles.addReaction} accessibilityLabel="반응 남기기">
                <Ionicons name="happy-outline" size={18} color={colors.textSub} />
              </Pressable>
            </View>
            {picker && (
              <View style={styles.picker}>
                {EMOJIS.map((e) => (
                  <Pressable
                    key={e}
                    onPress={() => {
                      actions.toggleReaction(log.id, e);
                      setPicker(false);
                    }}
                    style={styles.pickerItem}
                    accessibilityLabel={`${e} 반응`}
                  >
                    <Text style={{ fontSize: 22 }}>{e}</Text>
                  </Pressable>
                ))}
              </View>
            )}

            <View style={styles.comments}>
              <Text style={styles.commentsTitle}>댓글 {comments.length}</Text>
              {comments.length === 0 && <Text style={styles.noComment}>첫 댓글을 남겨 보세요.</Text>}
              {comments.map((c) => {
                const u = state.users[c.authorId];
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
                    <Avatar user={u} size={32} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.commentHead}>
                        <Text style={{ fontWeight: '700' }}>{c.authorId === state.meId ? '나' : u?.name}</Text>
                        {!!c.createdAt && <Text style={styles.commentTime}> {relative(c.createdAt)}</Text>}
                      </Text>
                      <Text style={styles.commentText}>{c.text}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}
      </ScrollView>

      {social && (
        <View style={[styles.inputBar, { paddingBottom: Math.max(insets.bottom, 10) + 6 }]}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="댓글 달기…"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
            returnKeyType="send"
            onSubmitEditing={submit}
            accessibilityLabel="댓글"
          />
          <Pressable
            onPress={submit}
            disabled={!draft.trim()}
            style={[styles.send, !draft.trim() && { opacity: 0.4 }]}
            accessibilityLabel="댓글 보내기"
          >
            <Ionicons name="arrow-forward" size={18} color="#fff" />
          </Pressable>
        </View>
      )}

      <Modal visible={zoom} transparent animationType="fade" onRequestClose={() => setZoom(false)}>
        <Pressable style={styles.zoom} onPress={() => setZoom(false)} accessibilityLabel="사진 닫기">
          {log.photoUri && <Image source={{ uri: log.photoUri }} style={styles.zoomImage} resizeMode="contain" />}
        </Pressable>
      </Modal>

      <ActionMenu
        visible={menu}
        onClose={() => setMenu(false)}
        items={[
          { label: '수정', icon: 'create-outline', onPress: () => setEditing(true) },
          { label: '삭제', icon: 'trash-outline', destructive: true, onPress: confirmDelete },
        ]}
      />
      {editing && <LogEditor mode={{ kind: 'edit', log }} onClose={() => setEditing(false)} onSave={save} />}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingBottom: 8 },
  headerTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  headerSub: { fontSize: 12, color: colors.textSub, marginTop: 1 },
  content: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 30, gap: 14 },
  author: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  authorName: { fontSize: 14, fontWeight: '700', color: colors.text },
  when: { fontSize: 12, color: colors.textSub, marginTop: 1 },
  mono: { fontFamily: fonts.mono },
  photo: { width: '100%', aspectRatio: 1.4, borderRadius: 16, overflow: 'hidden', backgroundColor: colors.primarySoft },
  zoomIcon: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(31, 42, 68, 0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { fontSize: 16, lineHeight: 25, color: colors.text },
  reactions: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  reaction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 34,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  reactionOn: { backgroundColor: colors.accentSoft, borderColor: '#F6C5BA' },
  reactionCount: { fontSize: 13, fontFamily: fonts.mono, color: colors.text },
  addReaction: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  picker: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    backgroundColor: colors.surface,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 6,
    marginTop: -6,
  },
  pickerItem: { padding: 8 },
  comments: { borderTopWidth: 1, borderColor: colors.border, paddingTop: 14, gap: 14 },
  commentsTitle: { fontSize: 13, fontWeight: '700', color: colors.text },
  noComment: { fontSize: 13, color: colors.textSub },
  comment: { flexDirection: 'row', gap: 10 },
  commentHead: { fontSize: 13, color: colors.text },
  commentTime: { fontSize: 12, color: colors.textSub },
  commentText: { fontSize: 14, lineHeight: 21, color: colors.text, marginTop: 2 },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 10,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  input: { flex: 1, height: 44, borderRadius: 12, backgroundColor: colors.bg, paddingHorizontal: 14, fontSize: 14, color: colors.text },
  send: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  zoom: { flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', alignItems: 'center', justifyContent: 'center' },
  zoomImage: { width: '100%', height: '80%' },
});
