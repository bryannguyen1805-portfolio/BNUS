'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, HeartHandshake, MapPinOff, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useTheme } from '@/providers/ThemeProvider';
import { useI18n } from '@/providers/LocaleProvider';

export default function OnboardingPage() {
  const { resolvedTheme } = useTheme();
  const { t } = useI18n();

  const steps = [
    { icon: HeartHandshake, title: t.onboarding.step1Title, desc: t.onboarding.step1Desc },
    { icon: MapPinOff, title: t.onboarding.step2Title, desc: t.onboarding.step2Desc },
    { icon: ShieldCheck, title: t.onboarding.step3Title, desc: t.onboarding.step3Desc },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Card elevated className="bnus-hero-surface flex flex-col items-center p-8 text-center lg:p-12">
        <BrandLogo variant="stacked" theme={resolvedTheme} className="h-24 w-auto" />
        <h2 className="mt-5 text-2xl font-extrabold tracking-tight text-[var(--text-primary)] lg:text-3xl">
          {t.onboarding.title}
        </h2>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--text-secondary)]">
          {t.onboarding.subtitle}
        </p>
        <div className="mt-6">
          <Link href="/pair">
            <Button variant="primary">
              {t.onboarding.ctaStart}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {steps.map((step) => {
          const Icon = step.icon;
          return (
            <Card key={step.title} className="space-y-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#08C9E8]/15 text-[#075BEE] dark:text-[#08C9E8]">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="text-sm font-bold text-[var(--text-primary)]">{step.title}</h3>
              <p className="text-xs leading-relaxed text-[var(--text-muted)]">{step.desc}</p>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
