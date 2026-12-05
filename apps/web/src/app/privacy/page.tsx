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
      <Card className="space-y-6 p-6 lg:p-8">
        <div className="space-y-2">
          <Badge tone="cyan">
            <ShieldCheck className="h-3.5 w-3.5" />
            v1.0 — {locale === 'vi' ? 'Tuân thủ Nghị định 13/2023/NĐ-CP' : 'Aligned with Decree 13/2023/ND-CP'}
          </Badge>
          <h2 className="text-2xl font-extrabold text-[var(--text-primary)]">{t.legal.privacyHeading}</h2>
        </div>

        <div className="space-y-4 text-sm leading-relaxed text-[var(--text-secondary)]">
          {locale === 'vi' ? (
            <>
              <p><strong>1. Dữ liệu tài khoản (1B):</strong> BNUS thu thập Email (đã xác minh), Username, Tên hiển thị, ảnh đại diện (tùy chọn) và tùy chọn ngôn ngữ/giao diện. Tìm kiếm bằng Username chỉ khớp chính xác và không hiển thị Email cho người khác.</p>
              <p><strong>2. Dữ liệu vị trí nhạy cảm (3A / 4A / 5A):</strong> Chia sẻ vị trí mặc định <strong>TẮT</strong>. Người dùng tự chọn mức <em>Tắt / Gần đúng (~500m) / Chính xác (GPS)</em> và có thể dừng bất kỳ lúc nào không cần sự đồng ý của đối phương. BNUS <strong>không lưu lịch sử di chuyển</strong> và xóa ngay tọa độ khi tắt chia sẻ hoặc rời Couple Space.</p>
              <p><strong>3. Hình ảnh kỷ niệm trên BYO Google Drive (7C-BYO):</strong> Ảnh gốc nguyên bản được lưu trực tiếp trong thư mục riêng <code>BNUS Memories</code> trên Google Drive của cặp đôi bằng quyền tối thiểu <code>drive.file</code> và chỉ chia sẻ riêng tư 1–1 giữa hai người (không mở công khai).</p>
              <p><strong>4. Thông báo màn hình khóa (8A+):</strong> Mặc định ẩn chi tiết nhạy cảm trên màn hình khóa; hỗ trợ Web Push và Email nhắc ngày kỷ niệm (có thể tắt từng mục trong Cài đặt).</p>
              <p><strong>5. Vòng đời dữ liệu & Quyền của chủ thể dữ liệu (9A):</strong> Rời Couple Space chuyển không gian sang chế độ chỉ đọc 30 ngày để sao lưu; xóa tài khoản ẩn ngay lập tức và chờ khôi phục 14 ngày trước khi xóa cứng vĩnh viễn toàn bộ dữ liệu cá nhân.</p>
            </>
          ) : (
            <>
              <p><strong>1. Account Data (1B):</strong> BNUS collects verified Email, Username, Display Name, optional Avatar, and language/theme preferences. Username search uses exact match only and never exposes Email addresses.</p>
              <p><strong>2. Sensitive Location Data (3A / 4A / 5A):</strong> Location sharing defaults to <strong>OFF</strong>. Each user independently chooses <em>Off / Approximate (~500m) / Precise (GPS)</em> and can stop anytime unilaterally. BNUS stores <strong>no location history</strong> and wipes coordinates immediately when turned off or upon leaving Couple Space.</p>
              <p><strong>3. Memories on BYO Google Drive (7C-BYO):</strong> Original-quality photos are stored directly in your couple’s private <code>BNUS Memories</code> Google Drive folder using the minimal <code>drive.file</code> scope with strict 1-to-1 sharing (never public).</p>
              <p><strong>4. Lock-Screen Notifications (8A+):</strong> Sensitive details are hidden on lock screens by default; Web Push and Anniversary Email reminders can be toggled independently in Settings.</p>
              <p><strong>5. Data Lifecycle & Rights (9A):</strong> Leaving a Couple Space archives metadata read-only for 30 days; account deletion hides the account immediately with a 14-day recovery window before permanent hard deletion.</p>
            </>
          )}
        </div>
      </Card>
    </div>
  );
}
