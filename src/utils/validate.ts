/** 로그인 아이디·계정 ID 공통 규칙 (서버 Security.identifier와 같다): 영문 소문자, 숫자, _ . 3~32자, 처음과 끝은 영문·숫자 */
export const ID_RE = /^(?!.*\.\.)[a-z0-9][a-z0-9_.]{1,30}[a-z0-9]$/;
export const ID_RULE = '영문 소문자, 숫자, _ . 만 사용해 3~32자로 입력해 주세요. 처음과 끝은 영문이나 숫자여야 해요.';
/** 비밀번호 길이 (서버 Security.password와 같다) */
export const PASSWORD_MIN = 12;
export const PASSWORD_MAX = 128;
export const normalizeId = (s: string) => s.trim().toLowerCase().replace(/^@/, '');

/** 비밀번호 길이 검사. 문제가 없으면 빈 문자열 */
export function passwordError(password: string) {
  const length = [...password].length;
  return length < PASSWORD_MIN || length > PASSWORD_MAX ? `비밀번호는 ${PASSWORD_MIN}자 이상 ${PASSWORD_MAX}자 이하여야 해요.` : '';
}
