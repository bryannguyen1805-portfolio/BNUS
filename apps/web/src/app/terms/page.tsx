'use client';

import React from 'react';
import { FileText } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { useI18n } from '@/providers/LocaleProvider';

export default function TermsPage() {
  const { locale, t } = useI18n();

  return (
    <div className="mx-auto max-w-3xl">
      <Card className="space-y-5 p-6 lg:p-8">
        <div className="space-y-2">
          <Badge tone="rose">
            <FileText className="h-3.5 w-3.5" />
            {t.legal.termsUpdated}
          </Badge>
          <h2 className="text-2xl font-extrabold text-[var(--text-primary)]">{t.legal.termsHeading}</h2>
        </div>

        <div className="space-y-3 text-sm leading-relaxed text-[var(--text-secondary)]">
          {locale === 'vi' ? (
            <>
              <p>1. BNUS là không gian riêng tư dành cho các cặp đôi trên cơ sở đồng thuận hai chiều. Nghiêm cấm sử dụng ứng dụng để theo dõi hoặc thu thập dữ liệu khi chưa có sự đồng ý rõ ràng.</p>
              <p>2. Người dùng chịu trách nhiệm bảo mật tài khoản Email + Mật khẩu và quyền truy cập Google Drive đã liên kết.</p>
              <p>3. Phiên bản MVP được cung cấp miễn phí hoàn toàn; mọi thay đổi về tính năng nâng cao trong tương lai sẽ được thông báo minh bạch trước khi áp dụng.</p>
            </>
          ) : (
            <>
              <p>1. BNUS is a private couple space built strictly on mutual consent. Any unauthorized tracking or non-consensual surveillance is strictly prohibited.</p>
              <p>2. Users are responsible for safeguarding their Email + Password credentials and linked Google Drive permissions.</p>
              <p>3. The MVP is provided 100% free; any future optional paid tiers will be announced transparently in advance.</p>
            </>
          )}
        </div>
      </Card>
    </div>
  );
}
