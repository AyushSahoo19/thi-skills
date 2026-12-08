import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";

export type RateLimitPolicyName =
  | "ai-generate"
  | "ai-chat"
  | "mutations"
  | "read-api";

export interface RateLimitPolicy {
  limit: number;
  windowSeconds: number;
  label: string;
}

export const RATE_LIMIT_POLICIES: Record<RateLimitPolicyName, RateLimitPolicy> =
  {
    "ai-generate": {
      limit: 6,
      windowSeconds: 600,
      label: "6 custom blueprints / 10 min",
    },
    "ai-chat": {
      limit: 25,
      windowSeconds: 300,
      label: "25 AI Copilot turns / 5 min",
    },
    mutations: {
      limit: 90,
      windowSeconds: 60,
      label: "90 workspace updates / min",
    },
    "read-api": {
      limit: 120,
      windowSeconds: 60,
      label: "120 API reads / min",
    },
  };

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: string;
  retryAfterSeconds: number;
  backend: "upstash-redis" | "supabase-postgres" | "memory-fallback";
}

// Lightweight fallback for local offline dev if neither Upstash nor Supabase RPC responds.
const memoryStore = new Map<string, { count: number; windowStartMs: number }>();

export function extractClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "127.0.0.1";
}

async function consumeUpstashLimit(
  bucket: string,
  policy: RateLimitPolicy
): Promise<RateLimitResult | null> {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) return null;

  try {
    const key = `thi-skills:rl:${bucket}`;
    const res = await fetch(`${url.replace(/\/$/, "")}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        ["INCR", key],
        ["TTL", key],
      ]),
      cache: "no-store",
    });

    if (!res.ok) return null;
    const data = (await res.json()) as Array<{ result?: number }>;
    const count = Number(data?.[0]?.result ?? 1);
    let ttl = Number(data?.[1]?.result ?? -1);

    if (ttl < 0) {
      await fetch(`${url.replace(/\/$/, "")}/expire/${encodeURIComponent(key)}/${policy.windowSeconds}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      ttl = policy.windowSeconds;
    }

    const resetMs = Date.now() + Math.max(1, ttl) * 1000;
    return {
      allowed: count <= policy.limit,
      limit: policy.limit,
      remaining: Math.max(0, policy.limit - count),
      resetAt: new Date(resetMs).toISOString(),
      retryAfterSeconds: Math.max(1, ttl),
      backend: "upstash-redis",
    };
  } catch {
    return null;
  }
}

async function consumeSupabaseUserLimit(
  supabase: SupabaseClient,
  policyName: RateLimitPolicyName,
  policy: RateLimitPolicy
): Promise<RateLimitResult | null> {
  try {
    const { data, error } = await supabase.rpc("consume_user_rate_limit", {
      p_policy: policyName,
      p_limit: policy.limit,
      p_window_seconds: policy.windowSeconds,
    });

    if (error || !data) return null;
    const row = Array.isArray(data) ? data[0] : data;
    if (!row) return null;

    const resetMs = new Date(row.reset_at).getTime();
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((resetMs - Date.now()) / 1000)
    );

    return {
      allowed: Boolean(row.allowed),
      limit: policy.limit,
      remaining: Number(row.remaining ?? 0),
      resetAt: new Date(resetMs).toISOString(),
      retryAfterSeconds,
      backend: "supabase-postgres",
    };
  } catch {
    return null;
  }
}

function consumeMemoryLimit(
  bucket: string,
  policy: RateLimitPolicy
): RateLimitResult {
  const now = Date.now();
  const windowMs = policy.windowSeconds * 1000;
  const entry = memoryStore.get(bucket);

  if (!entry || entry.windowStartMs + windowMs <= now) {
    memoryStore.set(bucket, { count: 1, windowStartMs: now });
    return {
      allowed: true,
      limit: policy.limit,
      remaining: Math.max(0, policy.limit - 1),
      resetAt: new Date(now + windowMs).toISOString(),
      retryAfterSeconds: policy.windowSeconds,
      backend: "memory-fallback",
    };
  }

  entry.count += 1;
  const resetMs = entry.windowStartMs + windowMs;
  return {
    allowed: entry.count <= policy.limit,
    limit: policy.limit,
    remaining: Math.max(0, policy.limit - entry.count),
    resetAt: new Date(resetMs).toISOString(),
    retryAfterSeconds: Math.max(1, Math.ceil((resetMs - now) / 1000)),
    backend: "memory-fallback",
  };
}

export async function enforceRateLimit(params: {
  req: Request;
  policy: RateLimitPolicyName;
  userId?: string | null;
  supabase?: SupabaseClient;
}): Promise<RateLimitResult> {
  const cfg = RATE_LIMIT_POLICIES[params.policy];
  const actor = params.userId
    ? `u:${params.userId}`
    : `ip:${extractClientIp(params.req)}`;
  const bucket = `${params.policy}:${actor}`;

  // 1. Prefer Upstash Redis if configured
  const upstash = await consumeUpstashLimit(bucket, cfg);
  if (upstash) return upstash;

  // 2. Durable distributed Supabase Postgres RLS+SECURITY INVOKER atomic counter for authenticated users
  if (params.supabase && params.userId) {
    const pg = await consumeSupabaseUserLimit(
      params.supabase,
      params.policy,
      cfg
    );
    if (pg) return pg;
  }

  // 3. In-memory fallback
  return consumeMemoryLimit(bucket, cfg);
}

export function applyRateLimitHeaders<T extends NextResponse>(
  response: T,
  result: RateLimitResult
): T {
  response.headers.set("X-RateLimit-Limit", String(result.limit));
  response.headers.set("X-RateLimit-Remaining", String(result.remaining));
  response.headers.set("X-RateLimit-Reset", result.resetAt);
  response.headers.set("X-RateLimit-Backend", result.backend);
  return response;
}

export function rateLimitExceededResponse(result: RateLimitResult) {
  const res = NextResponse.json(
    {
      error: `Rate limit exceeded. Please wait ${result.retryAfterSeconds}s before trying again.`,
      code: "RATE_LIMIT_EXCEEDED",
      retryAfterSeconds: result.retryAfterSeconds,
      resetAt: result.resetAt,
    },
    { status: 429 }
  );
  res.headers.set("Retry-After", String(result.retryAfterSeconds));
  return applyRateLimitHeaders(res, result);
}
