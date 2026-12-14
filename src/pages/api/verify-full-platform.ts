import type { APIRoute } from "astro";
import Stripe from "stripe";
import { COURSES } from "@/docs/services/catalog";
import { adminClient, grantCourse, recordPayment } from "@/docs/services/pawabaseServer";

export const prerender = false;

const stripe = new Stripe(import.meta.env.STRIPE_SECRET_KEY);

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

export const GET: APIRoute = async ({ url }) => {
  try {
    const sessionId = url.searchParams.get("session_id");
    if (!sessionId) return json({ verified: false, error: "Missing session_id" }, 400);

    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (session.payment_status !== "paid") return json({ verified: false, error: "Payment not completed" });

    const userId = session.metadata?.userId;
    if (!userId) return json({ verified: false, error: "Missing userId in session metadata" }, 400);

    const amount = (session.amount_total || 0) / 100;

    // The courses named in the checkout, or all of them
    const wanted = session.metadata?.courses
      ? session.metadata.courses.split(",").map((s) => s.trim()).filter(Boolean)
      : COURSES.map((c) => c.id);
    const courses = COURSES.filter((c) => wanted.includes(c.id));
    if (courses.length === 0) return json({ verified: false, error: "No valid courses found" }, 400);

    // Full platform access ends after 6 months
    const expiresAt = new Date();
    expiresAt.setMonth(expiresAt.getMonth() + 6);

    const admin = adminClient();
    for (const course of courses) {
      await grantCourse(admin, {
        userId,
        courseId: course.id,
        courseTitle: course.title,
        amount: course.price,
        expiresAt: expiresAt.toISOString(),
      });
    }

    await recordPayment(admin, {
      userId,
      courseId: "full-platform",
      sessionId,
      paymentIntent: typeof session.payment_intent === "string" ? session.payment_intent : (session.payment_intent?.id ?? null),
      amount,
    });

    return json({ verified: true, userId, enrolled: courses.map((c) => c.id), courseCount: courses.length });
  } catch (err) {
    console.error("verify-full-platform error:", err);
    return json({ verified: false, error: err instanceof Error ? err.message : "Unknown error" }, 500);
  }
};
