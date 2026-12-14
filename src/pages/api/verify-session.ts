import type { APIRoute } from "astro";
import { safeServerError } from "@/docs/services/errors";
import Stripe from "stripe";
import { getCourseInfo } from "@/docs/services/catalog";
import { adminClient, grantCourse, recordPayment } from "@/docs/services/pawabaseServer";

export const prerender = false;

const stripe = new Stripe(import.meta.env.STRIPE_SECRET_KEY);

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

export const GET: APIRoute = async ({ url }) => {
  try {
    const sessionId = url.searchParams.get("session_id");
    if (!sessionId) return json({ verified: false, error: "This payment link is incomplete." }, 400);

    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (session.payment_status !== "paid") return json({ verified: false, error: "The payment hasn't been completed." });

    const userId = session.metadata?.userId;
    const courseId = session.metadata?.courseId;
    if (!userId || !courseId) return json({ verified: false, error: "We couldn't match this payment to a course." }, 400);

    const course = getCourseInfo(courseId);
    const courseTitle = course?.title || courseId;
    const amount = (session.amount_total || 0) / 100;

    const admin = adminClient();
    await grantCourse(admin, { userId, courseId, courseTitle, amount });
    await recordPayment(admin, {
      userId,
      courseId,
      sessionId,
      paymentIntent: typeof session.payment_intent === "string" ? session.payment_intent : (session.payment_intent?.id ?? null),
      amount,
    });

    return json({ verified: true, courseId, courseTitle });
  } catch (err) {
    console.error("verify-session error:", err);
    const safe = safeServerError(err, "We couldn't confirm your payment yet. Please refresh in a moment; if you were charged, your course will appear shortly.");
    return json({ verified: false, error: safe.message }, safe.status);
  }
};
