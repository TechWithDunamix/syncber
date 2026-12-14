// One-off: copy people, enrollments and payments from Supabase into Pawabase.
//
//   SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… \
//   PAWABASE_URL=… PAWABASE_PROJECT=… PAWABASE_ENV=… PAWABASE_SECRET_KEY=… \
//   node scripts/migrate-from-supabase.mjs [--dry-run]
//
// Passwords cannot move (Supabase keeps only hashes), so people come across without one and set a new password
// through "Forgot password". Running it again is safe: people, enrollments and payments that exist are skipped.
import { createClient } from "@pawabase/client";
import { admin } from "@pawabase/client/admin";

const need = (name) => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
};
const dry = process.argv.includes("--dry-run");
const supabaseUrl = need("SUPABASE_URL").replace(/\/$/, "");
const supabaseKey = need("SUPABASE_SERVICE_ROLE_KEY");

async function supabase(path) {
  const res = await fetch(`${supabaseUrl}${path}`, { headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` } });
  if (!res.ok) throw new Error(`Supabase ${path} answered ${res.status}`);
  return res.json();
}

const pb = createClient({
  url: need("PAWABASE_URL"),
  project: need("PAWABASE_PROJECT"),
  environment: process.env.PAWABASE_ENV || undefined,
  apiKey: need("PAWABASE_SECRET_KEY"),
});
const a = admin(pb);

// 1. people (Supabase auth users, with the name from their profile)
const profiles = new Map((await supabase("/rest/v1/profiles?select=id,name")).map((p) => [p.id, p.name]));
const idMap = new Map(); // Supabase id -> Pawabase id
let page = 1, created = 0, existing = 0;
for (;;) {
  const { users } = await supabase(`/auth/v1/admin/users?page=${page}&per_page=200`);
  if (!users.length) break;
  for (const u of users) {
    if (!u.email) continue;
    const name = profiles.get(u.id) || u.user_metadata?.name || u.email.split("@")[0];
    const found = await a.users.search({ search: u.email, limit: 5 });
    const match = (found.data ?? found.users ?? found ?? []).find?.((x) => x.email?.toLowerCase() === u.email.toLowerCase());
    if (match) {
      idMap.set(u.id, match.id);
      existing++;
      continue;
    }
    if (dry) {
      created++;
      continue;
    }
    const made = await a.users.create({ email: u.email, name, emailVerified: !!u.email_confirmed_at });
    idMap.set(u.id, (made.user ?? made).id);
    created++;
  }
  page++;
}
console.log(`people: ${created} ${dry ? "would be " : ""}created, ${existing} already there`);

// 2. enrollments and payments, pointed at the new ids
let enrolled = 0, paid = 0;
for (const row of await supabase("/rest/v1/enrollments?select=*&limit=100000")) {
  const userId = idMap.get(row.user_id);
  if (!userId || dry) continue;
  const there = await pb.from("enrollments").eq("user_id", userId).eq("course_id", row.course_id).first();
  if (there) continue;
  await pb.from("enrollments").create({
    user_id: userId,
    course_id: row.course_id,
    course_title: row.course_title,
    amount: Number(row.amount),
    purchased_at: row.purchased_at,
    ...(row.expires_at ? { expires_at: row.expires_at } : {}),
  });
  enrolled++;
}
for (const row of await supabase("/rest/v1/payments?select=*&limit=100000")) {
  const userId = idMap.get(row.user_id);
  if (!userId || dry) continue;
  const there = await pb.from("payments").eq("stripe_session_id", row.stripe_session_id).first();
  if (there) continue;
  await pb.from("payments").create({
    user_id: userId,
    course_id: row.course_id,
    stripe_session_id: row.stripe_session_id,
    stripe_payment_intent_id: row.stripe_payment_intent_id,
    amount: Number(row.amount),
    status: row.status,
    confirmed_at: row.confirmed_at,
  });
  paid++;
}
console.log(`enrollments: ${enrolled} copied, payments: ${paid} copied${dry ? " (dry run: nothing written)" : ""}`);
