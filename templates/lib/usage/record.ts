import { usagePayload, type UsageEvent } from "./contract";

export type UsageActor = {
  user_id: string;
  user_role?: string | null;
  session_id?: string | null;
};

export type UsageRecorder = {
  rpc: (
    fn: string,
    args: { events: unknown; actor?: unknown },
  ) => PromiseLike<{ error: { message: string } | null }>;
};

/**
 * Insert events. Never throw — product flows must still succeed.
 *
 * - Next.js + Supabase Auth: omit `actor` (RPC uses auth.uid()).
 * - Vite + Express service role: pass trusted `actor` from middleware.
 */
export async function recordUsage(
  client: UsageRecorder,
  events: UsageEvent[],
  actor?: UsageActor | null,
) {
  if (events.length === 0) return;
  try {
    const args: { events: unknown; actor?: unknown } = {
      events: usagePayload(events),
    };
    if (actor?.user_id) {
      args.actor = {
        user_id: actor.user_id,
        user_role: actor.user_role ?? null,
        session_id: actor.session_id ?? null,
      };
    }
    const { error } = await client.rpc("usage_record_usage", args);
    if (error) return;
  } catch {
    return;
  }
}
