import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { dispatchWebPush } from '@/lib/notifications/pushServer';

export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !anonKey) {
    return NextResponse.json({ ok: false, error: 'supabase_unconfigured' }, { status: 500 });
  }

  const supabase = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await supabase.rpc('run_couple_scheduled_notifications');
  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  const rows = Array.isArray(data) ? data : [];
  let pushed = 0;
  for (const row of rows) {
    if (row?.web_push_enabled && row?.push_subscription) {
      const ok = await dispatchWebPush({
        subscription: row.push_subscription,
        title: String(row.title ?? 'bnus.'),
        body: String(row.body ?? ''),
        url: row.kind === 'daily_question' ? '/#today-rituals' : '/',
        hideLockscreenDetails: Boolean(row.hide_lockscreen_details),
      });
      if (ok) pushed += 1;
    }
  }

  return NextResponse.json({ ok: true, created: rows.length, pushed });
}
