import { NextResponse } from 'next/server';
import { getDueAnniversaryReminders, type ReminderCandidate } from '@bnus/core';

/**
 * Policy 8A+: Anniversary Email Digest Hook (7d, 1d, 0d).
 * Uses Resend (Free 3,000 emails/month) when RESEND_API_KEY is configured;
 * returns a clean dry-run preview when running locally without email keys.
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      recipientEmail?: string;
      milestones?: ReminderCandidate[];
      todayIso?: string;
    };

    const due = getDueAnniversaryReminders(body.milestones ?? [], body.todayIso);
    if (!due.length) {
      return NextResponse.json({ ok: true, sent: 0, due: [] });
    }

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey || !body.recipientEmail) {
      return NextResponse.json({
        ok: true,
        mode: 'dry_run',
        dueCount: due.length,
        due,
      });
    }

    const subject = `bnus. — Nhắc ngày kỷ niệm sắp tới (${due[0].title})`;
    const html = `
      <div style="font-family:sans-serif;max-width:520px;margin:0 auto;color:#152C49">
        <h2 style="color:#075BEE">bnus. — Just us, always.</h2>
        <p>Hai bạn sắp đến cột mốc đáng nhớ:</p>
        <ul>
          ${due.map((m) => `<li><strong>${m.title}</strong> (${m.daysLeft === 0 ? 'Hôm nay!' : `Còn ${m.daysLeft} ngày`})</li>`).join('')}
        </ul>
      </div>
    `;

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'bnus. <reminders@bryanportfolio.io.vn>',
        to: [body.recipientEmail],
        subject,
        html,
      }),
    });

    if (!res.ok) {
      return NextResponse.json({ ok: false, error: `Resend API error (${res.status})` }, { status: 502 });
    }
    return NextResponse.json({ ok: true, mode: 'live', sent: due.length, due });
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request payload' }, { status: 400 });
  }
}
