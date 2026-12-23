import crypto from 'crypto';
import { createClient } from '@supabase/supabase-js';
import { DEFAULT_DRIVE_FOLDER_NAME, DRIVE_MINIMAL_SCOPE } from '@bnus/storage-adapter';

const GOOGLE_AUTH_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token';
const GOOGLE_USERINFO_ENDPOINT = 'https://www.googleapis.com/oauth2/v2/userinfo';
const GOOGLE_DRIVE_FILES_ENDPOINT = 'https://www.googleapis.com/drive/v3/files';
const GOOGLE_DRIVE_UPLOAD_ENDPOINT = 'https://www.googleapis.com/upload/drive/v3/files';

export function getRequestOrigin(req: {
  headers: { get(name: string): string | null };
  nextUrl: { origin: string };
}): string {
  const fwdHost = req.headers.get('x-forwarded-host') || req.headers.get('host');
  const fwdProto = req.headers.get('x-forwarded-proto') || 'https';
  if (fwdHost && !fwdHost.includes('localhost') && !fwdHost.includes('127.0.0.1')) {
    return `${fwdProto.split(',')[0].trim()}://${fwdHost.split(',')[0].trim()}`;
  }
  return req.nextUrl.origin;
}

export function getGoogleDriveOAuthConfig(origin?: string) {
  const clientId =
    process.env.GOOGLE_CLIENT_ID?.trim() || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() || '';
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim() || '';
  const redirectUri =
    process.env.GOOGLE_REDIRECT_URI?.trim() ||
    (origin ? `${origin}/api/drive/callback` : '');
  return {
    configured: Boolean(clientId && clientSecret),
    clientId,
    clientSecret,
    redirectUri,
  };
}

function getEncryptionKey(): Buffer {
  const secret =
    process.env.DRIVE_TOKEN_SECRET?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.GOOGLE_CLIENT_SECRET?.trim() ||
    'bnus-byo-drive-fallback-key-2026';
  return crypto.createHash('sha256').update(secret).digest();
}

export function encryptDriveToken(plain: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getEncryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('base64url')}.${tag.toString('base64url')}.${encrypted.toString('base64url')}`;
}

export function decryptDriveToken(payload: string): string {
  const [ivB64, tagB64, dataB64] = payload.split('.');
  if (!ivB64 || !tagB64 || !dataB64) {
    throw new Error('Invalid encrypted drive token format');
  }
  const decipher = crypto.createDecipheriv(
    'aes-256-gcm',
    getEncryptionKey(),
    Buffer.from(ivB64, 'base64url')
  );
  decipher.setAuthTag(Buffer.from(tagB64, 'base64url'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataB64, 'base64url')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

export function signOAuthState(payload: { spaceId: string; userId: string; partnerEmail?: string }): string {
  const raw = Buffer.from(JSON.stringify({ ...payload, ts: Date.now() }), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getEncryptionKey()).update(raw).digest('base64url');
  return `${raw}.${sig}`;
}

export function verifyOAuthState(state: string): { spaceId: string; userId: string; partnerEmail?: string } | null {
  const [raw, sig] = state.split('.');
  if (!raw || !sig) return null;
  const expected = crypto.createHmac('sha256', getEncryptionKey()).update(raw).digest('base64url');
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(raw, 'base64url').toString('utf8')) as {
      spaceId: string;
      userId: string;
      partnerEmail?: string;
      ts: number;
    };
    if (!parsed.spaceId || !parsed.userId) return null;
    if (Date.now() - parsed.ts > 15 * 60 * 1000) return null; // 15m TTL
    return parsed;
  } catch {
    return null;
  }
}

export interface DriveFinalizePayload {
  spaceId: string;
  encryptedRefreshToken: string;
  folderId: string;
  connectedEmail: string | null;
  ts: number;
}

export function sealFinalizePayload(payload: Omit<DriveFinalizePayload, 'ts'>): string {
  return encryptDriveToken(JSON.stringify({ ...payload, ts: Date.now() }));
}

export function unsealFinalizePayload(sealed: string): DriveFinalizePayload | null {
  try {
    const parsed = JSON.parse(decryptDriveToken(sealed)) as DriveFinalizePayload;
    if (!parsed.spaceId || !parsed.encryptedRefreshToken || !parsed.folderId) return null;
    if (Date.now() - parsed.ts > 10 * 60 * 1000) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function createAuthedSupabaseClient(accessToken: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !anonKey) return null;
  return createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  });
}

export function buildGoogleDriveAuthUrl(params: {
  clientId: string;
  redirectUri: string;
  state: string;
}): string {
  const qs = new URLSearchParams({
    client_id: params.clientId,
    redirect_uri: params.redirectUri,
    response_type: 'code',
    scope: `${DRIVE_MINIMAL_SCOPE} https://www.googleapis.com/auth/userinfo.email`,
    access_type: 'offline',
    prompt: 'consent',
    include_granted_scopes: 'true',
    state: params.state,
  });
  return `${GOOGLE_AUTH_ENDPOINT}?${qs.toString()}`;
}

