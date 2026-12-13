import "server-only";
// Minimal Supabase access for the server: calls a Postgres function through PostgREST with the service
// role key. The key comes from the environment only (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY), never
// reaches the browser, and never appears in errors. No SDK needed for three function calls.

export const supabaseReady = () => Boolean(process.env.SUPABASE_URL?.trim() && process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());

export class SupabaseError extends Error {}

export async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) throw new SupabaseError("Supabase isn't set up.");
  let res: Response;
  try {
    res = await fetch(`${url}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers: { apikey: key, authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
  } catch {
    throw new SupabaseError("Supabase unreachable.");
  }
  if (!res.ok) throw new SupabaseError(`Supabase ${res.status} on ${fn}.`);
  return (await res.json()) as T;
}
