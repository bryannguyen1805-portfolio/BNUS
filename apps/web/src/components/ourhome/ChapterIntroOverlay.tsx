'use client';

import React, { useState } from 'react';
import { ArrowRight, Heart, Home, PawPrint, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface ChapterIntroOverlayProps {
  myName: string;
  partnerName: string;
  locale: 'vi' | 'en';
  alreadyCompleted: boolean;
  onFinish: () => Promise<void>;
  onDismissReplay?: () => void;
}

export function ChapterIntroOverlay({
  myName,
  partnerName,
  locale,
  alreadyCompleted,
  onFinish,
  onDismissReplay,
}: ChapterIntroOverlayProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [finishing, setFinishing] = useState(false);

  const steps = [
    {
      badge: locale === 'vi' ? 'Chương 1 · Bước 1/3' : 'Chapter 1 · Step 1/3',
      title:
        locale === 'vi'
          ? 'Ngày đầu dọn về tổ ấm'
          : 'Moving Into Our New Home',
      body:
        locale === 'vi'
          ? `Chào mừng ${myName} & ${partnerName} đến với Ourhome! Căn phòng khách ấm áp đã sẵn sàng để lưu giữ những ngày bình yên của hai đứa.`
          : `Welcome ${myName} & ${partnerName} to Ourhome! Your cozy living room is ready to hold all your quiet moments together.`,
      img: '/ourhome/assets/lounge-bg.webp',
      imgClass: 'h-36 w-full rounded-2xl object-cover border border-[#2A2321]/15',
      cta: locale === 'vi' ? 'Mở cửa vào nhà' : 'Step Inside',
      icon: Home,
    },
    {
      badge: locale === 'vi' ? 'Chương 1 · Bước 2/3' : 'Chapter 1 · Step 2/3',
      title:
        locale === 'vi'
          ? 'Có một bé mèo nhỏ trước hiên'
          : 'A Little Cat at the Door',
      body:
        locale === 'vi'
          ? 'Ngoài ban công có một chú mèo trắng nhỏ nhắn tên là Mochi đang ngó vào... Bé rất thích nằm sưởi nắng cùng hai bạn đó!'
          : 'A tiny white cat named Mochi is peeking in from the balcony... Mochi would love to curl up in the sunlight with you two!',
      img: '/ourhome/assets/chapter1-adopt-mochi.png',
      imgClass: 'mx-auto h-44 w-auto object-contain drop-shadow-sm',
      cta: locale === 'vi' ? 'Đón Mochi vào nhà 🐾' : 'Welcome Mochi Home 🐾',
      icon: PawPrint,
    },
    {
      badge: locale === 'vi' ? 'Chương 1 · Bước 3/3' : 'Chapter 1 · Step 3/3',
      title:
        locale === 'vi'
          ? 'Quà Tân Gia & Nhịp Sống Chung'
          : 'Housewarming Gift & Daily Life',
      body:
        locale === 'vi'
          ? 'Mỗi lần hai bạn trả lời Câu hỏi hằng ngày, chụp Today’s Frame hay gửi Nhịp tim trên BNUS sẽ tích thêm 💗 để mở khóa Vườn, Bếp & chăm Mochi!'
          : 'Answering Daily Questions, snapping Today’s Frame, and sending Heart Pulses on BNUS will earn 💗 to unlock new rooms and care for Mochi!',
      img: '/ourhome/assets/char-me.png',
      imgClass: 'mx-auto h-36 w-auto object-contain drop-shadow-sm',
      cta: alreadyCompleted
        ? locale === 'vi'
          ? 'Quay lại phòng khách ✨'
          : 'Back to Living Room ✨'
        : locale === 'vi'
          ? 'Nhận +50 💗 & Bắt đầu! ✨'
          : 'Claim +50 💗 & Start! ✨',
      icon: Sparkles,
    },
  ] as const;

  const current = steps[step - 1];
  const Icon = current.icon;

  async function handleNext() {
    if (step < 3) {
      setStep((s) => (s + 1) as 1 | 2 | 3);
      return;
    }
    setFinishing(true);
    await onFinish();
    setFinishing(false);
    onDismissReplay?.();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-3xl border-2 border-[#2A2321]/25 bg-[#FFFDF8] p-5 text-center shadow-2xl">
        {/* Progress Dots */}
        <div className="mb-3 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF7FA3]/15 px-3 py-1 text-[11px] font-extrabold text-[#FF5C8D]">
            <Icon className="h-3.5 w-3.5" />
            {current.badge}
          </span>
          <div className="flex items-center gap-1.5">
            {[1, 2, 3].map((dot) => (
              <span
                key={dot}
                className={`h-2 rounded-full transition-all ${
                  dot === step ? 'w-5 bg-[#FF7FA3]' : 'w-2 bg-[#2A2321]/20'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Illustration */}
        <div className="my-3 flex min-h-[152px] items-center justify-center rounded-2xl bg-[#F6F3E4] p-3">
          {step === 3 ? (
            <div className="flex items-end justify-center gap-3">
              <img src="/ourhome/assets/char-me.png" alt={myName} className="h-32 w-auto object-contain" />
              <img src="/ourhome/assets/mochi.png" alt="Mochi" className="h-20 w-auto object-contain" />
              <img src="/ourhome/assets/char-partner.png" alt={partnerName} className="h-32 w-auto object-contain" />
            </div>
          ) : (
            <img src={current.img} alt={current.title} className={current.imgClass} />
          )}
        </div>

        <h2 className="text-lg font-extrabold text-[#2A2321]">{current.title}</h2>
        <p className="mt-1.5 text-xs leading-relaxed text-[#5C4E48]">{current.body}</p>

        <div className="mt-5 flex items-center justify-center gap-2">
          {step > 1 && (
            <Button variant="soft" size="sm" onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3)}>
              {locale === 'vi' ? 'Quay lại' : 'Back'}
            </Button>
          )}
          <Button
            variant="primary"
            size="sm"
            onClick={() => void handleNext()}
            disabled={finishing}
          >
            {step === 3 && !alreadyCompleted ? (
              <Heart className="h-3.5 w-3.5 fill-white" />
            ) : (
              <ArrowRight className="h-3.5 w-3.5" />
            )}
            <span>{current.cta}</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