export async function exchangeGoogleDriveCode(params: {
  code: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}): Promise<{ accessToken: string; refreshToken?: string }> {
  const res = await fetch(GOOGLE_TOKEN_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code: params.code,
      client_id: params.clientId,
      client_secret: params.clientSecret,
      redirect_uri: params.redirectUri,
      grant_type: 'authorization_code',
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Google token exchange failed (${res.status}): ${errText}`);
  }
  const json = (await res.json()) as { access_token: string; refresh_token?: string };
  return { accessToken: json.access_token, refreshToken: json.refresh_token };
}

const driveAccessTokenCache = new Map<string, { accessToken: string; expiresAt: number }>();

export async function getCachedSpaceDriveAccessToken(params: {
  spaceId: string;
  encryptedRefreshToken: string;
  clientId: string;
  clientSecret: string;
}): Promise<string> {
  const cached = driveAccessTokenCache.get(params.spaceId);
  if (cached && cached.expiresAt > Date.now() + 60_000) {
    return cached.accessToken;
  }
  const refreshToken = decryptDriveToken(params.encryptedRefreshToken);
  const accessToken = await refreshGoogleDriveAccessToken({
    refreshToken,
    clientId: params.clientId,
    clientSecret: params.clientSecret,
  });
  driveAccessTokenCache.set(params.spaceId, {
    accessToken,
    expiresAt: Date.now() + 50 * 60 * 1000,
  });
  return accessToken;
}

export async function refreshGoogleDriveAccessToken(params: {
  refreshToken: string;
  clientId: string;
  clientSecret: string;
}): Promise<string> {
  const res = await fetch(GOOGLE_TOKEN_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      refresh_token: params.refreshToken,
      client_id: params.clientId,
      client_secret: params.clientSecret,
      grant_type: 'refresh_token',
    }),
  });
  if (!res.ok) {
    throw new Error(`Google token refresh failed (${res.status})`);
  }
  const json = (await res.json()) as { access_token: string };
  return json.access_token;
}

export async function fetchGoogleUserEmail(accessToken: string): Promise<string | null> {
  try {
    const res = await fetch(GOOGLE_USERINFO_ENDPOINT, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { email?: string };
    return json.email ?? null;
  } catch {
    return null;
  }
}

export async function ensureBnusDriveFolder(accessToken: string): Promise<string> {
  const query = encodeURIComponent(
    `name='${DEFAULT_DRIVE_FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false`
  );
  const searchRes = await fetch(
    `${GOOGLE_DRIVE_FILES_ENDPOINT}?q=${query}&fields=files(id,name)&pageSize=1`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (searchRes.ok) {
    const searchJson = (await searchRes.json()) as { files?: Array<{ id: string }> };
    if (searchJson.files && searchJson.files[0]?.id) {
      return searchJson.files[0].id;
    }
  }

  const createRes = await fetch(`${GOOGLE_DRIVE_FILES_ENDPOINT}?fields=id`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: DEFAULT_DRIVE_FOLDER_NAME,
      mimeType: 'application/vnd.google-apps.folder',
    }),
  });
  if (!createRes.ok) {
    throw new Error(`Failed to create BNUS Memories folder (${createRes.status})`);
  }
  const created = (await createRes.json()) as { id: string };
  return created.id;
}

export async function ensureDriveSubfolder(
  accessToken: string,
  parentFolderId: string,
  folderName: string
): Promise<string> {
  const safeDisplay = folderName.trim().slice(0, 80) || 'Chung';
  const safeQuery = safeDisplay.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  const query = encodeURIComponent(
    `'${parentFolderId}' in parents and name='${safeQuery}' and mimeType='application/vnd.google-apps.folder' and trashed=false`
  );
  const searchRes = await fetch(
    `${GOOGLE_DRIVE_FILES_ENDPOINT}?q=${query}&fields=files(id,name)&pageSize=1`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (searchRes.ok) {
    const searchJson = (await searchRes.json()) as { files?: Array<{ id: string }> };
    if (searchJson.files && searchJson.files[0]?.id) {
      return searchJson.files[0].id;
    }
  }

  const createRes = await fetch(`${GOOGLE_DRIVE_FILES_ENDPOINT}?fields=id`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: safeDisplay,
      mimeType: 'application/vnd.google-apps.folder',
      parents: [parentFolderId],
    }),
  });
  if (!createRes.ok) {
    throw new Error(`Failed to create subfolder ${safeDisplay} (${createRes.status})`);
  }
  const created = (await createRes.json()) as { id: string };
  return created.id;
}

export type DriveUploadCategory = 'locket' | 'booth' | 'memory' | 'cover' | 'avatar';

