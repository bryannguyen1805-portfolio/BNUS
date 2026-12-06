'use client';

import React from 'react';
import { CoupleHeroBanner } from '@/components/home/CoupleHeroBanner';
import { TactilePulseBar } from '@/components/rituals/TactilePulseBar';
import { DailyQuestionCard } from '@/components/rituals/DailyQuestionCard';
import { TodaysFrameCard } from '@/components/rituals/TodaysFrameCard';
import { OnThisDayAndRhythm } from '@/components/rituals/OnThisDayAndRhythm';
import { CoupleSpaceGate } from '@/components/auth/CoupleSpaceGate';

export default function TodayHomePage() {
  return (
    <CoupleSpaceGate>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
        {/* Left 6 cols: Full-Bleed Couple Hero Wallpaper + Tactile Pulse + Weekly Rhythm */}
        <div className="space-y-5 lg:col-span-6">
          <CoupleHeroBanner />
          <TactilePulseBar />
          <OnThisDayAndRhythm />
        </div>

        {/* Right 6 cols: Locket-style Today's Frame + Daily Question (30s Daily Rituals) */}
        <div className="space-y-5 lg:col-span-6">
          <TodaysFrameCard />
          <DailyQuestionCard />
        </div>
      </div>
    </CoupleSpaceGate>
  );
}
