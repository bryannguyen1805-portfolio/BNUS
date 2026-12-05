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
      <Card className="space-y-6 p-6 lg:p-8">
        <div className="space-y-2">
          <Badge tone="rose">
            <FileText className="h-3.5 w-3.5" />
            v1.0 — BNUS (Bryan Nguyen)
          </Badge>
          <h2 className="text-2xl font-extrabold text-[var(--text-primary)]">{t.legal.termsHeading}</h2>
        </div>

        <div className="space-y-4 text-sm leading-relaxed text-[var(--text-secondary)]">
          {locale === 'vi' ? (
            <>
              <p><strong>1. Nguyên tắc đồng thuận hai chiều:</strong> BNUS là ứng dụng riêng tư cho cặp đôi. Mọi kết nối Couple Space, thay đổi ngày bắt đầu yêu (2A) và chia sẻ vị trí đều dựa trên sự đồng ý tự nguyện. Nghiêm cấm hành vi theo dõi trái phép hoặc lạm dụng quyền riêng tư.</p>
              <p><strong>2. Quyền sở hữu nội dung:</strong> Toàn bộ hình ảnh lưu trên BYO Google Drive và ghi chú kỷ niệm thuộc quyền sở hữu của người dùng tạo ra. Tác giả có quyền xóa kỷ niệm của chính mình bất kỳ lúc nào.</p>
              <p><strong>3. Chi phí & Cập nhật (10A):</strong> Phiên bản MVP được cung cấp miễn phí 100%. Nếu tương lai có thêm gói tính năng nâng cao tùy chọn, BNUS sẽ thông báo minh bạch trước khi áp dụng.</p>
            </>
          ) : (
            <>
              <p><strong>1. Mutual Consent:</strong> BNUS is a private couple application. Pairing, start-date changes (2A), and location sharing strictly require voluntary consent. Unauthorized tracking or surveillance is prohibited.</p>
              <p><strong>2. Content Ownership:</strong> All photos stored in BYO Google Drive and memory notes remain owned by their creators. Authors may delete their own memories at any time.</p>
              <p><strong>3. Pricing & Updates (10A):</strong> The MVP is 100% free. Any future optional premium tiers will be communicated transparently in advance.</p>
            </>
          )}
        </div>
      </Card>
    </div>
  );
}
