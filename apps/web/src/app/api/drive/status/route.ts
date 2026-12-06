import { NextRequest, NextResponse } from 'next/server';
import { createAuthedSupabaseClient, getGoogleDriveOAuthConfig } from '@/lib/drive/server';

export async function GET(req: NextRequest) {
  const oauth = getGoogleDriveOAuthConfig(req.nextUrl.origin);
  const spaceId = req.nextUrl.searchParams.get('spaceId')?.trim() || '';
  const authHeader = req.headers.get('authorization');
  const token = authHeader?.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : req.cookies.get('bnus_sb_at')?.value || '';

  if (!token || !spaceId) {
    return NextResponse.json({
      configured: oauth.configured,
      connected: false,
      folderId: null,
      folderName: 'BNUS Memories',
      connectedEmail: null,
    });
  }

  const supabase = createAuthedSupabaseClient(token);
  if (!supabase) {
    return NextResponse.json({
      configured: oauth.configured,
      connected: false,
      folderId: null,
      folderName: 'BNUS Memories',
      connectedEmail: null,
    });
  }

  const { data: configRow } = await supabase
    .from('space_storage_configs')
    .select('drive_folder_id, drive_folder_name, connected_email')
    .eq('space_id', spaceId)
    .maybeSingle();

  const res = NextResponse.json({
    configured: oauth.configured,
    connected: Boolean(configRow?.drive_folder_id),
    folderId: configRow?.drive_folder_id ?? null,
    folderName: configRow?.drive_folder_name ?? 'BNUS Memories',
    connectedEmail: configRow?.connected_email ?? null,
  });

  // Persist HttpOnly session & active space cookies so <img src="/api/drive/image/..."> authenticates seamlessly
  res.cookies.set('bnus_sb_at', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
  res.cookies.set('bnus_space_id', spaceId, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });

  return res;
}
