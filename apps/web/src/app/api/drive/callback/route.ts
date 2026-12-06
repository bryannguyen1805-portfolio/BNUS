import { NextRequest, NextResponse } from 'next/server';
import {
  createAuthedSupabaseClient,
  encryptDriveToken,
  ensureBnusDriveFolder,
  exchangeGoogleDriveCode,
  fetchGoogleUserEmail,
  getGoogleDriveOAuthConfig,
  shareDriveFolderWithPartner,
  verifyOAuthState,
} from '@/lib/drive/server';

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const code = req.nextUrl.searchParams.get('code')?.trim();
  const stateParam = req.nextUrl.searchParams.get('state')?.trim();
  const oauthError = req.nextUrl.searchParams.get('error')?.trim();

  if (oauthError || !code || !stateParam) {
    return NextResponse.redirect(`${origin}/settings?drive=cancelled`);
  }

  const state = verifyOAuthState(stateParam);
  if (!state) {
    return NextResponse.redirect(`${origin}/settings?drive=invalid_state`);
  }

  const oauth = getGoogleDriveOAuthConfig(origin);
  if (!oauth.configured) {
    return NextResponse.redirect(`${origin}/settings?drive=not_configured`);
  }

  const token = req.cookies.get('bnus_sb_at')?.value || '';
  const supabase = token ? createAuthedSupabaseClient(token) : null;
  if (!supabase) {
    return NextResponse.redirect(`${origin}/settings?drive=unauthorized`);
  }

  try {
    const tokens = await exchangeGoogleDriveCode({
      code,
      clientId: oauth.clientId,
      clientSecret: oauth.clientSecret,
      redirectUri: oauth.redirectUri,
    });

    if (!tokens.refreshToken) {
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
    const { error: rpcError } = await supabase.rpc('upsert_space_drive_secret', {
      target_space_id: state.spaceId,
      p_encrypted_refresh_token: encrypted,
      p_drive_folder_id: folderId,
      p_connected_email: connectedEmail,
    });

    if (rpcError) {
      return NextResponse.redirect(`${origin}/settings?drive=save_error`);
    }

    return NextResponse.redirect(`${origin}/settings?drive=connected`);
  } catch {
    return NextResponse.redirect(`${origin}/settings?drive=oauth_failed`);
  }
}
