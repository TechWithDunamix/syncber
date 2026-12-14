import type { APIRoute } from "astro";
import { safeServerError } from "@/docs/services/errors";
import Stripe from "stripe";
import { COURSES } from "@/docs/services/catalog";
import { userOf } from "@/docs/services/pawabaseServer";

export const prerender = false;

const stripe = new Stripe(import.meta.env.STRIPE_SECRET_KEY);

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

export const POST: APIRoute = async ({ request }) => {
  try {
    const user = await userOf(request);
    if (!user) return json({ error: "Sign in to buy full platform access." }, 401);

    const BASE = "https://skillber.net";

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      customer_email: user.email || undefined,
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: { name: "Full Platform Access — All Courses" },
            unit_amount: 24999,
          },
          quantity: 1,
        },
      ],
      metadata: {
        userId: user.id,
        isFullPlatform: "true",
        courses: COURSES.map((c) => c.id).join(","),
      },
      success_url: `${BASE}/payment/success?session_id={CHECKOUT_SESSION_ID}&type=full-platform`,
      cancel_url: `${BASE}/payment/cancel`,
    });

    return json({ sessionId: session.id, url: session.url });
  } catch (err) {
    console.error("create-full-platform-checkout error:", err);
    const safe = safeServerError(err, "We couldn't start your payment. Please try again.");
    return json({ error: safe.message }, safe.status);
  }
};
