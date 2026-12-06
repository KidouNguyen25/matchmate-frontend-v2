import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { api } from '../lib/api';
import type { Gender, PlayerSummary, RegisterRequest, SkillLevel } from '../types/api';

export interface CachedProfile {
  id: number;
  email: string;
  display_name: string;
  skill_level?: SkillLevel;
  gender?: Gender;
}

interface StoredAuth {
  token: string;
  expiresAt: number;
  userId: number;
  email: string;
}

const AUTH_STORAGE_KEY = 'matchmate.auth.v2';
const PROFILES_STORAGE_KEY = 'matchmate.profiles.v2';
const JOINED_SESSIONS_KEY = 'matchmate.joined_sessions.v2';

function decodeJwtPayload(token: string): { sub?: string; exp?: number } | null {
  try {
    const parts = token.split('.');
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = atob(base64);
    return JSON.parse(json) as { sub?: string; exp?: number };
  } catch {
    return null;
  }
}

function readProfiles(): Record<string, CachedProfile> {
  try {
    const raw = localStorage.getItem(PROFILES_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, CachedProfile>) : {};
  } catch {
    return {};
  }
}

function writeProfile(profile: CachedProfile): void {
  const map = readProfiles();
  map[String(profile.id)] = profile;
  if (profile.email) {
    map[profile.email.toLowerCase()] = profile;
  }
  localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(map));
}

function readJoinedIds(userId: number | null): number[] {
  if (!userId) return [];
  try {
    const raw = localStorage.getItem(`${JOINED_SESSIONS_KEY}.${userId}`);
    return raw ? (JSON.parse(raw) as number[]) : [];
  } catch {
    return [];
  }
}

function loadInitialAuth(): StoredAuth | null {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredAuth;
    if (!parsed.token || parsed.expiresAt <= Date.now()) {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

interface AuthContextValue {
  token: string | null;
  userId: number | null;
  profile: CachedProfile | null;
  isAuthenticated: boolean;
  healthOk: boolean | null;
  joinedSessionIds: number[];
  login: (email: string, password: string) => Promise<void>;
  registerAndLogin: (payload: RegisterRequest) => Promise<void>;
  logout: () => void;
  syncProfileFromPlayer: (player: PlayerSummary) => void;
  rememberJoinedSession: (sessionId: number) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState<StoredAuth | null>(() => loadInitialAuth());
  const [profile, setProfile] = useState<CachedProfile | null>(() => {
    const init = loadInitialAuth();
    if (!init) return null;
    const map = readProfiles();
    return (
      map[String(init.userId)] ||
      map[init.email.toLowerCase()] || {
        id: init.userId,
        email: init.email,
        display_name: init.email.split('@')[0] || `Player #${init.userId}`,
      }
    );
  });
  const [joinedSessionIds, setJoinedSessionIds] = useState<number[]>(() =>
    readJoinedIds(loadInitialAuth()?.userId ?? null),
  );
  const [healthOk, setHealthOk] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    api
      .health()
      .then((res) => {
        if (active) setHealthOk(res.status === 'ok');
      })
      .catch(() => {
        if (active) setHealthOk(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const persistSession = useCallback(
    (token: string, expiresInSec: number, email: string, knownProfile?: CachedProfile) => {
      const normalizedEmail = email.trim().toLowerCase();
      const claims = decodeJwtPayload(token);
      const userId = Number(claims?.sub || knownProfile?.id || 0);
      const expiresAt = claims?.exp
        ? claims.exp * 1000
        : Date.now() + expiresInSec * 1000;

      const nextAuth: StoredAuth = {
        token,
        expiresAt,
        userId,
        email: normalizedEmail,
      };
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextAuth));
      setAuth(nextAuth);

      const map = readProfiles();
      const resolvedProfile: CachedProfile = knownProfile ||
        map[String(userId)] ||
        map[normalizedEmail] || {
          id: userId,
          email: normalizedEmail,
          display_name: normalizedEmail.split('@')[0] || `Player #${userId}`,
        };
      writeProfile(resolvedProfile);
      setProfile(resolvedProfile);
      setJoinedSessionIds(readJoinedIds(userId));
    },
    [],
  );

  const login = useCallback(
    async (email: string, password: string) => {
      const data = await api.login({ email: email.trim().toLowerCase(), password });
      persistSession(data.access_token, data.expires_in, email);
    },
    [persistSession],
  );

  const registerAndLogin = useCallback(
    async (payload: RegisterRequest) => {
      const created = await api.register({
        ...payload,
        email: payload.email.trim().toLowerCase(),
        display_name: payload.display_name.trim(),
      });
      const tokenData = await api.login({
        email: created.email,
        password: payload.password,
      });
      persistSession(tokenData.access_token, tokenData.expires_in, created.email, {
        id: created.id,
        email: created.email,
        display_name: created.display_name,
        skill_level: created.skill_level,
        gender: created.gender,
      });
    },
    [persistSession],
  );

  const logout = useCallback(() => {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    setAuth(null);
    setProfile(null);
    setJoinedSessionIds([]);
  }, []);

  const syncProfileFromPlayer = useCallback(
    (player: PlayerSummary) => {
      if (!auth || player.id !== auth.userId) return;
      setProfile((prev) => {
        const updated: CachedProfile = {
          id: player.id,
          email: prev?.email || auth.email,
          display_name: player.display_name,
          skill_level: player.skill_level,
          gender: player.gender,
        };
        writeProfile(updated);
        return updated;
      });
    },
    [auth],
  );

  const rememberJoinedSession = useCallback(
    (sessionId: number) => {
      if (!auth?.userId) return;
      setJoinedSessionIds((prev) => {
        const next = [sessionId, ...prev.filter((id) => id !== sessionId)].slice(0, 20);
        localStorage.setItem(`${JOINED_SESSIONS_KEY}.${auth.userId}`, JSON.stringify(next));
        return next;
      });
    },
    [auth],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      token: auth?.token ?? null,
      userId: auth?.userId ?? null,
      profile,
      isAuthenticated: Boolean(auth && auth.expiresAt > Date.now()),
      healthOk,
      joinedSessionIds,
      login,
      registerAndLogin,
      logout,
      syncProfileFromPlayer,
      rememberJoinedSession,
    }),
    [
      auth,
      profile,
      healthOk,
      joinedSessionIds,
      login,
      registerAndLogin,
      logout,
      syncProfileFromPlayer,
      rememberJoinedSession,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
