import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { NextRequest } from 'next/server';
import { POST } from '../route';

describe('POST /api/audit/auth-sync', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.restoreAllMocks();
    delete process.env.BNUS_SHEET_WEBHOOK_URL;
    delete process.env.BNUS_SHEET_WEBHOOK_SECRET;
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('rejects invalid event names with 400', async () => {
    const req = new NextRequest('http://localhost:3050/api/audit/auth-sync', {
      method: 'POST',
      body: JSON.stringify({ event: 'delete_everything' }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it('fails open when Google Sheet webhook is not configured yet', async () => {
    const req = new NextRequest('http://localhost:3050/api/audit/auth-sync', {
      method: 'POST',
      body: JSON.stringify({ event: 'login', email: 'test@bnus.app' }),
    });
    const res = await POST(req);
    const json = await res.json();
    expect(res.status).toBe(200);
    expect(json.ok).toBe(true);
    expect(json.skipped).toBe('webhook_not_configured');
  });

  it('whitelists safe fields only and NEVER forwards passwords or private data', async () => {
    process.env.BNUS_SHEET_WEBHOOK_URL = 'https://script.google.com/macros/s/test/exec';
    process.env.BNUS_SHEET_WEBHOOK_SECRET = 'bnus-test-secret';

    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const req = new NextRequest('http://localhost:3050/api/audit/auth-sync', {
      method: 'POST',
      headers: { 'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/130.0.0.0' },
      body: JSON.stringify({
        event: 'login',
        email: 'bryan@bnus.app',
        username: 'bryan.tri',
        displayName: 'Quang Trí',
        password: 'SuperSecretPassword123!',
        gpsLat: 10.7289,
      }),
    });

    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.synced).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const forwardedBody = JSON.parse(String(fetchMock.mock.calls[0][1]?.body));
    expect(forwardedBody.email).toBe('bryan@bnus.app');
    expect(forwardedBody.deviceSummary).toBe('Chrome · macOS');
    expect(forwardedBody.password).toBeUndefined();
    expect(forwardedBody.gpsLat).toBeUndefined();
  });
});
