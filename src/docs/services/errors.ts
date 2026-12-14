import { ApiError, ConfigError, NetworkError, PawabaseError, RateLimitError, TimeoutError, ValidationError } from "@pawabase/client";

/** Turn anything an auth or data call can throw into one sentence a visitor can act on. Technical detail stays in the console. */
export function friendlyError(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (error instanceof NetworkError || error instanceof TimeoutError) {
    return "We couldn't reach the server. Check your internet connection and try again.";
  }
  if (error instanceof ConfigError) {
    return "Sign-in isn't available right now. Please try again later.";
  }
  if (error instanceof Error && /client not initialized/i.test(error.message)) {
    return "Sign-in isn't available right now. Please try again later.";
  }
  if (error instanceof RateLimitError) {
    return "Too many attempts. Please wait a minute and try again.";
  }
  if (error instanceof ValidationError) {
    const fields = error.byField();
    if (fields.password || /password/i.test(error.message)) return "Your password is too weak. Use at least 6 characters.";
    if (fields.email || /email/i.test(error.message)) return "Enter a valid email address.";
    if (fields.token || /token/i.test(error.message)) return "This link is invalid or has expired. Please request a new one.";
    if (fields.name) return "Enter your name.";
    const first = Object.values(fields)[0]?.[0];
    return first ? sentence(first) : fallback;
  }
  if (error instanceof ApiError) {
    const message = error.message || "";
    if (/invalid email or password/i.test(message)) return "Invalid email or password.";
    if (/current_password/i.test(message)) return "Your current password is wrong.";
    if (/already exists/i.test(message)) return "An account with this email already exists. Log in instead, or reset your password.";
    if (/redirect_to|not an allowed url/i.test(message)) return "That link isn't allowed. Please use skillber.net.";
    if (/token/i.test(message) && /invalid|expired|used/i.test(message)) return "This link is invalid or has expired. Please request a new one.";
    if (/locked|too many/i.test(message)) return "Too many attempts. Please wait a few minutes and try again.";
    if (/disabled|suspended|blocked/i.test(message)) return "This account can't sign in. Contact support if you think this is a mistake.";
    if (error.status === 401) return "Please log in again to continue.";
    if (error.status === 403) return "You don't have access to that.";
    if (error.status === 404) return "We couldn't find that.";
    if (error.status === 409) return "That already exists.";
    if (error.status >= 500) return "Something went wrong on our side. Please try again in a moment.";
  }
  if (error instanceof PawabaseError) return fallback;
  return fallback;
}

function sentence(text: string): string {
  const t = text.trim();
  return t ? t.charAt(0).toUpperCase() + t.slice(1) + (/[.!?]$/.test(t) ? "" : ".") : "";
}

/** The same idea for the server's own routes: a status and a message that are safe to show, with the detail logged. */
export function safeServerError(error: unknown, fallback = "Something went wrong. Please try again."): { status: number; message: string } {
  if (error instanceof ApiError || error instanceof PawabaseError) return { status: 502, message: friendlyError(error, fallback) };
  const message = error instanceof Error ? error.message : "";
  if (/stripe/i.test(message) || (error as { type?: string })?.type?.startsWith?.("Stripe")) {
    return { status: 502, message: "The payment service isn't available right now. Please try again in a moment." };
  }
  return { status: 500, message: fallback };
}
