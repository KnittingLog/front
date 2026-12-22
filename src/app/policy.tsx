import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { server } from '../api';
import type { dto } from '../api';
import { Chip, IconButton } from '../components/ui';
import { colors } from '../theme';
import { Text } from '../components/Text';
import { sortPolicies } from '../utils/format';

type DocKey = 'terms' | 'privacy' | 'community';

/** 정책 문서 초안. 서버에 등록된 문서를 받지 못했을 때만 보여 준다. */
const DOCS: Record<DocKey, { title: string; sections: { h: string; p: string }[] }> = {
  terms: {
    title: '이용약관',
    sections: [
      { h: '제1조 (목적)', p: '이 약관은 뜨개로그(이하 "서비스")를 이용하는 데 필요한 회원과 서비스 사이의 권리·의무와 책임을 정합니다.' },
      { h: '제2조 (계정)', p: '만 14세 이상만 가입할 수 있어요. 회원은 아이디와 비밀번호로 계정을 만들며, 계정 정보를 안전하게 관리할 책임은 회원에게 있습니다. 타인을 사칭하거나 타인의 계정을 사용해서는 안 됩니다.' },
      { h: '제3조 (게시물)', p: '회원이 작성한 기록·댓글의 권리는 회원에게 있습니다. 회원은 서비스 안에서 이를 표시·공유하는 데 필요한 범위에서 서비스가 이용하는 것에 동의합니다.' },
      { h: '제4조 (이용 제한)', p: '커뮤니티 가이드를 위반한 게시물은 숨김·삭제될 수 있으며, 반복되거나 심각한 위반은 계정 이용이 제한될 수 있습니다.' },
      { h: '제5조 (탈퇴)', p: '회원은 언제든 탈퇴할 수 있어요. 탈퇴하면 프로필과 로그인 정보가 바로 지워지고 계정은 되살릴 수 없어요. 친구와 함께 한 프로젝트의 기록·댓글은 "탈퇴한 사용자" 이름으로 남아요.' },
    ],
  },
  privacy: {
    title: '개인정보처리방침',
    sections: [
      { h: '수집하는 정보', p: '아이디, 닉네임, 비밀번호(암호화 저장), 한 줄 소개, 사용자가 올린 사진·기록·댓글, 친구 관계 정보.' },
      { h: '이용 목적', p: '회원 식별과 로그인, 뜨개 기록 저장과 공유, 친구·프로젝트 초대, 신고 처리와 서비스 안전 유지.' },
      { h: '공개 범위', p: '닉네임, 계정 ID, 소개는 다른 사용자가 볼 수 있고, 프로필의 기록 목록은 친구만 볼 수 있습니다. 함께 하는 프로젝트 안의 기록은 프로젝트 멤버에게 보입니다.' },
      { h: '보관 기간', p: '탈퇴할 때까지 보관합니다. 직접 삭제한 게시물은 30일, 신고 처리 기록은 처리 후 180일 동안 보관한 뒤 파기합니다.' },
      { h: '문의', p: '개인정보 관련 문의는 앱 내 문의 창구로 보내 주세요.' },
    ],
  },
  community: {
    title: '커뮤니티 가이드',
    sections: [
      { h: '서로 존중해요', p: '욕설, 비하, 괴롭힘, 혐오 표현은 허용되지 않습니다. 실력과 속도는 사람마다 달라요.' },
      { h: '내 작품만 올려요', p: '다른 사람의 사진이나 도안을 허락 없이 올리지 마세요. 도안 출처는 밝혀 주세요.' },
      { h: '광고·스팸 금지', p: '허가되지 않은 판매 홍보, 반복 게시, 외부 링크 유도는 삭제될 수 있습니다.' },
      { h: '신고와 차단', p: '불편한 사용자는 프로필 메뉴에서 신고하거나 차단할 수 있어요. 차단하면 서로의 프로필·기록이 보이지 않고 친구 관계와 초대가 끊어집니다. 접수된 신고는 운영 정책에 따라 검토합니다.' },
    ],
  },
};

export default function PolicyScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ doc?: DocKey }>();
  const [doc, setDoc] = useState<DocKey>(params.doc && params.doc in DOCS ? params.doc : 'terms');
  const current = DOCS[doc];
  /** 서버에 등록된 현재 정책 문서 (가입할 때 동의하는 문서) */
  const [serverDocs, setServerDocs] = useState<dto.PolicyDocument[]>([]);
  const [code, setCode] = useState<string | undefined>(params.doc);

  useEffect(() => {
    let active = true;
    server
      .policyDocuments()
      .then((docs) => active && setServerDocs(sortPolicies(docs)))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  const serverDoc = serverDocs.find((d) => d.code === code) ?? serverDocs[0];

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <IconButton name="chevron-back" size={26} onPress={() => router.back()} />
        <Text style={styles.headerTitle}>약관 및 정책</Text>
        <View style={{ width: 34 }} />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 40 }}>
        {serverDoc ? (
          <>
            <View style={styles.chips}>
              {serverDocs.map((d) => (
                <Chip key={d.id} label={d.title} active={serverDoc.id === d.id} onPress={() => setCode(d.code)} />
              ))}
            </View>
            <Text style={styles.title}>{serverDoc.title}</Text>
            <Text style={styles.p}>{serverDoc.body}</Text>
          </>
        ) : (
          <>
            <View style={styles.chips}>
              {(Object.keys(DOCS) as DocKey[]).map((k) => (
                <Chip key={k} label={DOCS[k].title} active={doc === k} onPress={() => setDoc(k)} />
              ))}
            </View>
            <Text style={styles.draft}>초안 문서예요. 서비스 출시 전에 법률 검토를 거쳐 확정해야 해요.</Text>
            <Text style={styles.title}>{current.title}</Text>
            {current.sections.map((s) => (
              <View key={s.h} style={{ marginBottom: 18 }}>
                <Text style={styles.h}>{s.h}</Text>
                <Text style={styles.p}>{s.p}</Text>
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingBottom: 6 },
  headerTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10, marginBottom: 14 },
  draft: {
    fontSize: 12,
    color: colors.primaryDark,
    backgroundColor: colors.primarySoft,
    padding: 10,
    borderRadius: 10,
    marginBottom: 18,
    overflow: 'hidden',
  },
  title: { fontSize: 20, fontWeight: '700', color: colors.text, marginBottom: 16 },
  h: { fontSize: 15, fontWeight: '700', color: colors.text, marginBottom: 6 },
  p: { fontSize: 14, lineHeight: 22, color: colors.text },
});
