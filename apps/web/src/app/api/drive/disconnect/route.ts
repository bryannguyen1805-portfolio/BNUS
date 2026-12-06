import { NextRequest, NextResponse } from 'next/server';
import { createAuthedSupabaseClient } from '@/lib/drive/server';

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  const token = authHeader?.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : req.cookies.get('bnus_sb_at')?.value || '';

  let spaceId = req.cookies.get('bnus_space_id')?.value || '';
  try {
    const body = (await req.json()) as { spaceId?: string };
    if (body.spaceId) spaceId = body.spaceId.trim();
  } catch {
    // optional body
  }

  if (!token || !spaceId) {
    return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 });
  }

  const supabase = createAuthedSupabaseClient(token);
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'supabase_unconfigured' }, { status: 500 });
  }

  const { error } = await supabase.rpc('clear_space_drive_secret', {
    target_space_id: spaceId,
  });

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
