import { createContext } from "react";
import { isAxiosError } from "axios";
import API from "../../services/http";
import type { Role } from "../../types";

const TOKEN_KEY = "mdms.token";
const EXPIRY_KEY = "mdms.expiresAtUtc";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  area: Role;
  zoneId: string | null;
  address: string;
  phone?: string;
  emailNotifications: boolean;
  smsNotifications: boolean;
}
export const AuthContext = createContext<SessionUser | null>(null);
let current: SessionUser | null = null;
let pending: Promise<SessionUser | null> | undefined;
let sessionVersion = 0;
const listeners = new Set<() => void>();

interface BackendProfile {
  id: number;
  name: string;
  email: string;
  phone: string;
  address: string;
  role: string;
  zoneId: number | null;
  isActive: boolean;
}

interface BackendPreferences {
  emailEnabled: boolean;
  smsEnabled: boolean;
}

export function sessionUser() {
  return current;
}
export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
export function setUser(user: SessionUser | null) {
  current = user;
  listeners.forEach((listener) => listener());
}

export function toSessionArea(role: string): Role {
  switch (role) {
    case "Customer":
      return "user";
    case "ZoneAdmin":
      return "zone";
    case "EnterpriseAdmin":
      return "enterprise";
    default:
      throw new Error("The account has an unsupported MDMS role.");
  }
}

export function storeAccessToken(
  token: string,
  expiresAtUtc: string,
  remember: boolean,
) {
  clearSession();
  const expiry = Date.parse(expiresAtUtc);
  if (!token || !Number.isFinite(expiry) || expiry <= Date.now())
    throw new Error("The authentication server returned an invalid session.");
  const storage = remember ? localStorage : sessionStorage;
  storage.setItem(TOKEN_KEY, token);
  storage.setItem(EXPIRY_KEY, expiresAtUtc);
}

export function clearSession() {
  sessionVersion++;
  pending = undefined;
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(EXPIRY_KEY);
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(EXPIRY_KEY);
  setUser(null);
}

function storedToken() {
  const token = sessionStorage.getItem(TOKEN_KEY);
  if (token) {
    return {
      token,
      storage: sessionStorage,
    };
  }
  const persistentToken = localStorage.getItem(TOKEN_KEY);
  return persistentToken
    ? { token: persistentToken, storage: localStorage }
    : null;
}

window.addEventListener("storage", (event) => {
  if (
    (event.key === TOKEN_KEY || event.key === EXPIRY_KEY) &&
    !sessionStorage.getItem(TOKEN_KEY) &&
    !localStorage.getItem(TOKEN_KEY)
  )
    window.location.reload();
});

API.interceptors.response.use(
  (response) => response,
  (error) => {
    const active = storedToken();
    const requestAuthorization = error.config?.headers?.Authorization;
    if (
      active &&
      error.response?.status === 401 &&
      requestAuthorization === "Bearer " + active.token
    )
      clearSession();
    return Promise.reject(error);
  },
);

export function restoreSession() {
  if (current) return Promise.resolve(current);
  const active = storedToken();
  if (!active) return Promise.resolve(null);

  const expiresAt = Date.parse(active.storage.getItem(EXPIRY_KEY) ?? "");
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
    clearSession();
    return Promise.resolve(null);
  }

  const version = sessionVersion;
  pending ??= Promise.all([
    API.get<BackendProfile>("/settings/profile"),
    API.get<BackendPreferences>("/settings/preferences"),
  ])
    .then(([{ data: profile }, { data: preferences }]) => {
      if (version !== sessionVersion) return null;
      if (!profile.isActive)
        throw new Error("This MDMS account is inactive.");
      const user: SessionUser = {
        id: String(profile.id),
        name: profile.name,
        email: profile.email,
        phone: profile.phone,
        address: profile.address,
        area: toSessionArea(profile.role),
        zoneId: profile.zoneId === null ? null : String(profile.zoneId),
        emailNotifications: preferences.emailEnabled,
        smsNotifications: preferences.smsEnabled,
      };
      setUser(user);
      return user;
    })
    .catch((error) => {
      if (isAxiosError(error) && error.response?.status === 401) {
        if (version === sessionVersion) clearSession();
        return null;
      }
      throw error;
    })
    .finally(() => {
      if (version === sessionVersion) pending = undefined;
    });
  return pending;
}

export function message(error: unknown) {
  if (isAxiosError(error)) {
    const body = error.response?.data;
    return (
      body?.message ||
      body?.detail ||
      body?.title ||
      "Could not reach the MDMS server."
    );
  }
  return error instanceof Error ? error.message : "Could not complete the request.";
}
