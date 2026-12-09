'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { ChibiAppearance } from '@/providers/OurhomeProvider';
import { buildChibiDataUri } from './chibiSvgBuilder';

export type DayPeriod = 'day' | 'sunset' | 'night';

interface OurhomeLoungeCanvasProps {
  myName: string;
  partnerName: string;
  myChibi: ChibiAppearance;
  partnerChibi: ChibiAppearance;
  myMood: string;
  partnerMood: string;
  todayFrameUrl?: string | null;
  todayFrameCaption?: string | null;
  todayFrameAuthor?: string | null;
  periodMode: 'auto' | DayPeriod;
  locale: 'vi' | 'en';
}

const WORLD_W = 1400;
const WORLD_H = 1140;
const OUTLINE = 0x6e564b;

function detectVietnamPeriod(): DayPeriod {
  const now = new Date();
  const vnHour = (now.getUTCHours() + 7) % 24;
  if (vnHour >= 6 && vnHour < 17) return 'day';
  if (vnHour >= 17 && vnHour < 19) return 'sunset';
  return 'night';
}

const PERIOD_PALETTES: Record<
  DayPeriod,
  {
    wall: number;
    wallLower: number;
    wallTrim: number;
    floor: number;
    floorPlank: number;
    sky: number;
    windowSun: number;
    ambientTint: number;
    ambientAlpha: number;
    lampOn: boolean;
  }
> = {
  day: {
    wall: 0xfaf3e7,
    wallLower: 0xf4e7d4,
    wallTrim: 0xe2cbb0,
    floor: 0xebd3b7,
    floorPlank: 0xd9bb97,
    sky: 0xc2e7ff,
    windowSun: 0xfff3b0,
    ambientTint: 0xffffff,
    ambientAlpha: 0,
    lampOn: false,
  },
  sunset: {
    wall: 0xfce4d4,
    wallLower: 0xf2ccb7,
    wallTrim: 0xdba98d,
    floor: 0xddba9a,
    floorPlank: 0xc79e78,
    sky: 0xffa69e,
    windowSun: 0xffd166,
    ambientTint: 0xff9370,
    ambientAlpha: 0.12,
    lampOn: true,
  },
  night: {
    wall: 0xd3d1e4,
    wallLower: 0xbcb9d1,
    wallTrim: 0x9c98b5,
    floor: 0xb39e8e,
    floorPlank: 0x9b8473,
    sky: 0x1d2948,
    windowSun: 0xfef08a,
    ambientTint: 0x121a33,
    ambientAlpha: 0.24,
    lampOn: true,
  },
};

