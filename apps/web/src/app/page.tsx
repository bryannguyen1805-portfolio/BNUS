'use client';

import React from 'react';
import { CoupleHeroBanner } from '@/components/home/CoupleHeroBanner';
import { DailyQuestionCard } from '@/components/rituals/DailyQuestionCard';
import { TodaysFrameCard } from '@/components/rituals/TodaysFrameCard';
import { OnThisDayAndRhythm } from '@/components/rituals/OnThisDayAndRhythm';
import { CoupleSpaceGate } from '@/components/auth/CoupleSpaceGate';

export default function TodayHomePage() {
  return (
    <CoupleSpaceGate>
      <div className="mx-auto max-w-4xl space-y-6">
        {/* First Screen: Full-Space Couple Hero + 1-Tap Locket Button + Tactile Heart Pulse */}
        <CoupleHeroBanner />

        {/* Below the Fold: Today's Rituals (2 Snaps Side-by-Side, Daily Question, Weekly Rhythm) */}
        <div id="today-rituals" className="scroll-mt-20 space-y-5 px-4 lg:px-0">
          <TodaysFrameCard />
          <DailyQuestionCard />
          <OnThisDayAndRhythm />
        </div>
      </div>
    </CoupleSpaceGate>
  );
}
