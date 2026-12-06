export type Gender = 'MALE' | 'FEMALE' | 'UNSPECIFIED';
export type RegistrableGender = 'MALE' | 'FEMALE';
export type GenderPolicy = 'ANY' | 'MALE_ONLY' | 'FEMALE_ONLY';
export type PlayType = 'SINGLES' | 'DOUBLES';
export type SessionStatus = 'OPEN' | 'CANCELLED';
export type DisplayStatus = 'CANCELLED' | 'ENDED' | 'STARTED' | 'FULL' | 'AVAILABLE';
export type ParticipationStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED';
export type MatchingStatus = 'ACTIVE' | 'CLOSED';
export type EffectiveStatus = 'ACTIVE' | 'CLOSED' | 'EXPIRED';
export type CloseReason = 'REPLACED' | 'CONFIRMED' | 'CANCELLED';
export type DecisionType = 'APPROVE' | 'REJECT';

export type SkillLevel =
  | 'NEWBIE'
  | 'Y_MINUS'
  | 'Y'
  | 'Y_PLUS'
  | 'TBY_MINUS'
  | 'TBY'
  | 'TBY_PLUS'
  | 'TB_MINUS'
  | 'TB'
  | 'TB_PLUS'
  | 'TBK_MINUS'
  | 'TBK'
  | 'TBK_PLUS'
  | 'K_MINUS'
  | 'K'
  | 'K_PLUS'
  | 'T_MINUS'
  | 'T'
  | 'T_PLUS';

export interface RegisterRequest {
  email: string;
  password: string;
  display_name: string;
  skill_level: SkillLevel;
  gender: RegistrableGender;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface UserSelf {
  id: number;
  email: string;
  display_name: string;
  skill_level: SkillLevel;
  gender: Gender;
  created_at: string;
  updated_at: string;
}

export interface TokenData {
  access_token: string;
  token_type: 'bearer';
  expires_in: number;
}

export interface VenueView {
  id: number;
  name: string;
  address: string;
  district_code: string;
  is_active: boolean;
}

export interface PlayerSummary {
  id: number;
  display_name: string;
  skill_level: SkillLevel;
  gender: Gender;
}

export interface SessionSummary {
  id: number;
  title: string;
  host: PlayerSummary;
  venue: VenueView;
  starts_at: string;
  ends_at: string;
  play_type: PlayType;
  capacity: number;
  fee_male_vnd: number;
  fee_female_vnd: number;
  min_level: SkillLevel;
  max_level: SkillLevel;
  gender_policy: GenderPolicy;
  status: SessionStatus;
  display_status: DisplayStatus;
  accepted_count: number;
  remaining_capacity: number;
}

export interface ParticipationRecord {
  id: number;
  user_id: number;
  session_id: number;
  player: PlayerSummary;
  status: ParticipationStatus;
  created_at: string;
  decided_at: string | null;
  cancelled_at: string | null;
  can_cancel: boolean;
  can_decide: boolean;
  gender_at_join: RegistrableGender;
  quoted_fee_vnd: number;
}

export interface SessionDetail extends SessionSummary {
  notes: string;
  created_at: string;
  cancelled_at: string | null;
  my_participations: ParticipationRecord[];
  management: {
    participations: ParticipationRecord[];
  } | null;
}

export interface ParticipationDetailResponse extends ParticipationRecord {
  session: SessionSummary;
}

export interface PageResult<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

export interface VenueQueryParams {
  district_code?: string;
  limit?: number;
  offset?: number;
}

export interface SessionQueryParams {
  district_code?: string;
  venue_id?: number;
  play_type?: PlayType;
  available_from?: string;
  available_to?: string;
  skill_level?: SkillLevel;
  gender?: Gender;
  max_fee_vnd?: number;
  only_available?: boolean;
  host_me?: boolean;
  limit?: number;
  offset?: number;
}

export interface CreateSessionRequest {
  venue_id: number;
  title: string;
  notes?: string;
  starts_at: string;
  ends_at: string;
  play_type: PlayType;
  fee_male_vnd: number;
  fee_female_vnd: number;
  min_level: SkillLevel;
  max_level: SkillLevel;
  gender_policy: GenderPolicy;
}

export interface CreateMatchingRequest {
  venue_id: number;
  starts_at: string;
  ends_at: string;
  play_type: PlayType;
  proposed_fee_male_vnd: number;
  proposed_fee_female_vnd: number;
  budget_max_vnd: number;
  gender_policy: GenderPolicy;
}

export interface MatchingRequestSelf {
  id: number;
  venue_id: number;
  starts_at: string;
  ends_at: string;
  play_type: PlayType;
  proposed_fee_male_vnd: number;
  proposed_fee_female_vnd: number;
  budget_max_vnd: number;
  gender_policy: GenderPolicy;
  status: MatchingStatus;
  closed_reason: CloseReason | null;
  effective_status: EffectiveStatus;
  created_at: string;
  closed_at: string | null;
}

export interface SuggestedMember extends PlayerSummary {
  estimated_fee_vnd: number;
}

export interface MatchingSuggestion {
  venue_id: number;
  play_type: PlayType;
  capacity: 2 | 4;
  starts_at: string;
  ends_at: string;
  proposed_fee_male_vnd: number;
  proposed_fee_female_vnd: number;
  members: SuggestedMember[];
  requires_confirmation: true;
}

export interface MatchingResult {
  request: MatchingRequestSelf;
  suggestion: MatchingSuggestion | null;
}

export interface ApiErrorPayload {
  code: string;
  message: string;
  details: Record<string, unknown>;
  request_id: string;
}
