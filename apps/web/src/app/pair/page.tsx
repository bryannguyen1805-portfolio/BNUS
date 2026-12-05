'use client';

import React from 'react';
import { KeyRound, UserSearch } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useI18n } from '@/providers/LocaleProvider';

export default function PairPage() {
  const { t } = useI18n();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="space-y-1.5">
        <Badge tone="cyan">Phase 03 Auth &amp; Pairing Ready</Badge>
        <h2 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">{t.pair.title}</h2>
        <p className="text-sm text-[var(--text-secondary)]">{t.pair.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <Card className="space-y-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#08C9E8]/15 text-[#075BEE] dark:text-[#08C9E8]">
            <UserSearch className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[var(--text-primary)]">{t.pair.byUsernameTitle}</h3>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">{t.pair.byUsernameDesc}</p>
          </div>
          <Button variant="primary" className="w-full" disabled>
            {t.common.comingSoonPhase} (Phase 03)
          </Button>
        </Card>

        <Card className="space-y-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FF7FA3]/18 text-[#D6336C] dark:text-[#FF7FA3]">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[var(--text-primary)]">{t.pair.byCodeTitle}</h3>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">{t.pair.byCodeDesc}</p>
          </div>
          <Button variant="soft" className="w-full" disabled>
            {t.common.comingSoonPhase} (Phase 03)
          </Button>
        </Card>
      </div>
    </div>
  );
}
