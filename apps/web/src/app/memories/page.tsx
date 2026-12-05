'use client';

import React, { useState } from 'react';
import { Cloud, ImagePlus, Images, Lock } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useI18n } from '@/providers/LocaleProvider';

export default function MemoriesPage() {
  const { locale, t, formatDate } = useI18n();
  const [view, setView] = useState<'timeline' | 'albums'>('timeline');

  const items = [
    {
      id: 1,
      title: locale === 'vi' ? 'Chuyến đi Đà Lạt cuối thu' : 'Late Autumn Trip to Da Lat',
      caption: locale === 'vi' ? 'Quang Trí & Minh Thư uống cacao nóng lúc 6h sáng' : 'Bryan & Krystal hot cocoa at 6 AM',
      date: '2026-12-02',
      grad: 'linear-gradient(135deg, #08C9E8 0%, #075BEE 58%, #FF7FA3 100%)',
    },
    {
      id: 2,
      title: locale === 'vi' ? 'Date tối Quận 7 — Hồ Bán Nguyệt' : 'District 7 Night Date — Crescent Lake',
      caption: locale === 'vi' ? "Đi dạo gió mát rồi ghé Pizza 4P's Phú Mỹ Hưng" : "Evening walk & Pizza 4P's",
      date: '2026-11-24',
      grad: 'linear-gradient(135deg, #152C49 0%, #075BEE 55%, #08C9E8 100%)',
    },
    {
      id: 3,
      title: locale === 'vi' ? 'Food tour Quận 5 — Chè Hà Ký' : 'District 5 Food Tour — Ha Ky Dessert',
      caption: locale === 'vi' ? 'Ăn no căng bụng vẫn ghé thêm chè!' : 'Super full yet still stopped for dessert!',
      date: '2026-11-15',
      grad: 'linear-gradient(135deg, #FF7FA3 0%, #075BEE 65%, #08C9E8 100%)',
    },
  ];

  return (
    <div className="space-y-5 lg:space-y-6">
      <Card className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
            <Cloud className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[var(--text-primary)]">{t.memories.driveStatusTitle}</h2>
            <p className="text-xs text-[var(--text-muted)]">{t.memories.driveStatusDesc}</p>
          </div>
        </div>
        <Button variant="primary" size="sm">
          <ImagePlus className="h-4 w-4" />
          {t.memories.uploadAction}
        </Button>
      </Card>

      <div className="flex items-center gap-2">
        <Button variant={view === 'timeline' ? 'primary' : 'soft'} size="sm" onClick={() => setView('timeline')}>
          <Images className="h-4 w-4" />
          {t.memories.tabTimeline}
        </Button>
        <Button variant={view === 'albums' ? 'primary' : 'soft'} size="sm" onClick={() => setView('albums')}>
          {t.memories.tabAlbums}
        </Button>
      </div>

      {/* Desktop 3-column Gallery Grid */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <Card key={item.id} className="overflow-hidden p-0">
            <div className="flex h-48 items-end p-5 text-white" style={{ background: item.grad }}>
              <div>
                <h3 className="text-base font-bold">{item.title}</h3>
                <p className="text-xs opacity-90">{formatDate(item.date)} · WebP ~400 KB</p>
              </div>
            </div>
            <div className="space-y-3 p-4">
              <p className="text-sm text-[var(--text-secondary)]">{item.caption}</p>
              <div className="flex items-center justify-between">
                <Badge tone="cyan">
                  <Lock className="h-3 w-3" />
                  {t.memories.sharedTag}
                </Badge>
                <span className="text-xs font-medium text-[var(--text-muted)]">Google Drive</span>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
