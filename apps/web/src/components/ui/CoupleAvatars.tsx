'use client';

import React, { useRef } from 'react';
import { Camera, Heart } from 'lucide-react';
import { useCoupleData } from '@/providers/CoupleDataProvider';

function readAvatarFile(file: File, onDone: (dataUrl: string) => void) {
  if (typeof FileReader === 'undefined') return;
  const reader = new FileReader();
  reader.onload = () => {
    if (typeof reader.result !== 'string') return;
    const img = new Image();
    img.onload = () => {
      try {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          onDone(reader.result as string);
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        onDone(canvas.toDataURL('image/jpeg', 0.88));
      } catch {
        onDone(reader.result as string);
      }
    };
    img.onerror = () => onDone(reader.result as string);
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
}

export interface CoupleAvatarsProps {
  editable?: boolean;
  size?: 'md' | 'lg';
}

export function CoupleAvatars({ editable = true, size = 'md' }: CoupleAvatarsProps) {
  const { myAvatarUrl, partnerAvatarUrl, setMyAvatarUrl, setPartnerAvatarUrl } = useCoupleData();
  const myInputRef = useRef<HTMLInputElement | null>(null);
  const partnerInputRef = useRef<HTMLInputElement | null>(null);

  const dim = size === 'lg' ? 'h-16 w-16 text-lg' : 'h-14 w-14 text-base';

  return (
    <div className="flex items-center -space-x-3">
      {/* My Avatar (Quang Tri / Bryan) */}
      <div className="group relative">
        <button
          type="button"
          disabled={!editable}
          onClick={() => editable && myInputRef.current?.click()}
          title={editable ? 'Đổi ảnh đại diện Quang Trí (Bryan)' : 'Quang Trí (Bryan)'}
          className={`relative flex ${dim} items-center justify-center overflow-hidden rounded-full border-2 border-[var(--bg-surface)] font-extrabold text-white shadow-md ${
            editable ? 'cursor-pointer transition-transform hover:scale-105' : ''
          }`}
          style={{ background: 'var(--brand-gradient)' }}
        >
          {myAvatarUrl ? (
            <img src={myAvatarUrl} alt="Quang Trí (Bryan)" className="h-full w-full object-cover" />
          ) : (
            <span>QT</span>
          )}
          {editable && (
            <span className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
              <Camera className="h-4 w-4 text-white" />
            </span>
          )}
        </button>
        {editable && (
          <input
            ref={myInputRef}
            type="file"
            accept="image/*"
            aria-label="Upload Bryan avatar"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) readAvatarFile(f, (url) => setMyAvatarUrl(url));
            }}
          />
        )}
      </div>

      {/* Heart Bridge */}
      <div className="z-10 flex h-8 w-8 items-center justify-center rounded-full bg-[var(--bg-surface)] text-[#FF7FA3] shadow-sm">
        <Heart className="h-4 w-4 fill-[#FF7FA3]" />
      </div>

      {/* Partner Avatar (Minh Thu / Krystal) */}
      <div className="group relative">
        <button
          type="button"
          disabled={!editable}
          onClick={() => editable && partnerInputRef.current?.click()}
          title={editable ? 'Đổi ảnh đại diện Minh Thư (Krystal)' : 'Minh Thư (Krystal)'}
          className={`relative flex ${dim} items-center justify-center overflow-hidden rounded-full border-2 border-[var(--bg-surface)] bg-gradient-to-br from-[#FF7FA3] to-[#F43F5E] font-extrabold text-white shadow-md ${
            editable ? 'cursor-pointer transition-transform hover:scale-105' : ''
          }`}
        >
          {partnerAvatarUrl ? (
            <img src={partnerAvatarUrl} alt="Minh Thư (Krystal)" className="h-full w-full object-cover" />
          ) : (
            <span>MT</span>
          )}
          {editable && (
            <span className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
              <Camera className="h-4 w-4 text-white" />
            </span>
          )}
        </button>
        {editable && (
          <input
            ref={partnerInputRef}
            type="file"
            accept="image/*"
            aria-label="Upload Krystal avatar"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) readAvatarFile(f, (url) => setPartnerAvatarUrl(url));
            }}
          />
        )}
      </div>
    </div>
  );
}
