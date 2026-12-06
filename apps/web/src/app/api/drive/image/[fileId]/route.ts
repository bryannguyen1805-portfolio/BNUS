import { NextRequest, NextResponse } from 'next/server';
import {
  createAuthedSupabaseClient,
  decryptDriveToken,
  downloadFileFromDrive,
  getGoogleDriveOAuthConfig,
  refreshGoogleDriveAccessToken,
} from '@/lib/drive/server';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ fileId: string }> }
) {
  const { fileId } = await context.params;
  const oauth = getGoogleDriveOAuthConfig(req.nextUrl.origin);
  if (!oauth.configured) {
    return NextResponse.json({ error: 'drive_not_configured' }, { status: 503 });
  }

  const spaceId =
    req.nextUrl.searchParams.get('spaceId')?.trim() ||
    req.cookies.get('bnus_space_id')?.value ||
    '';
  const authHeader = req.headers.get('authorization');
  const token = authHeader?.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : req.cookies.get('bnus_sb_at')?.value || '';

  if (!fileId || !spaceId || !token) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const supabase = createAuthedSupabaseClient(token);
  if (!supabase) {
    return NextResponse.json({ error: 'supabase_unconfigured' }, { status: 500 });
  }

  const { data: secretRows, error: rpcError } = await supabase.rpc('get_space_drive_secret', {
    target_space_id: spaceId,
  });
  const secret = Array.isArray(secretRows) ? secretRows[0] : secretRows;

  if (rpcError || !secret?.encrypted_refresh_token) {
    return NextResponse.json({ error: 'drive_not_connected' }, { status: 404 });
  }

  try {
    const refreshToken = decryptDriveToken(secret.encrypted_refresh_token);
    const accessToken = await refreshGoogleDriveAccessToken({
      refreshToken,
      clientId: oauth.clientId,
      clientSecret: oauth.clientSecret,
    });

    const driveRes = await downloadFileFromDrive(accessToken, fileId);
    if (!driveRes.ok || !driveRes.body) {
      return NextResponse.json({ error: 'drive_file_not_found' }, { status: driveRes.status || 404 });
    }

    const contentType = driveRes.headers.get('content-type') || 'image/jpeg';
    return new NextResponse(driveRes.body, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'private, max-age=3600',
      },
    });
  } catch {
    return NextResponse.json({ error: 'drive_fetch_failed' }, { status: 502 });
  }
}
