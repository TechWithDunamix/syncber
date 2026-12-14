import { requirePawabase } from "./pawabase";
import type { ApiResponse } from "./api";
import { friendlyError } from "./errors";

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
  try {
    const pb = requirePawabase();
    // The confirmation link (when the site asks for one) goes to the site address set on the backend.
    const result = await pb.auth.signUp({ email, password, name });
    if (result.verificationRequired) {
      return { success: false, error: "Account created. Check your email for a confirmation link, then log in." };
    }
    if (!result.session) {
      // Signed up but not signed in: try the new password once instead of sending the person away.
      const signedIn = await pb.auth.signInWithPassword({ email, password });
      if (signedIn.status !== "signed_in") {
        return { success: false, error: "Account created. Please log in to continue." };
      }
      const session = toAuthSession(signedIn.session.user, email);
      cacheSession(session);
      return { success: true, data: session };
    }
    const session = toAuthSession({ ...result.user, name: result.user.name || name }, email);
    cacheSession(session);
    return { success: true, data: session };
  } catch (error) {
    console.error("signup failed:", error);
    return { success: false, error: friendlyError(error, "We couldn't create your account. Please try again.") };
  }
}

export async function login(
  email: string,
  password: string
): Promise<ApiResponse<AuthSession>> {
  try {
    const pb = requirePawabase();
    const result = await pb.auth.signInWithPassword({ email, password });
    if (result.status !== "signed_in") {
      return { success: false, error: "This account uses two-step verification, which this site doesn't support yet. Contact support." };
    }
    const session = toAuthSession(result.session.user, email);
    cacheSession(session);
    return { success: true, data: session };
  } catch (error) {
    console.error("login failed:", error);
    return { success: false, error: friendlyError(error, "We couldn't log you in. Please try again.") };
  }
}

export async function forgotPassword(email: string): Promise<ApiResponse<null>> {
  try {
    // The link in the email goes to the site address set on the backend (/auth/callback).
    await requirePawabase().auth.requestPasswordReset({ email });
    return { success: true, data: null };
  } catch (error) {
    console.error("password reset request failed:", error);
    return { success: false, error: friendlyError(error, "We couldn't send the reset link. Please try again.") };
  }
}

/** Set a new password with the token from the reset email (the link opens /auth/callback, which forwards it to /reset-password). */
export async function resetPassword(
  token: string,
  newPassword: string
): Promise<ApiResponse<null>> {
  try {
    await requirePawabase().auth.resetPassword({ token, password: newPassword });
    return { success: true, data: null };
  } catch (error) {
    console.error("password reset failed:", error);
    return { success: false, error: friendlyError(error, "This reset link is invalid or has expired. Please request a new one.") };
  }
}

/** Change the password of the signed-in account. */
export async function changePassword(
  currentPassword: string,
  newPassword: string
): Promise<ApiResponse<null>> {
  try {
    await requirePawabase().auth.updateUser({ password: newPassword, current_password: currentPassword });
    return { success: true, data: null };
  } catch (error) {
    console.error("password change failed:", error);
    return { success: false, error: friendlyError(error, "We couldn't update your password. Please try again.") };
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

/** Where to go after signing in: a path on this site only, never another address or a script. */
export function safeRedirect(value: string | null, fallback = "/my-courses"): string {
  return value && value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\") ? value : fallback;
}
