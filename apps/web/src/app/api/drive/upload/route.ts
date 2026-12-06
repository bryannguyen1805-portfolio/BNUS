import { NextRequest, NextResponse } from 'next/server';
import {
  createAuthedSupabaseClient,
  decryptDriveToken,
  getGoogleDriveOAuthConfig,
  refreshGoogleDriveAccessToken,
  resolveTargetDriveFolderId,
  uploadBufferToDrive,
  type DriveUploadCategory,
} from '@/lib/drive/server';

function parseDataUrl(dataUrl: string): { mimeType: string; bytes: Buffer } | null {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return null;
  return {
    mimeType: match[1],
    bytes: Buffer.from(match[2], 'base64'),
  };
}

export async function POST(req: NextRequest) {
  const oauth = getGoogleDriveOAuthConfig(req.nextUrl.origin);
  if (!oauth.configured) {
    return NextResponse.json({ ok: false, error: 'drive_not_configured' }, { status: 503 });
  }

  const authHeader = req.headers.get('authorization');
  const token = authHeader?.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : req.cookies.get('bnus_sb_at')?.value || '';

  if (!token) {
    return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 });
  }

  const supabase = createAuthedSupabaseClient(token);
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'supabase_unconfigured' }, { status: 500 });
  }

  let spaceId = req.cookies.get('bnus_space_id')?.value || '';
  let filename = `bnus-${Date.now()}.jpg`;
  let mimeType = 'image/jpeg';
  let bytes: Buffer | null = null;
  let category: DriveUploadCategory | undefined;
  let albumTitle: string | undefined;

  const contentType = req.headers.get('content-type') || '';
  if (contentType.includes('multipart/form-data')) {
    const form = await req.formData();
    const file = form.get('file');
    const formSpaceId = form.get('spaceId');
    const formFilename = form.get('filename');
    const formCategory = form.get('category');
    const formAlbumTitle = form.get('albumTitle');
    if (typeof formSpaceId === 'string' && formSpaceId.trim()) spaceId = formSpaceId.trim();
    if (typeof formCategory === 'string' && formCategory.trim()) {
      category = formCategory.trim() as DriveUploadCategory;
    }
    if (typeof formAlbumTitle === 'string' && formAlbumTitle.trim()) {
      albumTitle = formAlbumTitle.trim();
    }
    if (file instanceof File) {
      filename = (typeof formFilename === 'string' && formFilename.trim()) || file.name || filename;
      mimeType = file.type || mimeType;
      bytes = Buffer.from(await file.arrayBuffer());
    }
  } else {
    const body = (await req.json()) as {
      spaceId?: string;
      filename?: string;
      dataUrl?: string;
      category?: DriveUploadCategory;
      albumTitle?: string;
    };
    if (body.spaceId?.trim()) spaceId = body.spaceId.trim();
    if (body.filename?.trim()) filename = body.filename.trim();
    if (body.category) category = body.category;
    if (body.albumTitle?.trim()) albumTitle = body.albumTitle.trim();
    if (body.dataUrl) {
      const parsed = parseDataUrl(body.dataUrl);
      if (parsed) {
        mimeType = parsed.mimeType;
        bytes = parsed.bytes;
      }
    }
  }

  if (!spaceId || !bytes || bytes.byteLength === 0) {
    return NextResponse.json({ ok: false, error: 'invalid_payload' }, { status: 400 });
  }

  const { data: secretRows, error: rpcError } = await supabase.rpc('get_space_drive_secret', {
    target_space_id: spaceId,
  });
  const secret = Array.isArray(secretRows) ? secretRows[0] : secretRows;

  if (rpcError || !secret?.encrypted_refresh_token || !secret?.drive_folder_id) {
    return NextResponse.json({ ok: false, error: 'drive_not_connected' }, { status: 409 });
  }

  try {
    const refreshToken = decryptDriveToken(secret.encrypted_refresh_token);
    const accessToken = await refreshGoogleDriveAccessToken({
      refreshToken,
      clientId: oauth.clientId,
      clientSecret: oauth.clientSecret,
    });

    const targetFolderId = await resolveTargetDriveFolderId(accessToken, secret.drive_folder_id, {
      category,
      albumTitle,
    });

    const uploaded = await uploadBufferToDrive({
      accessToken,
      folderId: targetFolderId,
      filename,
      mimeType,
      bytes,
    });

    return NextResponse.json({
      ok: true,
      fileId: uploaded.fileId,
      imageUrl: `/api/drive/image/${encodeURIComponent(uploaded.fileId)}?spaceId=${encodeURIComponent(spaceId)}`,
      sizeBytes: uploaded.sizeBytes,
      mimeType: uploaded.mimeType,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'drive_upload_failed';
    return NextResponse.json({ ok: false, error: msg }, { status: 502 });
  }
}
