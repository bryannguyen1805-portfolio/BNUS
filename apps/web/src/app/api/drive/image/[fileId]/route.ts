import { NextRequest, NextResponse } from 'next/server';
import {
  createAuthedSupabaseClient,
  downloadFileFromDrive,
  getCachedSpaceDriveAccessToken,
  getGoogleDriveOAuthConfig,
} from '@/lib/drive/server';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ fileId: string }> }
) {
  const { fileId } = await context.params;
  const etag = `"bnus-drive-${fileId}"`;
  if (req.headers.get('if-none-match') === etag) {
    return new NextResponse(null, {
      status: 304,
      headers: {
        ETag: etag,
        'Cache-Control': 'private, max-age=31536000, immutable',
      },
    });
  }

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
    return NextResponse.json(
      { error: 'unauthorized' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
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
    return NextResponse.json(
      { error: 'drive_not_connected' },
      { status: 404, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  try {
    const accessToken = await getCachedSpaceDriveAccessToken({
      spaceId,
      encryptedRefreshToken: secret.encrypted_refresh_token,
      clientId: oauth.clientId,
      clientSecret: oauth.clientSecret,
    });

    const driveRes = await downloadFileFromDrive(accessToken, fileId);
    if (!driveRes.ok || !driveRes.body) {
      return NextResponse.json(
        { error: 'drive_file_not_found' },
        { status: driveRes.status || 404, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const contentType = driveRes.headers.get('content-type') || 'image/jpeg';
    return new NextResponse(driveRes.body, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        ETag: etag,
        'Cache-Control': 'private, max-age=31536000, immutable',
      },
    });
  } catch {
    return NextResponse.json({ error: 'drive_fetch_failed' }, { status: 502 });
  }
}
