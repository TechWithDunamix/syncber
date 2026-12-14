import { requirePawabase } from "./pawabase";
import type { ApiResponse } from "./api";

export interface AuthSession {
  userId: string;
  email: string;
  name: string;
  loggedInAt: string;
}

const SESSION_CACHE_KEY = "skillber_session_cache";

function cacheSession(session: AuthSession): void {
  try {
    localStorage.setItem(SESSION_CACHE_KEY, JSON.stringify(session));
  } catch {}
}

function clearSessionCache(): void {
  try {
    localStorage.removeItem(SESSION_CACHE_KEY);
  } catch {}
}

function readSessionCache(): AuthSession | null {
  try {
    const raw = localStorage.getItem(SESSION_CACHE_KEY);
    return raw ? (JSON.parse(raw) as AuthSession) : null;
  } catch {
    return null;
  }
}

function messageOf(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

function toAuthSession(user: { id: string; email: string; name?: string }, fallbackEmail = ""): AuthSession {
  const email = user.email || fallbackEmail;
  return {
    userId: user.id,
    email,
    name: user.name || email.split("@")[0] || "User",
    loggedInAt: new Date().toISOString(),
  };
}

export async function signup(
  name: string,
  email: string,
  password: string
): Promise<ApiResponse<AuthSession>> {
  const pb = requirePawabase();
  try {
    const result = await pb.auth.signUp({ email, password, name, redirectTo: `${window.location.origin}/auth/callback` });
    if (result.verificationRequired || !result.session) {
      return {
        success: false,
        error: "Check your email for a confirmation link before logging in.",
      };
    }
    const session = toAuthSession({ ...result.user, name: result.user.name || name }, email);
    cacheSession(session);
    return { success: true, data: session };
  } catch (error) {
    return { success: false, error: messageOf(error, "Signup failed. Please try again.") };
  }
}

export async function login(
  email: string,
  password: string
): Promise<ApiResponse<AuthSession>> {
  const pb = requirePawabase();
  try {
    const result = await pb.auth.signInWithPassword({ email, password });
    if (result.status !== "signed_in") {
      return { success: false, error: "Two-step verification is required for this account." };
    }
    const session = toAuthSession(result.session.user, email);
    cacheSession(session);
    return { success: true, data: session };
  } catch (error) {
    const message = messageOf(error, "Login failed. Please try again.");
    if (/invalid|credentials|password/i.test(message)) {
      return { success: false, error: "Invalid email or password." };
    }
    return { success: false, error: message };
  }
}

export async function forgotPassword(email: string): Promise<ApiResponse<null>> {
  const pb = requirePawabase();
  try {
    await pb.auth.requestPasswordReset({
      email,
      redirectTo: `${window.location.origin}/reset-password`,
    });
    return { success: true, data: null };
  } catch (error) {
    return { success: false, error: messageOf(error, "Could not send the reset link.") };
  }
}

/** Set a new password with the token from the reset email (the link opens /auth/callback, which forwards it to /reset-password). */
export async function resetPassword(
  token: string,
  newPassword: string
): Promise<ApiResponse<null>> {
  const pb = requirePawabase();
  try {
    await pb.auth.resetPassword({ token, password: newPassword });
    return { success: true, data: null };
  } catch (error) {
    return { success: false, error: messageOf(error, "This reset link is invalid or has expired.") };
  }
}

/** Change the password of the signed-in account. */
export async function changePassword(
  currentPassword: string,
  newPassword: string
): Promise<ApiResponse<null>> {
  const pb = requirePawabase();
  try {
    await pb.auth.updateUser({ password: newPassword, current_password: currentPassword });
    return { success: true, data: null };
  } catch (error) {
    return { success: false, error: messageOf(error, "Could not update the password.") };
  }
}

export async function logout(): Promise<void> {
  clearSessionCache();
  try {
    await requirePawabase().auth.signOut();
  } catch {}
}

export function getCurrentSession(): AuthSession | null {
  const cached = readSessionCache();
  if (cached) return cached;
  return null;
}

export function isAuthenticated(): boolean {
  return getCurrentSession() !== null;
}

export async function refreshSession(): Promise<AuthSession | null> {
  const pb = requirePawabase();
  try {
    const session = await pb.auth.getSession();
    if (!session?.user) {
      clearSessionCache();
      return null;
    }
    const authSession = toAuthSession(session.user);
    cacheSession(authSession);
    return authSession;
  } catch {
    clearSessionCache();
    return null;
  }
}

/** The signed-in user's account details for the account page. */
export async function getAccount(): Promise<{ createdAt: string | null; verified: boolean } | null> {
  try {
    const user = await requirePawabase().auth.getUser();
    return { createdAt: user.created_at, verified: !!user.email_verified };
  } catch {
    return null;
  }
}

/** The signed-in person's access token, for calls to this site's own server routes (checkout). */
export async function getAccessToken(): Promise<string | null> {
  try {
    return (await requirePawabase().auth.getAccessToken()) || null;
  } catch {
    return null;
  }
}
