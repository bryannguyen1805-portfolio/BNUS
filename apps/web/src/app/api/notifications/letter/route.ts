import { NextRequest, NextResponse } from 'next/server';
import { createAuthedSupabaseClient } from '@/lib/drive/server';
import { dispatchWebPush } from '@/lib/notifications/pushServer';

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 });
  }

  let body: {
    spaceId?: string;
    recipientId?: string;
    senderName?: string;
    recipientName?: string;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: 'invalid_json' }, { status: 400 });
  }

  const spaceId = body.spaceId?.trim();
  const recipientId = body.recipientId?.trim();
  const senderName = body.senderName?.trim() || 'Người ấy';
  const recipientName = body.recipientName?.trim() || 'bạn';

  if (!spaceId || !recipientId) {
    return NextResponse.json({ ok: false, error: 'invalid_payload' }, { status: 400 });
  }

  const title = `${senderName} vừa gửi một lá thư cho ${recipientName} đó`;
  const notifBody = 'Mở Hộp thư trên bnus. để đọc nhé';

  const supabase = createAuthedSupabaseClient(token);
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'supabase_unconfigured' }, { status: 500 });
  }

  const { data, error } = await supabase.rpc('send_couple_notification', {
    target_space_id: spaceId,
    p_recipient_id: recipientId,
    p_kind: 'memory_shared',
    p_title: title,
    p_body: notifBody,
  });

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
  }

  const row = Array.isArray(data) ? data[0] : data;
  let pushed = false;
  if (row?.web_push_enabled && row?.push_subscription) {
    pushed = await dispatchWebPush({
      subscription: row.push_subscription,
      title,
      body: notifBody,
      url: '/days',
      hideLockscreenDetails: Boolean(row.hide_lockscreen_details),
    });
  }

  return NextResponse.json({ ok: true, pushed });
}
