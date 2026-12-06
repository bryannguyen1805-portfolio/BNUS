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
      <div className="mx-auto w-full max-w-6xl space-y-6 xl:grid xl:grid-cols-[minmax(360px,430px)_minmax(0,1fr)] xl:items-start xl:gap-6 xl:space-y-0">
        {/* Left Column (Desktop) / First Screen (Mobile): Couple Hero + 1-Tap Locket Button + Tactile Heart Pulse */}
        <div className="xl:sticky xl:top-6">
          <CoupleHeroBanner />
        </div>

        {/* Right Column (Desktop) / Below the Fold (Mobile): Today's Rituals */}
        <div id="today-rituals" className="scroll-mt-20 space-y-5 px-4 lg:px-0">
          <TodaysFrameCard />
          <DailyQuestionCard />
          <OnThisDayAndRhythm />
        </div>
      </div>
    </CoupleSpaceGate>
  );
}
