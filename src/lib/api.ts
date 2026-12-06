import type {
  ApiErrorPayload,
  CreateMatchingRequest,
  CreateSessionRequest,
  DecisionType,
  LoginRequest,
  MatchingResult,
  PageResult,
  ParticipationDetailResponse,
  RegisterRequest,
  SessionDetail,
  SessionQueryParams,
  SessionSummary,
  TokenData,
  UserSelf,
  VenueQueryParams,
  VenueView,
} from '../types/api';
import { getFriendlyError } from './constants';

const rawBase = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();
export const API_BASE_URL = rawBase ? rawBase.replace(/\/+$/, '') : '/api';

export class ApiError extends Error {
  status: number;
  code: string;
  details: Record<string, unknown>;
  requestId: string;
  retryAfter?: string | null;

  constructor(
    status: number,
    payload: Partial<ApiErrorPayload>,
    retryAfter?: string | null,
  ) {
    const code = payload.code || `HTTP_${status}`;
    super(getFriendlyError(code, payload.message));
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = payload.details || {};
    this.requestId = payload.request_id || '';
    this.retryAfter = retryAfter;
  }
}

function buildQuery(params: Record<string, string | number | boolean | undefined>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') {
      sp.set(k, String(v));
    }
  }
  const str = sp.toString();
  return str ? `?${str}` : '';
}

async function request<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'DELETE';
    token?: string | null;
    body?: unknown;
  } = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method || 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError(0, {
      code: 'NETWORK_ERROR',
      message: 'Không thể kết nối tới MatchMate Backend. Hãy kiểm tra server đang chạy ở cổng 8000.',
    });
  }

  const text = await response.text();
  let json: unknown = null;
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }
  }

  if (!response.ok) {
    const errObj =
      json && typeof json === 'object' && 'error' in json
        ? ((json as { error: Partial<ApiErrorPayload> }).error ?? {})
        : {};
    throw new ApiError(response.status, errObj, response.headers.get('Retry-After'));
  }

  return json as T;
}

export const api = {
  health(): Promise<{ status: string }> {
    return request<{ status: string }>('/health');
  },

  register(payload: RegisterRequest): Promise<UserSelf> {
    return request<UserSelf>('/auth/register', {
      method: 'POST',
      body: payload,
    });
  },

  login(payload: LoginRequest): Promise<TokenData> {
    return request<TokenData>('/auth/login', {
      method: 'POST',
      body: payload,
    });
  },

  listVenues(query: VenueQueryParams = {}): Promise<PageResult<VenueView>> {
    const qs = buildQuery({
      district_code: query.district_code,
      limit: query.limit,
      offset: query.offset,
    });
    return request<PageResult<VenueView>>(`/venues${qs}`);
  },

  listSessions(
    query: SessionQueryParams = {},
    token?: string | null,
  ): Promise<PageResult<SessionSummary>> {
    const hasWindow = Boolean(query.available_from && query.available_to);
    const qs = buildQuery({
      district_code: query.district_code,
      venue_id: query.venue_id,
      play_type: query.play_type,
      available_from: hasWindow ? query.available_from : undefined,
      available_to: hasWindow ? query.available_to : undefined,
      skill_level: query.skill_level,
      gender: query.gender,
      max_fee_vnd: query.max_fee_vnd,
      only_available: query.only_available,
      host_me: query.host_me ? true : undefined,
      limit: query.limit,
      offset: query.offset,
    });
    return request<PageResult<SessionSummary>>(`/sessions${qs}`, {
      token: query.host_me || token ? token : undefined,
    });
  },

  createSession(payload: CreateSessionRequest, token: string): Promise<SessionDetail> {
    return request<SessionDetail>('/sessions', {
      method: 'POST',
      token,
      body: {
        venue_id: Math.trunc(payload.venue_id),
        title: payload.title.trim(),
        notes: (payload.notes || '').trim(),
        starts_at: payload.starts_at,
        ends_at: payload.ends_at,
        play_type: payload.play_type,
        fee_male_vnd: Math.trunc(payload.fee_male_vnd),
        fee_female_vnd: Math.trunc(payload.fee_female_vnd),
        min_level: payload.min_level,
        max_level: payload.max_level,
        gender_policy: payload.gender_policy,
      },
    });
  },

  getSessionDetail(sessionId: number, token: string): Promise<SessionDetail> {
    return request<SessionDetail>(`/sessions/${Math.trunc(sessionId)}`, { token });
  },

  cancelSession(sessionId: number, token: string): Promise<SessionDetail> {
    return request<SessionDetail>(`/sessions/${Math.trunc(sessionId)}`, {
      method: 'DELETE',
      token,
    });
  },

  joinSession(sessionId: number, token: string): Promise<ParticipationDetailResponse> {
    return request<ParticipationDetailResponse>('/participations', {
      method: 'POST',
      token,
      body: { session_id: Math.trunc(sessionId) },
    });
  },

  decideParticipation(
    participationId: number,
    decision: DecisionType,
    token: string,
  ): Promise<ParticipationDetailResponse> {
    return request<ParticipationDetailResponse>(
      `/participations/${Math.trunc(participationId)}/decision`,
      {
        method: 'POST',
        token,
        body: { decision },
      },
    );
  },

  withdrawParticipation(
    participationId: number,
    token: string,
  ): Promise<ParticipationDetailResponse> {
    return request<ParticipationDetailResponse>(
      `/participations/${Math.trunc(participationId)}`,
      {
        method: 'DELETE',
        token,
      },
    );
  },

  createMatchingRequest(
    payload: CreateMatchingRequest,
    token: string,
  ): Promise<MatchingResult> {
    return request<MatchingResult>('/matching/requests', {
      method: 'POST',
      token,
      body: {
        venue_id: Math.trunc(payload.venue_id),
        starts_at: payload.starts_at,
        ends_at: payload.ends_at,
        play_type: payload.play_type,
        proposed_fee_male_vnd: Math.trunc(payload.proposed_fee_male_vnd),
        proposed_fee_female_vnd: Math.trunc(payload.proposed_fee_female_vnd),
        budget_max_vnd: Math.trunc(payload.budget_max_vnd),
        gender_policy: payload.gender_policy,
      },
    });
  },
};
