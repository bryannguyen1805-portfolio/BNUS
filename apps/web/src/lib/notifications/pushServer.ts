import * as webpush from 'web-push';

let vapidInitialized = false;

function ensureVapidConfigured(): boolean {
  if (vapidInitialized) return true;
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
  if (!publicKey || !privateKey) {
    console.error('[pushServer] Missing VAPID keys');
    return false;
  }
  webpush.setVapidDetails('mailto:reminders@bryanportfolio.io.vn', publicKey, privateKey);
  vapidInitialized = true;
  return true;
}

export async function dispatchWebPush(params: {
  subscription: unknown;
  title: string;
  body: string;
  url?: string;
  hideLockscreenDetails?: boolean;
}): Promise<boolean> {
  if (!ensureVapidConfigured() || !params.subscription) return false;
  try {
    await webpush.sendNotification(
      params.subscription as webpush.PushSubscription,
      JSON.stringify({
        title: params.title,
        body: params.body,
        url: params.url || '/',
      })
    );
    return true;
  } catch (err) {
    console.error('[pushServer] sendNotification failed:', err instanceof Error ? err.message : err);
    return false;
  }
}
