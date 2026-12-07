import { NextRequest, NextResponse } from 'next/server';
import {
  createAuthedSupabaseClient,
  encryptDriveToken,
  ensureBnusDriveFolder,
  exchangeGoogleDriveCode,
  fetchGoogleUserEmail,
  getGoogleDriveOAuthConfig,
  getRequestOrigin,
  sealFinalizePayload,
  shareDriveFolderWithPartner,
  verifyOAuthState,
} from '@/lib/drive/server';

export async function GET(req: NextRequest) {
  const origin = getRequestOrigin(req);
  const code = req.nextUrl.searchParams.get('code')?.trim();
  const stateParam = req.nextUrl.searchParams.get('state')?.trim();
  const oauthError = req.nextUrl.searchParams.get('error')?.trim();

  if (oauthError || !code || !stateParam) {
    console.error('[drive/callback] missing code/state or oauth error:', oauthError);
    return NextResponse.redirect(`${origin}/settings?drive=cancelled`);
  }

  const state = verifyOAuthState(stateParam);
  if (!state) {
    console.error('[drive/callback] invalid_state');
    return NextResponse.redirect(`${origin}/settings?drive=invalid_state`);
  }

  const oauth = getGoogleDriveOAuthConfig(origin);
  if (!oauth.configured) {
    console.error('[drive/callback] not_configured');
    return NextResponse.redirect(`${origin}/settings?drive=not_configured`);
  }

  try {
    const tokens = await exchangeGoogleDriveCode({
      code,
      clientId: oauth.clientId,
      clientSecret: oauth.clientSecret,
      redirectUri: oauth.redirectUri,
    });

    if (!tokens.refreshToken) {
      console.error('[drive/callback] missing_refresh_token');
      return NextResponse.redirect(`${origin}/settings?drive=missing_refresh_token`);
    }

    const [folderId, connectedEmail] = await Promise.all([
      ensureBnusDriveFolder(tokens.accessToken),
      fetchGoogleUserEmail(tokens.accessToken),
    ]);

    if (state.partnerEmail) {
      await shareDriveFolderWithPartner(tokens.accessToken, folderId, state.partnerEmail);
    }

    const encrypted = encryptDriveToken(tokens.refreshToken);
    const token = req.cookies.get('bnus_sb_at')?.value || '';
    const supabase = token ? createAuthedSupabaseClient(token) : null;

    if (supabase) {
      const { error: rpcError } = await supabase.rpc('upsert_space_drive_secret', {
        target_space_id: state.spaceId,
        p_encrypted_refresh_token: encrypted,
        p_drive_folder_id: folderId,
        p_connected_email: connectedEmail,
      });

      if (!rpcError) {
        return NextResponse.redirect(`${origin}/settings?drive=connected`);
      }
      console.error('[drive/callback] rpcError, falling back to finalize:', rpcError.message);
    }

    // Fallback when cross-site redirect drops HttpOnly cookie or token needs browser refresh
    const sealed = sealFinalizePayload({
      spaceId: state.spaceId,
      encryptedRefreshToken: encrypted,
      folderId,
      connectedEmail,
    });
    return NextResponse.redirect(
      `${origin}/settings?drive=finalize&p=${encodeURIComponent(sealed)}`
    );
  } catch (err) {
    console.error('[drive/callback] oauth_failed:', err);
    return NextResponse.redirect(`${origin}/settings?drive=oauth_failed`);
  }
}