function buildMochiCatDataUri(): string {
  const stroke = '#6E564B';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 110" width="240" height="220" fill="none">
    <ellipse cx="58" cy="96" rx="28" ry="6" fill="${stroke}" opacity="0.1"/>
    <!-- Sitting cat body -->
    <path d="M36 86 C34 64 43 52 57 52 C71 52 80 64 78 88 C78 93 36 93 36 86 Z" fill="#FFFFFF" stroke="${stroke}" stroke-width="1.6" stroke-linejoin="round"/>
    <!-- Back haunch & hind paw -->
    <path d="M72 72 C82 74 85 88 76 91 L67 91" fill="#FFFFFF" stroke="${stroke}" stroke-width="1.5" stroke-linecap="round"/>
    <!-- Front legs & cute paws -->
    <path d="M47 68 L46 90 C46 93 53 93 53 90 L54 70" fill="#FFFFFF" stroke="${stroke}" stroke-width="1.45" stroke-linecap="round"/>
    <path d="M58 68 L58 90 C58 93 65 93 65 90 L65 70" fill="#FFFFFF" stroke="${stroke}" stroke-width="1.45" stroke-linecap="round"/>
    <!-- Soft pastel patch on back -->
    <ellipse cx="70" cy="68" rx="6" ry="8" fill="#FDE2E4" opacity="0.75"/>
    <!-- Cat Head -->
    <ellipse cx="55" cy="40" rx="19" ry="16.5" fill="#FFFFFF" stroke="${stroke}" stroke-width="1.6"/>
    <!-- Ears -->
    <path d="M39 32 L36 16 L49 25 Z" fill="#FFFFFF" stroke="${stroke}" stroke-width="1.55" stroke-linejoin="round"/>
    <path d="M71 32 L74 16 L61 25 Z" fill="#FFFFFF" stroke="${stroke}" stroke-width="1.55" stroke-linejoin="round"/>
    <path d="M39.5 29 L38 19.5 L46.5 25 Z" fill="#FFC2D1"/>
    <path d="M70.5 29 L72 19.5 L63.5 25 Z" fill="#FFC2D1"/>
    <!-- Gentle eyes, blush, nose & whiskers -->
    <circle cx="47.5" cy="39.5" r="2" fill="${stroke}"/>
    <circle cx="62.5" cy="39.5" r="2" fill="${stroke}"/>
    <ellipse cx="42.5" cy="43.5" rx="3.2" ry="1.8" fill="#FF9EBB" opacity="0.55"/>
    <ellipse cx="67.5" cy="43.5" rx="3.2" ry="1.8" fill="#FF9EBB" opacity="0.55"/>
    <path d="M53.5 43 L56.5 43 L55 44.8 Z" fill="#FF8FA3"/>
    <path d="M51.5 46 Q55 48.2 58.5 46" stroke="${stroke}" stroke-width="1.2" stroke-linecap="round"/>
    <g stroke="${stroke}" stroke-width="1" stroke-linecap="round" opacity="0.7">
      <line x1="33" y1="40" x2="40" y2="41"/><line x1="33" y1="44" x2="40" y2="44"/>
      <line x1="70" y1="41" x2="77" y2="40"/><line x1="70" y1="44" x2="77" y2="44"/>
    </g>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function loadHtmlImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    if (!src.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export function OurhomeLoungeCanvas({
  myName,
  partnerName,
  myChibi,
  partnerChibi,
  myMood,
  partnerMood,
  todayFrameUrl,
  todayFrameCaption,
  todayFrameAuthor,
  periodMode,
  locale,
}: OurhomeLoungeCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [bubbleText, setBubbleText] = useState<string | null>(null);
  const [hasDragged, setHasDragged] = useState(false);
  const bubbleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activePeriod = useMemo<DayPeriod>(
    () => (periodMode === 'auto' ? detectVietnamPeriod() : periodMode),
    [periodMode]
  );

  const showBubble = (msg: string) => {
    setBubbleText(msg);
    if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current);
    bubbleTimerRef.current = setTimeout(() => setBubbleText(null), 3000);
  };

  useEffect(() => {
    return () => {
      if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    let cancelled = false;
    let appRef: import('pixi.js').Application | null = null;
    let visibilityHandler: (() => void) | null = null;

    void (async () => {
      const PIXI = await import('pixi.js');
      if (cancelled) return;

      const app = new PIXI.Application();
      await app.init({
        resizeTo: container,
        resolution: Math.min(window.devicePixelRatio || 1, 2),
        autoDensity: true,
        antialias: true,
        backgroundAlpha: 0,
      });

      if (cancelled) {
        app.destroy(true, { children: true, texture: true });
        return;
      }

      appRef = app;
      const canvas = app.canvas;
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.display = 'block';
      canvas.style.touchAction = 'pan-y';
      container.innerHTML = '';
      container.appendChild(canvas);

      const pal = PERIOD_PALETTES[activePeriod];
      const world = new PIXI.Container();
      app.stage.addChild(world);

      let scale = 1;
      let minCamX = 0;
      let camX = 0;
      let dragging = false;
      let dragStartX = 0;
      let dragStartCamX = 0;
      let dragDistance = 0;

      const updateCameraLayout = () => {
        const vw = app.screen.width;
        const vh = app.screen.height;
        // Portrait phones: fit taller 1140px world so ~640px width is visible instead of over-zooming
        scale = Math.max(vh / WORLD_H, vw / WORLD_W);
        world.scale.set(scale);
        const renderedW = WORLD_W * scale;
        const renderedH = WORLD_H * scale;
        world.y = Math.min(0, (vh - renderedH) / 2);
        minCamX = Math.min(0, vw - renderedW);
        if (camX === 0 && minCamX < 0) {
          camX = minCamX / 2;
        }
        camX = Math.max(minCamX, Math.min(0, camX));
        world.x = camX;
      };
      updateCameraLayout();
      app.renderer.on('resize', updateCameraLayout);

      app.stage.eventMode = 'static';
      app.stage.hitArea = new PIXI.Rectangle(0, 0, 4000, 4000);
      app.stage.on('pointerdown', (e) => {
        dragging = true;
        dragStartX = e.global.x;
        dragStartCamX = camX;
        dragDistance = 0;
      });
      app.stage.on('pointermove', (e) => {
        if (!dragging || minCamX >= 0) return;
        const dx = e.global.x - dragStartX;
        dragDistance = Math.max(dragDistance, Math.abs(dx));
        if (dragDistance > 10) setHasDragged(true);
        camX = Math.max(minCamX, Math.min(0, dragStartCamX + dx));
        world.x = camX;
      });
      const stopDrag = () => {
        dragging = false;
      };
      app.stage.on('pointerup', stopDrag);
      app.stage.on('pointerupoutside', stopDrag);

      // ==================== 1. WALL & WOODEN FLOOR (Fine 1.5px Adorable Home Linework) ====================
      const roomBg = new PIXI.Graphics();
      roomBg.rect(0, 0, WORLD_W, 560).fill(pal.wall);
      roomBg.rect(0, 560, WORLD_W, 145).fill(pal.wallLower);
      for (let x = 24; x < WORLD_W; x += 68) {
        roomBg.moveTo(x, 564).lineTo(x, 700).stroke({ width: 1.2, color: pal.wallTrim, alpha: 0.4 });
      }
      roomBg.rect(0, 552, WORLD_W, 12).fill(pal.wallTrim).stroke({ width: 1.5, color: OUTLINE });
      roomBg.rect(0, 696, WORLD_W, 14).fill(pal.wallTrim).stroke({ width: 1.5, color: OUTLINE });

      roomBg.rect(0, 710, WORLD_W, WORLD_H - 710).fill(pal.floor);
      for (let row = 0; row < 10; row++) {
        const y = 752 + row * 44;
        roomBg.moveTo(0, y).lineTo(WORLD_W, y).stroke({ width: 1.4, color: pal.floorPlank, alpha: 0.72 });
        const offset = (row % 2) * 95;
        for (let px = offset; px < WORLD_W; px += 190) {
          roomBg.moveTo(px, y - 44).lineTo(px, y).stroke({ width: 1.2, color: pal.floorPlank, alpha: 0.45 });
        }
      }
      world.addChild(roomBg);

      // ==================== 2. LEFT ZONE: WINDOW, CURTAINS & SUNBEAM ====================
      const winX = 115;
      const winY = 250;
      const winW = 245;
      const winH = 245;

      const skyGfx = new PIXI.Graphics();
      skyGfx.roundRect(winX, winY, winW, winH, 16).fill(pal.sky);
      if (activePeriod === 'night') {
        skyGfx.circle(winX + 182, winY + 58, 22).fill(pal.windowSun);
        skyGfx.circle(winX + 192, winY + 52, 19).fill(pal.sky);
        [
          [winX + 44, winY + 46],
          [winX + 102, winY + 34],
          [winX + 68, winY + 95],
          [winX + 145, winY + 115],
        ].forEach(([sx, sy]) => {
          skyGfx.circle(sx, sy, 2.2).fill(0xffffff);
        });
      } else {
        skyGfx.circle(winX + 185, winY + 58, 24).fill(pal.windowSun);
      }
      world.addChild(skyGfx);

      const cloudContainer = new PIXI.Container();
      if (activePeriod !== 'night') {
        const c1 = new PIXI.Graphics();
        c1.circle(0, 0, 15).circle(16, -5, 18).circle(33, 0, 14).fill({ color: 0xffffff, alpha: 0.88 });
        c1.position.set(winX + 42, winY + 62);
        cloudContainer.addChild(c1);

        const c2 = new PIXI.Graphics();
        c2.circle(0, 0, 11).circle(13, -4, 13).circle(25, 0, 11).fill({ color: 0xffffff, alpha: 0.78 });
        c2.position.set(winX + 125, winY + 122);
        cloudContainer.addChild(c2);
      }
      const winMask = new PIXI.Graphics().roundRect(winX, winY, winW, winH, 16).fill(0xffffff);
      cloudContainer.mask = winMask;
      world.addChild(winMask);
      world.addChild(cloudContainer);

      const winDecor = new PIXI.Graphics();
      winDecor.roundRect(winX, winY, winW, winH, 16).stroke({ width: 6, color: 0xfffdf8 });
      winDecor.roundRect(winX, winY, winW, winH, 16).stroke({ width: 1.6, color: OUTLINE });
      winDecor
        .moveTo(winX + winW / 2, winY)
        .lineTo(winX + winW / 2, winY + winH)
        .moveTo(winX, winY + winH / 2)
        .lineTo(winX + winW, winY + winH / 2)
        .stroke({ width: 3.5, color: 0xfffdf8 });
      winDecor.roundRect(winX - 24, winY - 12, 46, winH + 28, 12).fill(0xf9d5df).stroke({ width: 1.6, color: OUTLINE });
      winDecor.roundRect(winX + winW - 22, winY - 12, 46, winH + 28, 12).fill(0xf9d5df).stroke({ width: 1.6, color: OUTLINE });
      winDecor.roundRect(winX - 36, winY - 22, winW + 72, 9, 4.5).fill(0xc89b7b).stroke({ width: 1.5, color: OUTLINE });
      winDecor.roundRect(winX - 18, winY + winH - 4, winW + 36, 14, 6).fill(0xf0d6b8).stroke({ width: 1.5, color: OUTLINE });
      winDecor.roundRect(winX + 28, winY + winH - 26, 26, 22, 5).fill(0xe9c46a).stroke({ width: 1.4, color: OUTLINE });
      winDecor.ellipse(winX + 41, winY + winH - 33, 11, 10).fill(0x74c69d).stroke({ width: 1.4, color: OUTLINE });
      winDecor.roundRect(winX + 185, winY + winH - 24, 22, 20, 5).fill(0xf4a261).stroke({ width: 1.4, color: OUTLINE });
      winDecor.roundRect(winX + 190, winY + winH - 44, 12, 22, 6).fill(0x52b788).stroke({ width: 1.4, color: OUTLINE });
      world.addChild(winDecor);

      if (activePeriod === 'day') {
        const sunbeam = new PIXI.Graphics();
        sunbeam
          .poly([winX + 20, winY + winH + 10, winX + winW - 10, winY + winH + 10, winX + winW + 130, 820, winX + 60, 820])
          .fill({ color: 0xfff9c4, alpha: 0.2 });
        world.addChild(sunbeam);
      }

      const leftPlant = new PIXI.Graphics();
      leftPlant.ellipse(90, 756, 32, 9).fill({ color: OUTLINE, alpha: 0.08 });
      leftPlant.roundRect(64, 694, 52, 60, 12).fill(0xf4b078).stroke({ width: 1.6, color: OUTLINE });
      leftPlant.poly([74, 694, 80, 605, 89, 694]).fill(0x74c69d).stroke({ width: 1.5, color: OUTLINE });
      leftPlant.poly([85, 694, 94, 588, 103, 694]).fill(0x95d5b2).stroke({ width: 1.5, color: OUTLINE });
      leftPlant.poly([97, 694, 108, 620, 112, 694]).fill(0x52b788).stroke({ width: 1.5, color: OUTLINE });
      world.addChild(leftPlant);

      // ==================== 3. CENTER ZONE: CLOCK, TODAY'S FRAME, SOFA, RUG & TABLE ====================
      const clock = new PIXI.Graphics();
      clock.circle(472, 295, 32).fill(0xfffdf9).stroke({ width: 1.6, color: OUTLINE });
      clock.circle(472, 295, 25).stroke({ width: 1.2, color: 0xb8e3ee });
      clock.moveTo(472, 295).lineTo(472, 279).stroke({ width: 1.8, color: OUTLINE, cap: 'round' });
      clock.moveTo(472, 295).lineTo(485, 301).stroke({ width: 1.6, color: 0xff8fa3, cap: 'round' });
      world.addChild(clock);

      // Today's Frame Wall Photo
      const frameX = 602;
      const frameY = 262;
      const frameW = 160;
      const frameH = 180;

      const wallFrameGroup = new PIXI.Container();
      wallFrameGroup.eventMode = 'static';
      wallFrameGroup.cursor = 'pointer';

      const frameArt = new PIXI.Graphics();
      frameArt.moveTo(frameX + frameW / 2, frameY - 26).lineTo(frameX + 24, frameY - 8).stroke({ width: 1.4, color: OUTLINE });
      frameArt.moveTo(frameX + frameW / 2, frameY - 26).lineTo(frameX + frameW - 24, frameY - 8).stroke({ width: 1.4, color: OUTLINE });
      frameArt.circle(frameX + frameW / 2, frameY - 26, 3.5).fill(0xc89b7b).stroke({ width: 1.3, color: OUTLINE });
      frameArt.roundRect(frameX - 10, frameY - 10, frameW + 20, frameH + 34, 14).fill(0xfffdf9).stroke({ width: 1.7, color: OUTLINE });
      frameArt.roundRect(frameX, frameY, frameW, frameH, 8).fill(0xf3e8ee).stroke({ width: 1.2, color: 0xd6c7cf });
      wallFrameGroup.addChild(frameArt);

      const frameCaptionText = new PIXI.Text({
        text: "Today's Frame",
        style: {
          fontFamily: 'Plus Jakarta Sans, sans-serif',
          fontSize: 12,
          fontWeight: '700',
          fill: 0x6e564b,
        },
      });
      frameCaptionText.anchor.set(0.5, 0);
      frameCaptionText.position.set(frameX + frameW / 2, frameY + frameH + 6);
      wallFrameGroup.addChild(frameCaptionText);

      wallFrameGroup.on('pointertap', () => {
        if (dragDistance > 10) return;
        if (todayFrameUrl) {
          const cap = todayFrameCaption ? `“${todayFrameCaption}”` : '';
          const by = todayFrameAuthor ? `${todayFrameAuthor}: ` : '';
          showBubble(`📸 ${by}${cap || (locale === 'vi' ? 'Khoảnh khắc hôm nay trên tường nhà!' : 'Today’s Frame on our wall!')}`);
        } else {
          showBubble(
            locale === 'vi'
              ? '📸 Chụp Today’s Frame ngoài Home để treo ảnh lên tường nhé!'
              : '📸 Snap a Today’s Frame at Home to display it on the wall!'
          );
        }
      });
      world.addChild(wallFrameGroup);

      if (todayFrameUrl) {
        void loadHtmlImage(todayFrameUrl).then((img) => {
          if (!img || cancelled) return;
          const tex = PIXI.Texture.from(img);
          const photo = new PIXI.Sprite(tex);
          const s = Math.max(frameW / img.width, frameH / img.height);
          photo.scale.set(s);
          photo.anchor.set(0.5);
          photo.position.set(frameX + frameW / 2, frameY + frameH / 2);
          const mask = new PIXI.Graphics().roundRect(frameX, frameY, frameW, frameH, 8).fill(0xffffff);
          photo.mask = mask;
          wallFrameGroup.addChild(mask);
          wallFrameGroup.addChild(photo);
        });
      }

      // Rug, Sofa, Table, Lamp (fine 1.6px outline)
      const loungeDecor = new PIXI.Graphics();
      loungeDecor.ellipse(675, 920, 290, 76).fill(0xf7d9e0).stroke({ width: 1.6, color: OUTLINE });
      loungeDecor.ellipse(675, 920, 250, 56).stroke({ width: 1.4, color: 0xeba9ba, alpha: 0.7 });
      for (let fy = 885; fy <= 955; fy += 14) {
        loungeDecor.moveTo(376, fy).lineTo(388, fy).stroke({ width: 1.6, color: 0xeba9ba });
        loungeDecor.moveTo(962, fy).lineTo(974, fy).stroke({ width: 1.6, color: 0xeba9ba });
      }

      // Plush Sofa
      loungeDecor.ellipse(675, 756, 205, 18).fill({ color: OUTLINE, alpha: 0.08 });
      loungeDecor.roundRect(492, 730, 14, 24, 5).fill(0xc89b7b).stroke({ width: 1.5, color: OUTLINE });
      loungeDecor.roundRect(840, 730, 14, 24, 5).fill(0xc89b7b).stroke({ width: 1.5, color: OUTLINE });
      loungeDecor.roundRect(480, 594, 390, 132, 28).fill(0xb8e3ee).stroke({ width: 1.7, color: OUTLINE });
      loungeDecor.roundRect(460, 642, 42, 94, 16).fill(0xa2d6e4).stroke({ width: 1.7, color: OUTLINE });
      loungeDecor.roundRect(848, 642, 42, 94, 16).fill(0xa2d6e4).stroke({ width: 1.7, color: OUTLINE });
      loungeDecor.roundRect(502, 678, 172, 52, 14).fill(0xcff0f8).stroke({ width: 1.5, color: OUTLINE });
      loungeDecor.roundRect(676, 678, 172, 52, 14).fill(0xcff0f8).stroke({ width: 1.5, color: OUTLINE });
      loungeDecor.roundRect(516, 622, 58, 50, 13).fill(0xffb3c6).stroke({ width: 1.5, color: OUTLINE });
      loungeDecor.roundRect(764, 626, 54, 48, 13).fill(0xfef08a).stroke({ width: 1.5, color: OUTLINE });
      loungeDecor.roundRect(726, 666, 74, 82, 10).fill(0xffd6e0).stroke({ width: 1.5, color: OUTLINE });

      // Coffee Table & Tea Set
      loungeDecor.ellipse(675, 902, 92, 26).fill(0xd9ae82).stroke({ width: 1.6, color: OUTLINE });
      loungeDecor.roundRect(625, 918, 10, 32, 4).fill(0xb98c60).stroke({ width: 1.5, color: OUTLINE });
      loungeDecor.roundRect(713, 918, 10, 32, 4).fill(0xb98c60).stroke({ width: 1.5, color: OUTLINE });
      loungeDecor.circle(658, 890, 13).fill(0xfffdf9).stroke({ width: 1.4, color: OUTLINE });
      loungeDecor.circle(658, 877, 3.5).fill(0xff9ebb).stroke({ width: 1.2, color: OUTLINE });
      loungeDecor.roundRect(690, 888, 13, 11, 3.5).fill(0xb8e3ee).stroke({ width: 1.3, color: OUTLINE });
      loungeDecor.roundRect(709, 892, 13, 11, 3.5).fill(0xffd1dc).stroke({ width: 1.3, color: OUTLINE });

      // Floor Lamp
      loungeDecor.ellipse(942, 746, 24, 8).fill(0xc89b7b).stroke({ width: 1.5, color: OUTLINE });
      loungeDecor.moveTo(942, 744).lineTo(942, 490).stroke({ width: 4, color: OUTLINE });
      loungeDecor
        .poly([902, 502, 982, 502, 964, 434, 920, 434])
        .fill(pal.lampOn ? 0xfef08a : 0xfff8e7)
        .stroke({ width: 1.6, color: OUTLINE });
      world.addChild(loungeDecor);

      if (pal.lampOn) {
        const lampGlow = new PIXI.Graphics();
        lampGlow.circle(942, 508, 160).fill({ color: 0xfde047, alpha: 0.16 });
        world.addChild(lampGlow);
      }

      // ==================== 4. RIGHT ZONE: BOOKSHELF & MOCHI CORNER ====================
      const rightDecor = new PIXI.Graphics();
      rightDecor.roundRect(1025, 445, 165, 290, 14).fill(0xe6c3a1).stroke({ width: 1.7, color: OUTLINE });
      rightDecor.roundRect(1038, 460, 139, 70, 6).fill(0xd4a982).stroke({ width: 1.3, color: OUTLINE });
      rightDecor.roundRect(1038, 546, 139, 74, 6).fill(0xd4a982).stroke({ width: 1.3, color: OUTLINE });
      rightDecor.roundRect(1038, 636, 139, 80, 6).fill(0xd4a982).stroke({ width: 1.3, color: OUTLINE });
      [
        [1048, 476, 16, 52, 0xffb3c6],
        [1066, 482, 15, 46, 0xb8e3ee],
        [1083, 472, 18, 56, 0xfef08a],
        [1052, 564, 18, 54, 0xb7e4c7],
        [1072, 572, 15, 46, 0xd8b4fe],
        [1116, 656, 20, 58, 0xfdba74],
        [1138, 662, 17, 52, 0xb8e3ee],
      ].forEach(([bx, by, bw, bh, col]) => {
        rightDecor.roundRect(bx, by, bw, bh, 3).fill(col).stroke({ width: 1.3, color: OUTLINE });
      });

      rightDecor.roundRect(1235, 664, 68, 66, 13).fill(0xf4b078).stroke({ width: 1.6, color: OUTLINE });
      rightDecor.ellipse(1250, 636, 30, 20).fill(0x74c69d).stroke({ width: 1.5, color: OUTLINE });
      rightDecor.ellipse(1290, 628, 32, 22).fill(0x52b788).stroke({ width: 1.5, color: OUTLINE });
      rightDecor.ellipse(1270, 600, 26, 22).fill(0x95d5b2).stroke({ width: 1.5, color: OUTLINE });

      // Cat Tree, Cushion Bed & Bowls
      rightDecor.roundRect(1032, 830, 82, 16, 7).fill(0xf0d6b8).stroke({ width: 1.5, color: OUTLINE });
      rightDecor.roundRect(1064, 744, 20, 88, 5).fill(0xd4a982).stroke({ width: 1.5, color: OUTLINE });
      rightDecor.roundRect(1038, 728, 70, 16, 7).fill(0xf9d5df).stroke({ width: 1.5, color: OUTLINE });
      rightDecor.moveTo(1048, 744).lineTo(1048, 772).stroke({ width: 1.4, color: OUTLINE });
      rightDecor.circle(1048, 777, 8).fill(0xffb3c6).stroke({ width: 1.4, color: OUTLINE });

      rightDecor.ellipse(1196, 855, 52, 20).fill(0xf9d5df).stroke({ width: 1.5, color: OUTLINE });
      rightDecor.ellipse(1196, 851, 35, 11).fill(0xfff5f7).stroke({ width: 1.2, color: 0xf4a2b8 });

      rightDecor.roundRect(1145, 910, 102, 32, 9).fill(0xfffdf9).stroke({ width: 1.4, color: 0xd6c7cf });
      rightDecor.ellipse(1172, 925, 18, 9).fill(0xb8e3ee).stroke({ width: 1.4, color: OUTLINE });
      rightDecor.ellipse(1222, 925, 18, 9).fill(0xfde68a).stroke({ width: 1.4, color: OUTLINE });
      world.addChild(rightDecor);

      // ==================== 5. SLENDER ADORABLE-HOME CHARACTERS & MOCHI ====================
      const actorsLayer = new PIXI.Container();
      world.addChild(actorsLayer);

      const myUri = buildChibiDataUri(myChibi, myMood);
      const partnerUri = buildChibiDataUri(partnerChibi, partnerMood);
      const mochiUri = buildMochiCatDataUri();

      let mySprite: import('pixi.js').Sprite | null = null;
      let partnerSprite: import('pixi.js').Sprite | null = null;
      let mochiSprite: import('pixi.js').Sprite | null = null;
      let myHop = 0;
      let partnerHop = 0;
      let mochiHop = 0;
      let myTargetX = 430;
      let partnerTargetX = 875;
      let mochiTargetX = 560;
      let myTimer = 3.2;
      let partnerTimer = 4.2;
      let mochiTimer = 2.6;

      // Tail attached gently behind Mochi
      const mochiTail = new PIXI.Graphics();
      mochiTail
        .moveTo(0, 0)
        .bezierCurveTo(18, -10, 22, -28, 12, -32)
        .stroke({ width: 6, color: 0xffffff, cap: 'round' });
      mochiTail
        .moveTo(0, 0)
        .bezierCurveTo(18, -10, 22, -28, 12, -32)
        .stroke({ width: 1.6, color: OUTLINE, cap: 'round' });
      actorsLayer.addChild(mochiTail);

      void Promise.all([
        loadHtmlImage(myUri),
        loadHtmlImage(partnerUri),
        loadHtmlImage(mochiUri),
      ]).then(([myImg, pImg, mImg]) => {
        if (cancelled) return;

        if (myImg) {
          const sp = new PIXI.Sprite(PIXI.Texture.from(myImg));
          sp.anchor.set(0.5, 1);
          sp.scale.set(0.68);
          sp.position.set(430, 825);
          sp.eventMode = 'static';
          sp.cursor = 'pointer';
          sp.on('pointertap', () => {
            if (dragDistance > 10) return;
            myHop = 1;
            spawnHearts(sp.x, sp.y - 210, 5);
            showBubble(
              `${myName}: ${
                myMood === 'missing_you'
                  ? 'Đang nhớ bạn lắm đó 💗'
                  : myMood === 'need_hug'
                    ? 'Cho ôm một cái đi 🫂'
                    : 'Nhà mình ấm áp quá ✨'
              }`
            );
          });
          actorsLayer.addChild(sp);
          mySprite = sp;
        }

        if (pImg) {
          const sp = new PIXI.Sprite(PIXI.Texture.from(pImg));
          sp.anchor.set(0.5, 1);
          sp.scale.set(-0.68, 0.68);
          sp.position.set(875, 825);
          sp.eventMode = 'static';
          sp.cursor = 'pointer';
          sp.on('pointertap', () => {
            if (dragDistance > 10) return;
            partnerHop = 1;
            spawnHearts(sp.x, sp.y - 210, 5);
            showBubble(
              `${partnerName}: ${
                partnerMood === 'missing_you'
                  ? 'Nhớ bạn quá chừng 💗'
                  : partnerMood === 'need_hug'
                    ? 'Đang chờ bạn ôm nè 🫂'
                    : 'Mình đang ở Ourhome đợi bạn! 😊'
              }`
            );
          });
          actorsLayer.addChild(sp);
          partnerSprite = sp;
        }

        if (mImg) {
          const sp = new PIXI.Sprite(PIXI.Texture.from(mImg));
          sp.anchor.set(0.5, 1);
          sp.scale.set(0.52);
          sp.position.set(560, 965);
          sp.eventMode = 'static';
          sp.cursor = 'pointer';
          sp.on('pointertap', () => {
            if (dragDistance > 10) return;
            mochiHop = 1;
            spawnHearts(sp.x, sp.y - 80, 6);
            const lines =
              locale === 'vi'
                ? [
                    'Meo~ Mochi thích được hai bạn vuốt ve lắm!',
                    'Meo~ Phòng khách hôm nay ấm áp ghê 💗',
                    'Mochi đang đợi hai bạn chơi cùng nè ✨',
                  ]
                : [
                    'Meow~ Mochi loves your head pats!',
                    'Meow~ The living room feels so cozy today 💗',
                    'Mochi is waiting to play with you two ✨',
                  ];
            showBubble(lines[Math.floor(Math.random() * lines.length)]);
          });
          actorsLayer.addChild(sp);
          mochiSprite = sp;
        }
      });

      const fxLayer = new PIXI.Container();
      world.addChild(fxLayer);

      const particles: { node: import('pixi.js').Text; vy: number; vx: number; life: number }[] = [];
      function spawnHearts(x: number, y: number, count: number) {
        for (let i = 0; i < count; i++) {
          const heart = new PIXI.Text({
            text: i % 2 === 0 ? '💗' : '✨',
            style: { fontSize: 22 + Math.random() * 8 },
          });
          heart.anchor.set(0.5);
          heart.position.set(x + (Math.random() - 0.5) * 44, y + (Math.random() - 0.5) * 18);
          fxLayer.addChild(heart);
          particles.push({
            node: heart,
            vy: -1.3 - Math.random() * 0.9,
            vx: (Math.random() - 0.5) * 0.8,
            life: 1,
          });
        }
      }

      if (pal.ambientAlpha > 0) {
        const overlay = new PIXI.Graphics();
        overlay.rect(0, 0, WORLD_W, WORLD_H).fill({ color: pal.ambientTint, alpha: pal.ambientAlpha });
        overlay.eventMode = 'none';
        world.addChild(overlay);
      }

      let elapsed = 0;
      app.ticker.add((ticker) => {
        const dt = Math.min(ticker.deltaMS / 1000, 0.05);
        elapsed += dt;

        cloudContainer.children.forEach((c, idx) => {
          c.x += (idx === 0 ? 8 : 5) * dt;
          if (c.x > winX + winW + 25) c.x = winX - 45;
        });

        if (mySprite) {
          const hop = myHop > 0 ? Math.sin(myHop * Math.PI) * 24 : 0;
          if (myHop > 0) myHop = Math.max(0, myHop - dt * 2.4);
          const dx = myTargetX - mySprite.x;
          if (Math.abs(dx) > 2) {
            const dir = Math.sign(dx);
            mySprite.x += dir * 30 * dt;
            mySprite.scale.x = dir >= 0 ? 0.68 : -0.68;
            mySprite.y = 825 - hop - Math.abs(Math.sin(elapsed * 7)) * 2.5;
          } else {
            mySprite.y = 825 - hop;
            myTimer -= dt;
            if (myTimer <= 0) {
              const spots = [245, 390, 480, 560];
              myTargetX = spots[Math.floor(Math.random() * spots.length)];
              myTimer = 3.5 + Math.random() * 4;
            }
          }
          mySprite.scale.y = 0.68 + Math.sin(elapsed * 2.4) * 0.008;
        }

        if (partnerSprite) {
          const hop = partnerHop > 0 ? Math.sin(partnerHop * Math.PI) * 24 : 0;
          if (partnerHop > 0) partnerHop = Math.max(0, partnerHop - dt * 2.4);
          const dx = partnerTargetX - partnerSprite.x;
          if (Math.abs(dx) > 2) {
            const dir = Math.sign(dx);
            partnerSprite.x += dir * 28 * dt;
            partnerSprite.scale.x = dir >= 0 ? 0.68 : -0.68;
            partnerSprite.y = 825 - hop - Math.abs(Math.sin(elapsed * 7 + 1)) * 2.5;
          } else {
            partnerSprite.y = 825 - hop;
            partnerTimer -= dt;
            if (partnerTimer <= 0) {
              const spots = [760, 875, 980, 1080];
              partnerTargetX = spots[Math.floor(Math.random() * spots.length)];
              partnerTimer = 3.5 + Math.random() * 4;
            }
          }
          partnerSprite.scale.y = 0.68 + Math.sin(elapsed * 2.4 + 1.5) * 0.008;
        }

        if (mochiSprite) {
          const mHop = mochiHop > 0 ? Math.sin(mochiHop * Math.PI) * 22 : 0;
          if (mochiHop > 0) mochiHop = Math.max(0, mochiHop - dt * 2.6);
          const mdx = mochiTargetX - mochiSprite.x;
          if (Math.abs(mdx) > 2) {
            const dir = Math.sign(mdx);
            mochiSprite.x += dir * 38 * dt;
            mochiSprite.scale.x = dir >= 0 ? 0.52 : -0.52;
            mochiSprite.y = 965 - mHop - Math.abs(Math.sin(elapsed * 8)) * 3;
          } else {
            mochiSprite.y = 965 - mHop;
            mochiTimer -= dt;
            if (mochiTimer <= 0) {
              const spots = [470, 560, 780, 960, 1140];
              mochiTargetX = spots[Math.floor(Math.random() * spots.length)];
              mochiTimer = 2.5 + Math.random() * 3.5;
            }
          }
          const facing = mochiSprite.scale.x >= 0 ? 1 : -1;
          mochiTail.position.set(mochiSprite.x + facing * 14, mochiSprite.y - 18);
          mochiTail.scale.x = facing;
          mochiTail.rotation = Math.sin(elapsed * 4.5) * 0.22;
        }

        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.node.x += p.vx;
          p.node.y += p.vy;
          p.life -= dt * 0.9;
          p.node.alpha = Math.max(0, p.life);
          if (p.life <= 0) {
            fxLayer.removeChild(p.node);
            p.node.destroy();
            particles.splice(i, 1);
          }
        }
      });

      visibilityHandler = () => {
        if (document.hidden) {
          app.ticker.stop();
        } else {
          app.ticker.start();
        }
      };
      document.addEventListener('visibilitychange', visibilityHandler);
    })();

    return () => {
      cancelled = true;
      if (visibilityHandler) {
        document.removeEventListener('visibilitychange', visibilityHandler);
      }
      if (appRef) {
        appRef.destroy(true, { children: true, texture: true });
        appRef = null;
      }
    };
  }, [
    activePeriod,
    myChibi,
    partnerChibi,
    myMood,
    partnerMood,
    myName,
    partnerName,
    todayFrameUrl,
    todayFrameCaption,
    todayFrameAuthor,
    locale,
  ]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#FAF3E7]">
      <div ref={hostRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

      {!hasDragged && (
        <div className="pointer-events-none absolute top-14 left-1/2 z-10 -translate-x-1/2 rounded-full border border-[#6E564B]/15 bg-[#FFFDF8]/85 px-3 py-1 text-[11px] font-bold text-[#6E564B]/80 shadow-xs backdrop-blur-sm">
          {locale === 'vi' ? '← Kéo ngang để ngắm toàn bộ phòng →' : '← Drag horizontally to explore →'}
        </div>
      )}

      {bubbleText && (
        <div className="pointer-events-none absolute bottom-20 left-1/2 z-20 w-max max-w-[88%] -translate-x-1/2 rounded-full border border-[#6E564B]/20 bg-[#FFFDF8]/95 px-4 py-1.5 text-center text-xs font-extrabold text-[#6E564B] shadow-lg backdrop-blur-sm">
          {bubbleText}
        </div>
      )}
    </div>
  );
}
