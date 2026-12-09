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
const WORLD_H = 820;
const OUTLINE = 0x4a3631;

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
    wall: 0xfff8ed,
    wallLower: 0xf7ead6,
    wallTrim: 0xe6ccb2,
    floor: 0xedd2b0,
    floorPlank: 0xdcb98e,
    sky: 0xbde6ff,
    windowSun: 0xfff3b0,
    ambientTint: 0xffffff,
    ambientAlpha: 0,
    lampOn: false,
  },
  sunset: {
    wall: 0xffe6d4,
    wallLower: 0xf5d1ba,
    wallTrim: 0xdfa98b,
    floor: 0xdfb995,
    floorPlank: 0xca9d74,
    sky: 0xff9f94,
    windowSun: 0xffd166,
    ambientTint: 0xff8e6b,
    ambientAlpha: 0.13,
    lampOn: true,
  },
  night: {
    wall: 0xd4d2e6,
    wallLower: 0xbebbd4,
    wallTrim: 0x9e9ab8,
    floor: 0xb69f8d,
    floorPlank: 0x9e8573,
    sky: 0x1b2646,
    windowSun: 0xfef08a,
    ambientTint: 0x111933,
    ambientAlpha: 0.25,
    lampOn: true,
  },
};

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

      // Camera Pan State (Drag left/right like Adorable Home)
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
        scale = Math.max(vh / WORLD_H, vw / WORLD_W);
        // Ensure world always covers height and allows nice horizontal panning on mobile
        if (WORLD_W * scale < vw) {
          scale = vw / WORLD_W;
        }
        world.scale.set(scale);
        const renderedW = WORLD_W * scale;
        const renderedH = WORLD_H * scale;
        world.y = Math.min(0, (vh - renderedH) / 2);
        minCamX = Math.min(0, vw - renderedW);
        // Center initially if never dragged
        if (camX === 0 && minCamX < 0) {
          camX = minCamX / 2;
        }
        camX = Math.max(minCamX, Math.min(0, camX));
        world.x = camX;
      };
      updateCameraLayout();
      app.renderer.on('resize', updateCameraLayout);

      // Horizontal Drag/Pan Handlers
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

      // ==================== 1. WALL & WOODEN PLANK FLOOR ====================
      const roomBg = new PIXI.Graphics();
      // Upper wall
      roomBg.rect(0, 0, WORLD_W, 400).fill(pal.wall);
      // Lower wainscot wall paneling
      roomBg.rect(0, 400, WORLD_W, 120).fill(pal.wallLower);
      for (let x = 20; x < WORLD_W; x += 64) {
        roomBg.moveTo(x, 404).lineTo(x, 516).stroke({ width: 1.5, color: pal.wallTrim, alpha: 0.45 });
      }
      // Wooden chair rail & baseboard
      roomBg.rect(0, 392, WORLD_W, 14).fill(pal.wallTrim).stroke({ width: 2, color: OUTLINE });
      roomBg.rect(0, 514, WORLD_W, 16).fill(pal.wallTrim).stroke({ width: 2, color: OUTLINE });

      // Floor planks
      roomBg.rect(0, 530, WORLD_W, WORLD_H - 530).fill(pal.floor);
      for (let row = 0; row < 7; row++) {
        const y = 568 + row * 42;
        roomBg.moveTo(0, y).lineTo(WORLD_W, y).stroke({ width: 1.8, color: pal.floorPlank, alpha: 0.8 });
        const offset = (row % 2) * 90;
        for (let px = offset; px < WORLD_W; px += 180) {
          roomBg.moveTo(px, y - 42).lineTo(px, y).stroke({ width: 1.5, color: pal.floorPlank, alpha: 0.55 });
        }
      }
      world.addChild(roomBg);

      // ==================== 2. LEFT ZONE: LARGE WINDOW, SUCCULENTS & SUNBEAM ====================
      const winX = 110;
      const winY = 104;
      const winW = 240;
      const winH = 236;

      const skyGfx = new PIXI.Graphics();
      skyGfx.roundRect(winX, winY, winW, winH, 16).fill(pal.sky);
      if (activePeriod === 'night') {
        skyGfx.circle(winX + 178, winY + 58, 22).fill(pal.windowSun);
        skyGfx.circle(winX + 188, winY + 52, 19).fill(pal.sky);
        [
          [winX + 44, winY + 46],
          [winX + 102, winY + 34],
          [winX + 68, winY + 95],
          [winX + 145, winY + 115],
          [winX + 195, winY + 142],
        ].forEach(([sx, sy]) => {
          skyGfx.circle(sx, sy, 2.5).fill(0xffffff);
        });
      } else {
        skyGfx.circle(winX + 185, winY + 58, 24).fill(pal.windowSun);
      }
      world.addChild(skyGfx);

      // Drifting clouds
      const cloudContainer = new PIXI.Container();
      if (activePeriod !== 'night') {
        const c1 = new PIXI.Graphics();
        c1.circle(0, 0, 16).circle(18, -6, 19).circle(36, 0, 15).fill({ color: 0xffffff, alpha: 0.88 });
        c1.position.set(winX + 42, winY + 62);
        cloudContainer.addChild(c1);

        const c2 = new PIXI.Graphics();
        c2.circle(0, 0, 12).circle(14, -4, 14).circle(28, 0, 12).fill({ color: 0xffffff, alpha: 0.78 });
        c2.position.set(winX + 125, winY + 118);
        cloudContainer.addChild(c2);
      }
      const winMask = new PIXI.Graphics().roundRect(winX, winY, winW, winH, 16).fill(0xffffff);
      cloudContainer.mask = winMask;
      world.addChild(winMask);
      world.addChild(cloudContainer);

      // Window frame, sill & pleated pastel curtains
      const winDecor = new PIXI.Graphics();
      winDecor.roundRect(winX, winY, winW, winH, 16).stroke({ width: 7, color: 0xfffdf8 });
      winDecor.roundRect(winX, winY, winW, winH, 16).stroke({ width: 2.8, color: OUTLINE });
      winDecor
        .moveTo(winX + winW / 2, winY)
        .lineTo(winX + winW / 2, winY + winH)
        .moveTo(winX, winY + winH / 2)
        .lineTo(winX + winW, winY + winH / 2)
        .stroke({ width: 4, color: 0xfffdf8 });
      // Curtains
      winDecor.roundRect(winX - 24, winY - 12, 46, winH + 28, 12).fill(0xffd1dc).stroke({ width: 2.6, color: OUTLINE });
      winDecor.roundRect(winX + winW - 22, winY - 12, 46, winH + 28, 12).fill(0xffd1dc).stroke({ width: 2.6, color: OUTLINE });
      // Curtain folds
      winDecor.moveTo(winX - 8, winY - 8).lineTo(winX - 8, winY + winH + 12).stroke({ width: 1.8, color: 0xf497b6 });
      winDecor.moveTo(winX + winW + 8, winY - 8).lineTo(winX + winW + 8, winY + winH + 12).stroke({ width: 1.8, color: 0xf497b6 });
      // Curtain rod
      winDecor.roundRect(winX - 36, winY - 22, winW + 72, 10, 5).fill(0xc89b7b).stroke({ width: 2.2, color: OUTLINE });
      // Window sill
      winDecor.roundRect(winX - 18, winY + winH - 4, winW + 36, 16, 6).fill(0xf3d5b5).stroke({ width: 2.4, color: OUTLINE });
      // Two tiny succulents on sill
      winDecor.roundRect(winX + 28, winY + winH - 28, 28, 24, 5).fill(0xe9c46a).stroke({ width: 2, color: OUTLINE });
      winDecor.ellipse(winX + 42, winY + winH - 36, 12, 11).fill(0x52b788).stroke({ width: 2, color: OUTLINE });
      winDecor.roundRect(winX + 180, winY + winH - 26, 24, 22, 5).fill(0xf4a261).stroke({ width: 2, color: OUTLINE });
      winDecor.roundRect(winX + 186, winY + winH - 48, 12, 24, 6).fill(0x40916c).stroke({ width: 2, color: OUTLINE });
      world.addChild(winDecor);

      // Diagonal sunbeam during day
      if (activePeriod === 'day') {
        const sunbeam = new PIXI.Graphics();
        sunbeam
          .poly([winX + 20, winY + winH + 12, winX + winW - 10, winY + winH + 12, winX + winW + 130, 620, winX + 60, 620])
          .fill({ color: 0xfff9c4, alpha: 0.24 });
        world.addChild(sunbeam);
      }

      // Tall Snake Plant on far left
      const leftPlant = new PIXI.Graphics();
      leftPlant.ellipse(90, 578, 34, 10).fill({ color: OUTLINE, alpha: 0.1 });
      leftPlant.roundRect(62, 514, 56, 62, 12).fill(0xf4a261).stroke({ width: 2.6, color: OUTLINE });
      leftPlant.poly([72, 514, 78, 420, 88, 514]).fill(0x52b788).stroke({ width: 2.2, color: OUTLINE });
      leftPlant.poly([84, 514, 94, 405, 104, 514]).fill(0x74c69d).stroke({ width: 2.2, color: OUTLINE });
      leftPlant.poly([96, 514, 110, 435, 112, 514]).fill(0x40916c).stroke({ width: 2.2, color: OUTLINE });
      world.addChild(leftPlant);

      // ==================== 3. CENTER ZONE: TODAY'S FRAME, CLOCK, SOFA, RUG & TEA TABLE ====================
      // Pastel Wall Clock
      const clock = new PIXI.Graphics();
      clock.circle(472, 152, 34).fill(0xfffdf9).stroke({ width: 3, color: OUTLINE });
      clock.circle(472, 152, 27).stroke({ width: 1.5, color: 0x9be2f2 });
      clock.moveTo(472, 152).lineTo(472, 134).stroke({ width: 2.6, color: OUTLINE, cap: 'round' });
      clock.moveTo(472, 152).lineTo(486, 158).stroke({ width: 2.2, color: 0xff7fa3, cap: 'round' });
      world.addChild(clock);

      // Today's Frame Wall Photo (with string & nail!)
      const frameX = 590;
      const frameY = 122;
      const frameW = 164;
      const frameH = 186;

      const wallFrameGroup = new PIXI.Container();
      wallFrameGroup.eventMode = 'static';
      wallFrameGroup.cursor = 'pointer';

      const frameArt = new PIXI.Graphics();
      frameArt.moveTo(frameX + frameW / 2, frameY - 28).lineTo(frameX + 24, frameY - 8).stroke({ width: 2, color: OUTLINE });
      frameArt.moveTo(frameX + frameW / 2, frameY - 28).lineTo(frameX + frameW - 24, frameY - 8).stroke({ width: 2, color: OUTLINE });
      frameArt.circle(frameX + frameW / 2, frameY - 28, 4).fill(0xc89b7b).stroke({ width: 1.8, color: OUTLINE });
      frameArt.roundRect(frameX - 10, frameY - 10, frameW + 20, frameH + 34, 14).fill(0xfffdf9).stroke({ width: 2.8, color: OUTLINE });
      frameArt.roundRect(frameX, frameY, frameW, frameH, 8).fill(0xf3e8ee).stroke({ width: 1.8, color: 0xd6c7cf });
      wallFrameGroup.addChild(frameArt);

      const frameCaptionText = new PIXI.Text({
        text: "Today's Frame",
        style: {
          fontFamily: 'Plus Jakarta Sans, sans-serif',
          fontSize: 13,
          fontWeight: '700',
          fill: 0x4a3631,
        },
      });
      frameCaptionText.anchor.set(0.5, 0);
      frameCaptionText.position.set(frameX + frameW / 2, frameY + frameH + 5);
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

      // Cozy Woven Oval Rug with Fringe
      const loungeDecor = new PIXI.Graphics();
      loungeDecor.ellipse(665, 678, 285, 78).fill(0xfde2e4).stroke({ width: 2.6, color: OUTLINE });
      loungeDecor.ellipse(665, 678, 245, 58).stroke({ width: 2, color: 0xf4a2b8, alpha: 0.7 });
      for (let fy = 640; fy <= 716; fy += 14) {
        loungeDecor.moveTo(372, fy).lineTo(384, fy).stroke({ width: 2.2, color: 0xf4a2b8 });
        loungeDecor.moveTo(946, fy).lineTo(958, fy).stroke({ width: 2.2, color: 0xf4a2b8 });
      }

      // Plush Pastel Sofa + Cushions + Throw Blanket
      loungeDecor.ellipse(660, 560, 210, 22).fill({ color: OUTLINE, alpha: 0.1 });
      // Sofa legs
      loungeDecor.roundRect(475, 535, 16, 26, 6).fill(0xc89b7b).stroke({ width: 2.4, color: OUTLINE });
      loungeDecor.roundRect(825, 535, 16, 26, 6).fill(0xc89b7b).stroke({ width: 2.4, color: OUTLINE });
      // Back & body
      loungeDecor.roundRect(465, 396, 390, 134, 30).fill(0x9be2f2).stroke({ width: 3, color: OUTLINE });
      // Armrests
      loungeDecor.roundRect(446, 444, 44, 98, 18).fill(0x7fd2e6).stroke({ width: 3, color: OUTLINE });
      loungeDecor.roundRect(830, 444, 44, 98, 18).fill(0x7fd2e6).stroke({ width: 3, color: OUTLINE });
      // Seat cushions
      loungeDecor.roundRect(486, 480, 174, 54, 16).fill(0xbef0fa).stroke({ width: 2.6, color: OUTLINE });
      loungeDecor.roundRect(662, 480, 174, 54, 16).fill(0xbef0fa).stroke({ width: 2.6, color: OUTLINE });
      // Throw pillows
      loungeDecor.roundRect(504, 424, 62, 54, 14).fill(0xff9ebb).stroke({ width: 2.5, color: OUTLINE });
      loungeDecor.roundRect(750, 428, 58, 50, 14).fill(0xfef08a).stroke({ width: 2.5, color: OUTLINE });
      // Cozy knit blanket draped over right cushion
      loungeDecor.roundRect(712, 466, 78, 86, 12).fill(0xffd6e0).stroke({ width: 2.5, color: OUTLINE });
      loungeDecor.moveTo(724, 486).lineTo(778, 486).moveTo(724, 512).lineTo(778, 512).stroke({ width: 2, color: 0xf497b6 });

      // Round Coffee Table + Tea Set
      loungeDecor.ellipse(665, 654, 95, 28).fill(0xd9a773).stroke({ width: 2.6, color: OUTLINE });
      loungeDecor.roundRect(615, 672, 12, 34, 5).fill(0xb98552).stroke({ width: 2.2, color: OUTLINE });
      loungeDecor.roundRect(703, 672, 12, 34, 5).fill(0xb98552).stroke({ width: 2.2, color: OUTLINE });
      // Teapot & 2 teacups
      loungeDecor.circle(648, 642, 14).fill(0xfffdf9).stroke({ width: 2.2, color: OUTLINE });
      loungeDecor.circle(648, 628, 4).fill(0xff9ebb).stroke({ width: 1.8, color: OUTLINE });
      loungeDecor.roundRect(682, 640, 14, 12, 4).fill(0x9be2f2).stroke({ width: 2, color: OUTLINE });
      loungeDecor.roundRect(702, 644, 14, 12, 4).fill(0xffd1dc).stroke({ width: 2, color: OUTLINE });

      // Floor Lamp
      loungeDecor.ellipse(925, 558, 28, 9).fill({ color: OUTLINE, alpha: 0.12 });
      loungeDecor.ellipse(925, 554, 24, 8).fill(0xc89b7b).stroke({ width: 2.2, color: OUTLINE });
      loungeDecor.moveTo(925, 552).lineTo(925, 290).stroke({ width: 5.5, color: OUTLINE });
      loungeDecor
        .poly([884, 302, 966, 302, 948, 232, 902, 232])
        .fill(pal.lampOn ? 0xfef08a : 0xfff8e7)
        .stroke({ width: 2.6, color: OUTLINE });
      world.addChild(loungeDecor);

      if (pal.lampOn) {
        const lampGlow = new PIXI.Graphics();
        lampGlow.circle(925, 310, 155).fill({ color: 0xfde047, alpha: 0.16 });
        world.addChild(lampGlow);
      }

      // ==================== 4. RIGHT ZONE: BOOKSHELF, MONSTERA & MOCHI CORNER ====================
      const rightDecor = new PIXI.Graphics();
      // Wooden Bookshelf
      rightDecor.roundRect(1015, 250, 170, 295, 14).fill(0xe6be9a).stroke({ width: 2.8, color: OUTLINE });
      rightDecor.roundRect(1028, 266, 144, 72, 6).fill(0xd4a373).stroke({ width: 2, color: OUTLINE });
      rightDecor.roundRect(1028, 354, 144, 76, 6).fill(0xd4a373).stroke({ width: 2, color: OUTLINE });
      rightDecor.roundRect(1028, 446, 144, 82, 6).fill(0xd4a373).stroke({ width: 2, color: OUTLINE });
      // Books on shelves
      [
        [1038, 282, 18, 54, 0xff9ebb],
        [1058, 288, 16, 48, 0x9be2f2],
        [1076, 278, 20, 58, 0xfef08a],
        [1042, 372, 20, 56, 0xa7f3d0],
        [1064, 380, 16, 48, 0xc4b5fd],
        [1110, 466, 22, 60, 0xfdba74],
        [1134, 472, 18, 54, 0x9be2f2],
      ].forEach(([bx, by, bw, bh, col]) => {
        rightDecor.roundRect(bx, by, bw, bh, 3).fill(col).stroke({ width: 2, color: OUTLINE });
      });

      // Big Monstera on far right
      rightDecor.roundRect(1235, 472, 72, 68, 14).fill(0xf4a261).stroke({ width: 2.6, color: OUTLINE });
      rightDecor.ellipse(1250, 442, 32, 22).fill(0x52b788).stroke({ width: 2.4, color: OUTLINE });
      rightDecor.ellipse(1292, 434, 34, 24).fill(0x40916c).stroke({ width: 2.4, color: OUTLINE });
      rightDecor.ellipse(1272, 405, 28, 24).fill(0x74c69d).stroke({ width: 2.4, color: OUTLINE });

      // Mochi's Cat Tree / Scratcher
      rightDecor.roundRect(1025, 622, 86, 18, 8).fill(0xf3d5b5).stroke({ width: 2.4, color: OUTLINE });
      rightDecor.roundRect(1058, 534, 22, 90, 6).fill(0xd4a373).stroke({ width: 2.4, color: OUTLINE });
      rightDecor.roundRect(1032, 518, 74, 18, 8).fill(0xffd1dc).stroke({ width: 2.4, color: OUTLINE });
      rightDecor.moveTo(1042, 536).lineTo(1042, 564).stroke({ width: 2, color: OUTLINE });
      rightDecor.circle(1042, 570, 9).fill(0xff9ebb).stroke({ width: 2, color: OUTLINE });

      // Mochi's Cozy Round Cushion Bed
      rightDecor.ellipse(1192, 646, 56, 22).fill(0xffd1dc).stroke({ width: 2.6, color: OUTLINE });
      rightDecor.ellipse(1192, 642, 38, 13).fill(0xfff0f3).stroke({ width: 1.8, color: 0xf497b6 });

      // Mochi's Food & Water Bowls
      rightDecor.roundRect(1140, 704, 108, 34, 10).fill(0xfffdf9).stroke({ width: 2, color: 0xd6c7cf });
      rightDecor.ellipse(1168, 720, 20, 10).fill(0x9be2f2).stroke({ width: 2.2, color: OUTLINE });
      rightDecor.ellipse(1220, 720, 20, 10).fill(0xfde68a).stroke({ width: 2.2, color: OUTLINE });
      world.addChild(rightDecor);

      // ==================== 5. LIVING ACTORS: 2 CHIBIS + MOCHI ====================
      const actorsLayer = new PIXI.Container();
      world.addChild(actorsLayer);

      const myUri = buildChibiDataUri(myChibi, myMood);
      const partnerUri = buildChibiDataUri(partnerChibi, partnerMood);

      let mySprite: import('pixi.js').Sprite | null = null;
      let partnerSprite: import('pixi.js').Sprite | null = null;
      let myHop = 0;
      let partnerHop = 0;
      let myTargetX = 360;
      let partnerTargetX = 875;
      let myTimer = 3;
      let partnerTimer = 4;

      void Promise.all([loadHtmlImage(myUri), loadHtmlImage(partnerUri)]).then(([myImg, pImg]) => {
        if (cancelled) return;
        if (myImg) {
          const sp = new PIXI.Sprite(PIXI.Texture.from(myImg));
          sp.anchor.set(0.5, 1);
          sp.scale.set(0.76);
          sp.position.set(360, 628);
          sp.eventMode = 'static';
          sp.cursor = 'pointer';
          sp.on('pointertap', () => {
            if (dragDistance > 10) return;
            myHop = 1;
            spawnHearts(sp.x, sp.y - 165, 5);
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
          sp.scale.set(-0.76, 0.76);
          sp.position.set(875, 628);
          sp.eventMode = 'static';
          sp.cursor = 'pointer';
          sp.on('pointertap', () => {
            if (dragDistance > 10) return;
            partnerHop = 1;
            spawnHearts(sp.x, sp.y - 165, 5);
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
      });

      // Mochi Cat
      const mochiGroup = new PIXI.Container();
      mochiGroup.position.set(665, 725);
      mochiGroup.scale.set(1.28);
      mochiGroup.eventMode = 'static';
      mochiGroup.cursor = 'pointer';

      const mochiTail = new PIXI.Graphics();
      mochiTail
        .moveTo(0, 0)
        .bezierCurveTo(18, -8, 22, -24, 14, -26)
        .stroke({ width: 7, color: 0xffffff, cap: 'round' });
      mochiTail
        .moveTo(0, 0)
        .bezierCurveTo(18, -8, 22, -24, 14, -26)
        .stroke({ width: 2.2, color: OUTLINE, cap: 'round' });
      mochiTail.position.set(20, -10);
      mochiGroup.addChild(mochiTail);

      const mochiBody = new PIXI.Graphics();
      mochiBody.ellipse(0, 4, 24, 6).fill({ color: OUTLINE, alpha: 0.12 });
      mochiBody.ellipse(0, -14, 24, 18).fill(0xffffff).stroke({ width: 2.3, color: OUTLINE });
      mochiBody.poly([-18, -24, -13, -38, -4, -28]).fill(0xffffff).stroke({ width: 2.2, color: OUTLINE });
      mochiBody.poly([18, -24, 13, -38, 4, -28]).fill(0xffffff).stroke({ width: 2.2, color: OUTLINE });
      mochiBody.poly([-15, -26, -12, -34, -7, -28]).fill(0xffb3c6);
      mochiBody.poly([15, -26, 12, -34, 7, -28]).fill(0xffb3c6);
      mochiBody.circle(-8, -16, 2.3).fill(OUTLINE);
      mochiBody.circle(8, -16, 2.3).fill(OUTLINE);
      mochiBody.ellipse(-13, -11, 3.8, 2.1).fill({ color: 0xff8fa3, alpha: 0.65 });
      mochiBody.ellipse(13, -11, 3.8, 2.1).fill({ color: 0xff8fa3, alpha: 0.65 });
      mochiBody.poly([-2, -13, 2, -13, 0, -10]).fill(0xff7fa3);
      mochiGroup.addChild(mochiBody);
      actorsLayer.addChild(mochiGroup);

      // FX Hearts Layer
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

      let mochiHop = 0;
      let mochiTargetX = 665;
      let mochiPauseTimer = 2.4;

      mochiGroup.on('pointertap', () => {
        if (dragDistance > 10) return;
        mochiHop = 1;
        spawnHearts(mochiGroup.x, mochiGroup.y - 52, 6);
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

      if (pal.ambientAlpha > 0) {
        const overlay = new PIXI.Graphics();
        overlay.rect(0, 0, WORLD_W, WORLD_H).fill({ color: pal.ambientTint, alpha: pal.ambientAlpha });
        overlay.eventMode = 'none';
        world.addChild(overlay);
      }

      // ==================== 6. 60FPS GAME LOOP ====================
      let elapsed = 0;
      app.ticker.add((ticker) => {
        const dt = Math.min(ticker.deltaMS / 1000, 0.05);
        elapsed += dt;

        cloudContainer.children.forEach((c, idx) => {
          c.x += (idx === 0 ? 8 : 5) * dt;
          if (c.x > winX + winW + 25) c.x = winX - 45;
        });

        // Chibi 1 gentle stroll & hop
        if (mySprite) {
          const hop = myHop > 0 ? Math.sin(myHop * Math.PI) * 24 : 0;
          if (myHop > 0) myHop = Math.max(0, myHop - dt * 2.4);
          const dx = myTargetX - mySprite.x;
          if (Math.abs(dx) > 2) {
            const dir = Math.sign(dx);
            mySprite.x += dir * 32 * dt;
            mySprite.scale.x = dir >= 0 ? 0.76 : -0.76;
            mySprite.y = 628 - hop - Math.abs(Math.sin(elapsed * 7)) * 3;
          } else {
            mySprite.y = 628 - hop;
            myTimer -= dt;
            if (myTimer <= 0) {
              const spots = [225, 360, 480, 560];
              myTargetX = spots[Math.floor(Math.random() * spots.length)];
              myTimer = 3.5 + Math.random() * 4;
            }
          }
          mySprite.scale.y = 0.76 + Math.sin(elapsed * 2.4) * 0.01;
        }

        // Chibi 2 gentle stroll & hop
        if (partnerSprite) {
          const hop = partnerHop > 0 ? Math.sin(partnerHop * Math.PI) * 24 : 0;
          if (partnerHop > 0) partnerHop = Math.max(0, partnerHop - dt * 2.4);
          const dx = partnerTargetX - partnerSprite.x;
          if (Math.abs(dx) > 2) {
            const dir = Math.sign(dx);
            partnerSprite.x += dir * 30 * dt;
            partnerSprite.scale.x = dir >= 0 ? 0.76 : -0.76;
            partnerSprite.y = 628 - hop - Math.abs(Math.sin(elapsed * 7 + 1)) * 3;
          } else {
            partnerSprite.y = 628 - hop;
            partnerTimer -= dt;
            if (partnerTimer <= 0) {
              const spots = [760, 875, 980, 1080];
              partnerTargetX = spots[Math.floor(Math.random() * spots.length)];
              partnerTimer = 3.5 + Math.random() * 4;
            }
          }
          partnerSprite.scale.y = 0.76 + Math.sin(elapsed * 2.4 + 1.5) * 0.01;
        }

        // Mochi tail wag + wandering
        mochiTail.rotation = Math.sin(elapsed * 4.5) * 0.24;
        const mHop = mochiHop > 0 ? Math.sin(mochiHop * Math.PI) * 26 : 0;
        if (mochiHop > 0) mochiHop = Math.max(0, mochiHop - dt * 2.6);

        const mdx = mochiTargetX - mochiGroup.x;
        if (Math.abs(mdx) > 2) {
          const dir = Math.sign(mdx);
          mochiGroup.x += dir * 42 * dt;
          mochiGroup.scale.x = dir >= 0 ? 1.28 : -1.28;
          mochiGroup.y = 725 - mHop - Math.abs(Math.sin(elapsed * 8)) * 4;
        } else {
          mochiGroup.y = 725 - mHop;
          mochiPauseTimer -= dt;
          if (mochiPauseTimer <= 0) {
            const spots = [450, 560, 665, 860, 1050, 1170];
            mochiTargetX = spots[Math.floor(Math.random() * spots.length)];
            mochiPauseTimer = 2.5 + Math.random() * 3.5;
          }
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
    <div className="relative h-full w-full overflow-hidden bg-[#FFF8ED]">
      <div ref={hostRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

      {!hasDragged && (
        <div className="pointer-events-none absolute top-14 left-1/2 z-10 -translate-x-1/2 rounded-full border border-[#4A3631]/15 bg-[#FFFDF8]/85 px-3 py-1 text-[11px] font-bold text-[#4A3631]/80 shadow-xs backdrop-blur-sm">
          {locale === 'vi' ? '← Kéo ngang để ngắm toàn bộ phòng →' : '← Drag horizontally to explore →'}
        </div>
      )}

      {bubbleText && (
        <div className="pointer-events-none absolute bottom-20 left-1/2 z-20 w-max max-w-[88%] -translate-x-1/2 rounded-full border-2 border-[#4A3631]/20 bg-[#FFFDF8]/95 px-4 py-1.5 text-center text-xs font-extrabold text-[#4A3631] shadow-lg backdrop-blur-sm">
          {bubbleText}
        </div>
      )}
    </div>
  );
}
