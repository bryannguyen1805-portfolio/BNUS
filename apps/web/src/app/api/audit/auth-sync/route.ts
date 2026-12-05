import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const ALLOWED_EVENTS = new Set(['register', 'login', 'logout', 'paired']);

interface AuditRequestBody {
  event?: string;
  email?: string;
  username?: string;
  displayName?: string;
  pairedStatus?: 'paired' | 'unpaired' | 'archived';
  planTier?: string;
  mode?: 'live' | 'sandbox';
}

function summarizeUserAgent(ua: string | null): string {
  if (!ua) return 'Unknown';
  const browser = /Edg\//i.test(ua)
    ? 'Edge'
    : /Chrome\//i.test(ua) && !/Chromium/i.test(ua)
      ? 'Chrome'
      : /Safari\//i.test(ua) && !/Chrome/i.test(ua)
        ? 'Safari'
        : /Firefox\//i.test(ua)
          ? 'Firefox'
          : 'Browser';

  const os = /iPhone|iPad|iPod/i.test(ua)
    ? 'iOS'
    : /Android/i.test(ua)
      ? 'Android'
      : /Mac OS X/i.test(ua)
        ? 'macOS'
        : /Windows/i.test(ua)
          ? 'Windows'
          : /Linux/i.test(ua)
            ? 'Linux'
            : 'Other';

  return `${browser} · ${os}`;
}

export async function POST(req: NextRequest) {
  let body: AuditRequestBody;
  try {
    body = (await req.json()) as AuditRequestBody;
  } catch {
    return NextResponse.json({ ok: false, error: 'invalid_json' }, { status: 400 });
  }

  const event = String(body.event ?? '').trim();
  if (!ALLOWED_EVENTS.has(event)) {
    return NextResponse.json({ ok: false, error: 'invalid_event' }, { status: 400 });
  }

  const webhookUrl = process.env.BNUS_SHEET_WEBHOOK_URL?.trim();
  const webhookSecret = process.env.BNUS_SHEET_WEBHOOK_SECRET?.trim();

  // Fail-open when Google Sheet webhook is not configured yet
  if (!webhookUrl || !webhookSecret) {
    return NextResponse.json({ ok: true, skipped: 'webhook_not_configured' });
  }

  let verifiedUserId = '';
  let verifiedEmail = '';
  let verifiedUsername = String(body.username ?? '').trim().slice(0, 32);
  let verifiedDisplayName = String(body.displayName ?? '').trim().slice(0, 60);

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const authHeader = req.headers.get('authorization');
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (supabaseUrl && supabaseAnonKey && bearerToken) {
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await supabase.auth.getUser(bearerToken);
    if (error || !data.user) {
      return NextResponse.json({ ok: false, error: 'invalid_token' }, { status: 401 });
    }
    verifiedUserId = data.user.id;
    verifiedEmail = (data.user.email ?? '').toLowerCase();
    verifiedUsername =
      verifiedUsername ||
      String(data.user.user_metadata?.username ?? '').trim().slice(0, 32);
    verifiedDisplayName =
      verifiedDisplayName ||
      String(data.user.user_metadata?.display_name ?? '').trim().slice(0, 60);
  } else if (event === 'register' && typeof body.email === 'string' && body.email.includes('@')) {
    // Allow unverified register event when Supabase Confirm Email is ON (no session JWT yet)
    verifiedEmail = body.email.trim().toLowerCase().slice(0, 120);
  } else if (supabaseUrl && supabaseAnonKey) {
    return NextResponse.json({ ok: false, error: 'auth_required' }, { status: 401 });
  } else {
    verifiedEmail = String(body.email ?? '').trim().toLowerCase().slice(0, 120);
  }

  // Strictly whitelist safe audit fields — NEVER forward passwords, tokens, GPS, or private notes
  const safePayload = {
    secret: webhookSecret,
    event,
    timestamp: new Date().toISOString(),
    userId: verifiedUserId,
    email: verifiedEmail,
    username: verifiedUsername,
    displayName: verifiedDisplayName,
    pairedStatus: body.pairedStatus ?? 'unpaired',
    planTier: body.planTier ?? 'free',
    deviceSummary: summarizeUserAgent(req.headers.get('user-agent')),
    mode: supabaseUrl && supabaseAnonKey ? 'live' : 'sandbox',
  };

  try {
    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(safePayload),
      redirect: 'follow',
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) {
      return NextResponse.json({ ok: false, synced: false, status: res.status }, { status: 200 });
    }
    return NextResponse.json({ ok: true, synced: true });
  } catch {
    // Non-blocking fail-open: never break user login if Google Sheets is slow/unreachable
    return NextResponse.json({ ok: false, synced: false, error: 'webhook_unreachable' }, { status: 200 });
  }
}
