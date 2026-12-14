import { createClient } from "@pawabase/client";

const url = import.meta.env.PUBLIC_PAWABASE_URL;
const project = import.meta.env.PUBLIC_PAWABASE_PROJECT;
const environment = import.meta.env.PUBLIC_PAWABASE_ENV;
const apiKey = import.meta.env.PUBLIC_PAWABASE_PUBLISHABLE;

function createPawabaseClient() {
  if (!url || !project || !apiKey) {
    console.warn(
      "Missing PUBLIC_PAWABASE_URL, PUBLIC_PAWABASE_PROJECT or PUBLIC_PAWABASE_PUBLISHABLE in .env — Pawabase calls will fail."
    );
    return null;
  }
  return createClient({
    url,
    project,
    apiKey,
    ...(environment ? { environment } : {}),
    timeoutMs: 10000,
  });
}

export const pawabase = createPawabaseClient();

export function requirePawabase() {
  if (!pawabase) {
    throw new Error("Pawabase client not initialized. Check your .env file.");
  }
  return pawabase;
}
