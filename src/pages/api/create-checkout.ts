import type { APIRoute } from "astro";
import { safeServerError } from "@/docs/services/errors";
import Stripe from "stripe";
import { getCourseInfo } from "@/docs/services/catalog";
import { userOf } from "@/docs/services/pawabaseServer";

export const prerender = false;

const stripe = new Stripe(import.meta.env.STRIPE_SECRET_KEY);

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

export const POST: APIRoute = async ({ request }) => {
  try {
    // Who is paying comes from their signed-in session, and what it costs from the catalog: never from the request body.
    const user = await userOf(request);
    if (!user) return json({ error: "Sign in to buy a course." }, 401);

    const { courseId } = await request.json();
    const course = courseId ? getCourseInfo(courseId) : undefined;
    if (!course) return json({ error: "Course not found." }, 404);

    const BASE = "https://skillber.net";

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      customer_email: user.email || undefined,
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: { name: course.title },
            unit_amount: Math.round(course.price * 100),
          },
          quantity: 1,
        },
      ],
      metadata: { userId: user.id, courseId: course.id },
      success_url: `${BASE}/payment/success?session_id={CHECKOUT_SESSION_ID}&courseId=${course.id}`,
      cancel_url: `${BASE}/payment/cancel`,
    });

    return json({ sessionId: session.id, url: session.url });
  } catch (err) {
    console.error("create-checkout error:", err);
    const safe = safeServerError(err, "We couldn't start your payment. Please try again.");
    return json({ error: safe.message }, safe.status);
  }
};
