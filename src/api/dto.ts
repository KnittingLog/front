/**
 * 백엔드(back/packages/api/src/structures) 응답·요청 형태.
 * 서버는 snake_case를 쓰고, 화면에서 쓰는 형태(src/types.ts)로는 store에서 바꾼다.
 */

export type Visibility = 'public' | 'friends' | 'private';
export type WorkspaceStatus = 'active' | 'paused' | 'done';
export type RequestStatus = 'pending' | 'accepted' | 'rejected' | 'cancelled';
export type ReasonCode = 'spam' | 'abuse' | 'inappropriate' | 'privacy' | 'other';
/** 기록 반응으로 허용된 코드 (RecordProvider.react) */
export type EmojiCode = 'like' | 'heart' | 'clap' | 'celebrate' | 'wow';

export interface User {
  id: string;
  handle: string;
  nickname: string;
  biography: string | null;
  profile_photo_object_id?: string | null;
  visibility: Visibility;
}

export interface Session {
  user: User;
  access_token: string;
  refresh_token: string;
}

export interface RegistrationSession extends Session {
  /** 비밀번호를 잊었을 때 쓰는 복구 코드. 가입 때 한 번만 내려온다 */
  recovery_code: string;
}

export interface Registration {
  login_id: string;
  handle: string;
  nickname: string;
  password: string;
  policy_document_ids: string[];
}

export interface Recovery {
  login_id: string;
  recovery_code: string;
  password: string;
}

export interface RecoveryCode {
  recovery_code: string;
}

export interface WithdrawInput {
  /** 프로젝트마다 후임 방장 한 명. 멤버가 없는 내 프로젝트는 종료되므로 넣지 않는다 */
  successors: { project_id: string; successor_user_id: string }[];
}

export interface PolicyDocument {
  id: string;
  code: string;
  version: string;
  title: string;
  body: string;
  language: string;
  effective_at: string;
  requires_reconsent: boolean;
}

export interface AccountUpdate {
  handle?: string;
  nickname?: string;
  biography?: string | null;
  visibility?: Visibility;
}

export interface Statistics {
  total_duration_seconds: number;
}

export interface Project {
  id: string;
  owner_user_id: string;
  name: string;
  cover_photo_object_id: string | null;
}

export interface ProjectMembership {
  id: string;
  project_id: string;
  user_id: string;
  left_at: string | null;
}

export interface Workspace {
  id: string;
  project_id: string;
  owner_user_id: string;
  status: WorkspaceStatus;
  yarn_notes: string | null;
  needle_notes: string | null;
  ended_at: string | null;
  /** 작업 공간이 바뀔 때마다 1씩 오른다. 카운터·타이머 명령의 expected_version으로 보낸다 */
  version: number;
}

export interface Invitation {
  id: string;
  project_id: string;
  recipient_id: string;
  status: RequestStatus;
}

/** 나가기·추방 결과: 작업 공간이 새 개인 프로젝트(to_project_id)로 옮겨진다 */
export interface Transfer {
  id: string;
  workspace_id: string;
  from_project_id: string;
  to_project_id: string;
  workspace_version: number;
}

export interface Counter {
  id: string;
  workspace_id: string;
  name: string;
  value: number;
  target_value: number | null;
  is_visible: boolean;
  sort_order: number;
  version: number;
}

export interface Timer {
  id: string;
  workspace_id: string;
  owner_user_id: string;
  status: 'running' | 'paused' | 'stopped';
  started_at: string | null;
  accumulated_seconds: number;
  version: number;
}

export interface KnitRecord {
  id: string;
  workspace_id: string;
  author_id: string;
  author_name: string;
  source: 'manual' | 'timer';
  body: string | null;
  duration_seconds: number;
  recorded_at: string;
  /** 기록에 붙인 사진 한 장의 저장 객체 id */
  photo_object_id?: string | null;
}

export interface RecordComment {
  id: string;
  record_id: string;
  author_id: string;
  author_name: string;
  body: string;
}

export interface RecordReaction {
  id: string;
  record_id: string;
  user_id: string;
  emoji_code: EmojiCode;
}

export interface FriendRequest {
  id: string;
  sender_id: string;
  recipient_id: string;
  status: RequestStatus;
}

export interface ReportInput {
  reason_code: ReasonCode;
  detail?: string | null;
  target_user_id?: string;
  block_target?: boolean;
}

/** 낙관적 잠금이 걸린 명령의 공통 입력 */
export interface Command {
  operation_id: string;
  expected_version: number;
}

// ── 신고 운영 (ReportOperatorController) ──

export type ReportStatus = 'received' | 'reviewing' | 'closed';

export interface ReportAction {
  id: string;
  report_id: string;
  actor_user_id: string;
  /** block은 신고자가 신고하면서 함께 차단한 기록 */
  action_code: 'review' | 'close' | 'block';
  reason: string;
  result: { status: ReportStatus; blocked_id?: string };
}

export interface ReportDetail {
  id: string;
  reporter_id: string;
  target_user_id: string;
  reason_code: ReasonCode;
  detail: string | null;
  status: ReportStatus;
  /** 신고한 사용자의 현재 계정. 탈퇴했으면 null */
  reporter: { handle: string | null; nickname: string | null } | null;
  created_at: string;
  /** 신고 당시 상대 프로필 (이후 바뀌어도 그대로) */
  target_snapshot: { handle?: string | null; nickname?: string | null; biography?: string | null; source_updated_at: string };
  actions: ReportAction[];
}

export interface ReportActionInput {
  operation_id: string;
  action_code: 'review' | 'close';
  reason: string;
  /** 다른 운영자가 먼저 바꿨으면 409 REPORT_STATE */
  expected_status?: ReportStatus;
}
