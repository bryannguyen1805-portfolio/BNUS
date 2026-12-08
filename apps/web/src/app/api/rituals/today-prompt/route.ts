import { NextRequest, NextResponse } from 'next/server';
import { getTodayIsoInTimezone } from '@bnus/core';
import { getDailyPrompt365ForDate } from '@/lib/rituals/dailyPromptPool365';

export async function GET(req: NextRequest) {
  const dateParam = req.nextUrl.searchParams.get('date')?.trim();
  const isoDate =
    dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)
      ? dateParam
      : getTodayIsoInTimezone('Asia/Ho_Chi_Minh');

  const prompt = getDailyPrompt365ForDate(isoDate);
  return NextResponse.json(
    { ok: true, date: isoDate, prompt },
    {
      headers: {
        'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
      },
    }
  );
}
