import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { IncomingMessage } from 'node:http';
import crypto from 'node:crypto';
import { Buffer } from 'node:buffer';

export interface ApiRequest extends IncomingMessage {
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
}

export interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
  end: (chunk?: string) => void;
}

export function getSupabaseAdmin(): SupabaseClient | null {
  const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export async function readRawBody(req: ApiRequest): Promise<string> {
  if (typeof req.body === 'string') return req.body;
  if (Buffer.isBuffer(req.body)) return req.body.toString('utf8');
  if (req.body && typeof req.body === 'object') {
    return JSON.stringify(req.body);
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk, 'utf8') : chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

export async function parseJsonBody<T = Record<string, unknown>>(req: ApiRequest): Promise<T> {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body as T;
  }
  const raw = await readRawBody(req);
  if (!raw) return {} as T;
  return JSON.parse(raw) as T;
}

export function verifyHmacSha256(payload: string, signature: string, secret: string): boolean {
  if (!payload || !signature || !secret) return false;
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  const sigBuf = Buffer.from(signature, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

export interface RequestActor {
  userId: string | null;
  email: string | null;
  role: 'admin' | 'team' | 'client' | 'anon';
  clientId: string | null;
}

export async function resolveRequestActor(req: ApiRequest): Promise<RequestActor> {
  const admin = getSupabaseAdmin();
  const authHeader = req.headers.authorization;
  const token =
    typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : null;

  if (!admin || !token) {
    return { userId: null, email: null, role: 'anon', clientId: null };
  }

  const { data, error } = await admin.auth.getUser(token);
  if (error || !data?.user) {
    return { userId: null, email: null, role: 'anon', clientId: null };
  }

  const { data: profile } = await admin
    .from('user_profiles')
    .select('role, client_id')
    .eq('id', data.user.id)
    .maybeSingle();

  const role =
    (profile?.role as RequestActor['role']) ||
    (data.user.user_metadata?.role as RequestActor['role']) ||
    'client';

  let clientId = (profile?.client_id as string | null) || null;
  if (!clientId && data.user.email) {
    const { data: matchedClient } = await admin
      .from('clients')
      .select('id')
      .ilike('email', data.user.email)
      .limit(1)
      .maybeSingle();
    clientId = matchedClient?.id || null;
  }

  return {
    userId: data.user.id,
    email: data.user.email || null,
    role,
    clientId,
  };
}
