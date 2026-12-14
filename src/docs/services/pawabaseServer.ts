import { createClient } from "@pawabase/client";

/** Server-side Pawabase access for this site's API routes. Never imported by browser code. */

function base() {
  return {
    url: import.meta.env.PUBLIC_PAWABASE_URL as string,
    project: import.meta.env.PUBLIC_PAWABASE_PROJECT as string,
    ...(import.meta.env.PUBLIC_PAWABASE_ENV ? { environment: import.meta.env.PUBLIC_PAWABASE_ENV as string } : {}),
  };
}

/** A client with the secret key: bypasses policies, so only the server uses it (writing enrollments and payments). */
export function adminClient() {
  const apiKey = import.meta.env.PAWABASE_SECRET_KEY as string | undefined;
  if (!apiKey) throw new Error("PAWABASE_SECRET_KEY is not configured");
  return createClient({ ...base(), apiKey, timeoutMs: 15000 });
}

/** The person making a request, from its `Authorization: Bearer <access token>` header. Null when it is missing or not valid. */
export async function userOf(request: Request): Promise<{ id: string; email: string } | null> {
  const header = request.headers.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) return null;
  try {
    const client = createClient({ ...base(), apiKey: import.meta.env.PUBLIC_PAWABASE_PUBLISHABLE as string, timeoutMs: 10000 });
    const user = await client.asUser(token).auth.getUser();
    return { id: user.id, email: user.email };
  } catch {
    return null;
  }
}

/** Enrol a person in a course (a second payment for the same course changes nothing). */
export async function grantCourse(
  admin: ReturnType<typeof adminClient>,
  grant: { userId: string; courseId: string; courseTitle: string; amount: number; expiresAt?: string }
): Promise<void> {
  const existing = (await admin
    .from("enrollments")
    .eq("user_id", grant.userId)
    .eq("course_id", grant.courseId)
    .first()) as any;
  if (existing) return;
  await admin.from("enrollments").create({
    user_id: grant.userId,
    course_id: grant.courseId,
    course_title: grant.courseTitle,
    amount: grant.amount,
    purchased_at: new Date().toISOString(),
    ...(grant.expiresAt ? { expires_at: grant.expiresAt } : {}),
  });
}

/** Record a paid Stripe checkout once (the same session twice is ignored). */
export async function recordPayment(
  admin: ReturnType<typeof adminClient>,
  payment: { userId: string; courseId: string; sessionId: string; paymentIntent: string | null; amount: number }
): Promise<void> {
  const existing = (await admin.from("payments").eq("stripe_session_id", payment.sessionId).first()) as any;
  if (existing) return;
  await admin.from("payments").create({
    user_id: payment.userId,
    course_id: payment.courseId,
    stripe_session_id: payment.sessionId,
    stripe_payment_intent_id: payment.paymentIntent,
    amount: payment.amount,
    status: "completed",
    confirmed_at: new Date().toISOString(),
  });
}
