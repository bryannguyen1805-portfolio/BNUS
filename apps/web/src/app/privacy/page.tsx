'use client';

import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { useI18n } from '@/providers/LocaleProvider';

export default function PrivacyPage() {
  const { locale, t } = useI18n();

  return (
    <div className="mx-auto max-w-3xl">
      <Card className="space-y-5 p-6 lg:p-8">
        <div className="space-y-2">
          <Badge tone="cyan">
            <ShieldCheck className="h-3.5 w-3.5" />
            {t.legal.privacyUpdated}
          </Badge>
          <h2 className="text-2xl font-extrabold text-[var(--text-primary)]">{t.legal.privacyHeading}</h2>
        </div>

        <div className="space-y-3 text-sm leading-relaxed text-[var(--text-secondary)]">
          {locale === 'vi' ? (
            <>
              <p>1. <strong>Vị trí cá nhân (Dữ liệu nhạy cảm theo Nghị định 13/2023/NĐ-CP):</strong> Chia sẻ vị trí mặc định TẮT, không theo dõi ẩn, không lưu lịch sử di chuyển và người dùng có toàn quyền dừng bất kỳ lúc nào.</p>
              <p>2. <strong>Hình ảnh kỷ niệm (BYO Google Drive):</strong> Ảnh được lưu trực tiếp trong Google Drive riêng của cặp đôi với quyền tối thiểu <code>drive.file</code> (BNUS không truy cập các tập tin cá nhân khác trên Drive).</p>
              <p>3. <strong>Vòng đời dữ liệu (9A):</strong> Rời Couple Space sẽ ngắt chia sẻ vị trí ngay và chuyển trạng thái chỉ đọc 30 ngày; xóa tài khoản chờ khôi phục 14 ngày trước khi xóa cứng vĩnh viễn.</p>
            </>
          ) : (
            <>
              <p>1. <strong>Location Data (Sensitive Personal Data under Decree 13/2023/ND-CP):</strong> Location sharing is OFF by default, with zero hidden tracking, zero stored location history, and unilateral off-switch control.</p>
              <p>2. <strong>Memories Media (BYO Google Drive):</strong> Photos are stored directly in your couple’s Google Drive using the minimal <code>drive.file</code> scope (BNUS never accesses unrelated Drive files).</p>
              <p>3. <strong>Data Lifecycle (9A):</strong> Leaving a Couple Space stops location sharing immediately and archives metadata read-only for 30 days; account deletion provides a 14-day recovery window before permanent hard deletion.</p>
            </>
          )}
        </div>
      </Card>
    </div>
  );
}