export async function resolveTargetDriveFolderId(
  accessToken: string,
  rootFolderId: string,
  options?: { category?: DriveUploadCategory; albumTitle?: string }
): Promise<string> {
  const category = options?.category;
  if (!category) return rootFolderId;

  if (category === 'locket') {
    return ensureDriveSubfolder(accessToken, rootFolderId, 'Locket');
  }
  if (category === 'booth') {
    return ensureDriveSubfolder(accessToken, rootFolderId, 'Together Booth');
  }
  if (category === 'cover' || category === 'avatar') {
    return ensureDriveSubfolder(accessToken, rootFolderId, 'Ảnh nền & Avatar');
  }
  if (category === 'memory') {
    const albumsRootId = await ensureDriveSubfolder(accessToken, rootFolderId, 'Album Kỷ niệm');
    if (options?.albumTitle?.trim()) {
      return ensureDriveSubfolder(accessToken, albumsRootId, options.albumTitle.trim());
    }
    return albumsRootId;
  }
  return rootFolderId;
}

export async function shareDriveFolderWithPartner(
  accessToken: string,
  folderId: string,
  partnerEmail: string
): Promise<void> {
  if (!partnerEmail || !partnerEmail.includes('@')) return;
  try {
    await fetch(
      `${GOOGLE_DRIVE_FILES_ENDPOINT}/${encodeURIComponent(folderId)}/permissions?sendNotificationEmail=false`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: 'user',
          role: 'reader',
          emailAddress: partnerEmail.trim().toLowerCase(),
        }),
      }
    );
  } catch {
    // Best-effort share; server proxy still serves images to partner
  }
}

export async function uploadBufferToDrive(params: {
  accessToken: string;
  folderId: string;
  filename: string;
  mimeType: string;
  bytes: Buffer;
}): Promise<{ fileId: string; sizeBytes: number; mimeType: string }> {
  const boundary = `bnus_boundary_${crypto.randomBytes(8).toString('hex')}`;
  const metadataPart = JSON.stringify({
    name: params.filename,
    parents: [params.folderId],
  });

  const prefix = Buffer.from(
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadataPart}\r\n` +
      `--${boundary}\r\nContent-Type: ${params.mimeType}\r\n\r\n`,
    'utf8'
  );
  const suffix = Buffer.from(`\r\n--${boundary}--`, 'utf8');
  const body = Buffer.concat([prefix, params.bytes, suffix]);

  const res = await fetch(`${GOOGLE_DRIVE_UPLOAD_ENDPOINT}?uploadType=multipart&fields=id,size,mimeType`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${params.accessToken}`,
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body,
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Google Drive upload failed (${res.status}): ${errText}`);
  }
  const json = (await res.json()) as { id: string; size?: string; mimeType?: string };
  return {
    fileId: json.id,
    sizeBytes: Number(json.size ?? params.bytes.byteLength),
    mimeType: json.mimeType ?? params.mimeType,
  };
}

export async function downloadFileFromDrive(accessToken: string, fileId: string) {
  const res = await fetch(`${GOOGLE_DRIVE_FILES_ENDPOINT}/${encodeURIComponent(fileId)}?alt=media`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  return res;
}

const driveThumbLinkCache = new Map<string, { link: string; expiresAt: number }>();

function resizeDriveThumbUrl(rawUrl: string, width: number): string {
  if (/=[sw]\d+(-[a-zA-Z0-9-]+)?$/.test(rawUrl)) {
    return rawUrl.replace(/=[sw]\d+(-[a-zA-Z0-9-]+)?$/, `=w${width}`);
  }
  if (rawUrl.includes('googleusercontent.com') && !rawUrl.includes('=w')) {
    return `${rawUrl}=w${width}`;
  }
  return rawUrl;
}

/**
 * Fetches a lightweight resized thumbnail from Google Drive (~20-60 KB) instead of
 * pulling multi-megabyte original camera files. Falls back to original `?alt=media`
 * if Drive has not generated a `thumbnailLink` yet.
 */
export async function downloadThumbnailFromDrive(
  accessToken: string,
  fileId: string,
  width: number
) {
  const clampedW = Math.max(120, Math.min(2048, Math.round(width)));
  let baseLink = driveThumbLinkCache.get(fileId);
  if (!baseLink || baseLink.expiresAt <= Date.now()) {
    const metaRes = await fetch(
      `${GOOGLE_DRIVE_FILES_ENDPOINT}/${encodeURIComponent(fileId)}?fields=thumbnailLink`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    if (metaRes.ok) {
      const meta = (await metaRes.json().catch(() => null)) as { thumbnailLink?: string } | null;
      if (meta?.thumbnailLink) {
        baseLink = {
          link: meta.thumbnailLink,
          expiresAt: Date.now() + 10 * 60 * 1000,
        };
        driveThumbLinkCache.set(fileId, baseLink);
      }
    }
  }

  if (baseLink?.link) {
    const resizedUrl = resizeDriveThumbUrl(baseLink.link, clampedW);
    let thumbRes = await fetch(resizedUrl);
    if (!thumbRes.ok && (thumbRes.status === 401 || thumbRes.status === 403)) {
      thumbRes = await fetch(resizedUrl, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
    }
    if (thumbRes.ok && thumbRes.body) {
      return thumbRes;
    }
  }

  return downloadFileFromDrive(accessToken, fileId);
}
