import { NextRequest, NextResponse } from 'next/server';
import {
  buildGoogleDriveAuthUrl,
  createAuthedSupabaseClient,
  getGoogleDriveOAuthConfig,
  signOAuthState,
} from '@/lib/drive/server';

export async function GET(req: NextRequest) {
  const oauth = getGoogleDriveOAuthConfig(req.nextUrl.origin);
  if (!oauth.configured) {
    return NextResponse.redirect(`${req.nextUrl.origin}/settings?drive=not_configured`);
  }

  const spaceId = req.nextUrl.searchParams.get('spaceId')?.trim() || '';
  const partnerEmail = req.nextUrl.searchParams.get('partnerEmail')?.trim() || '';
  const token =
    req.nextUrl.searchParams.get('token')?.trim() ||
    req.cookies.get('bnus_sb_at')?.value ||
    '';

  if (!spaceId || !token) {
    return NextResponse.redirect(`${req.nextUrl.origin}/settings?drive=unauthorized`);
  }

  const supabase = createAuthedSupabaseClient(token);
  if (!supabase) {
    return NextResponse.redirect(`${req.nextUrl.origin}/settings?drive=unauthorized`);
  }
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return NextResponse.redirect(`${req.nextUrl.origin}/settings?drive=unauthorized`);
  }

  const state = signOAuthState({
    spaceId,
    userId: userData.user.id,
    partnerEmail: partnerEmail || undefined,
  });

  const authUrl = buildGoogleDriveAuthUrl({
    clientId: oauth.clientId,
    redirectUri: oauth.redirectUri,
    state,
  });

  const res = NextResponse.redirect(authUrl);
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
