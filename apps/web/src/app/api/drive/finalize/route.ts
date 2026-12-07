import { NextRequest, NextResponse } from 'next/server';
import { createAuthedSupabaseClient, unsealFinalizePayload } from '@/lib/drive/server';

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  const token = authHeader?.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : req.cookies.get('bnus_sb_at')?.value || '';

  if (!token) {
    return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 });
  }

  let body: { payload?: string };
  try {
    body = (await req.json()) as { payload?: string };
  } catch {
    return NextResponse.json({ ok: false, error: 'invalid_json' }, { status: 400 });
  }

  const parsed = body.payload ? unsealFinalizePayload(body.payload) : null;
  if (!parsed) {
    return NextResponse.json({ ok: false, error: 'invalid_or_expired_payload' }, { status: 400 });
  }

  const supabase = createAuthedSupabaseClient(token);
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'supabase_unconfigured' }, { status: 500 });
  }

  const { error } = await supabase.rpc('upsert_space_drive_secret', {
    target_space_id: parsed.spaceId,
    p_encrypted_refresh_token: parsed.encryptedRefreshToken,
    p_drive_folder_id: parsed.folderId,
    p_connected_email: parsed.connectedEmail,
  });

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set('bnus_sb_at', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
  res.cookies.set('bnus_space_id', parsed.spaceId, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}
