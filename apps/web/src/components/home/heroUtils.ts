export const HERO_MOODS = [
  { id: 'happy', emoji: '😊', vi: 'Vui vẻ', en: 'Happy' },
  { id: 'missing_you', emoji: '🥰', vi: 'Nhớ bạn', en: 'Missing you' },
  { id: 'need_hug', emoji: '🫂', vi: 'Cần ôm', en: 'Need a hug' },
  { id: 'excited', emoji: '🤩', vi: 'Hào hứng', en: 'Excited' },
  { id: 'relaxed', emoji: '😌', vi: 'Thư giãn', en: 'Relaxed' },
  { id: 'focused', emoji: '💻', vi: 'Đang bận', en: 'Focused' },
] as const;

export function getInitials(name: string, fallback: string): string {
  const cleaned = name.replace(/\([^)]*\)/g, '').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return fallback;
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function playHeartbeatSound() {
  if (typeof window === 'undefined') return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;
  try {
    const ctx = new AudioCtx();
    const thump = (delay: number, startFreq: number, peakGain: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t0 = ctx.currentTime + delay;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(startFreq, t0);
      osc.frequency.exponentialRampToValueAtTime(32, t0 + 0.14);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.exponentialRampToValueAtTime(peakGain, t0 + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.17);
    };
    thump(0, 64, 0.28);
    thump(0.16, 54, 0.2);
    setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 600);
  } catch {
    // ignore autoplay restriction
  }
}

export function compressImageFile(
  file: File | undefined,
  maxDim: number,
  cb: (url: string) => void
) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const rawUrl = typeof reader.result === 'string' ? reader.result : '';
    if (!rawUrl) return;
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        cb(rawUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      cb(canvas.toDataURL('image/jpeg', 0.84));
    };
    img.onerror = () => cb(rawUrl);
    img.src = rawUrl;
  };
  reader.readAsDataURL(file);
}
