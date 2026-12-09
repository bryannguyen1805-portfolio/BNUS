'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { ChibiAppearance } from '@/providers/OurhomeProvider';
import {
  CHIBI_HAIR_COLORS,
  CHIBI_OUTFITS,
  CHIBI_SKIN_TONES,
} from './chibiCatalog';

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
const WORLD_H = 760;
const OUTLINE = 0x2a2321;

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
    floor: number;
    floorLine: number;
    gardenGrass: number;
    gardenBush: number;
    skyTint: number;
    ambientTint: number;
    ambientAlpha: number;
  }
> = {
  day: {
    wall: 0xf7f5ee,
    floor: 0xdfc5a4,
    floorLine: 0xc5a682,
    gardenGrass: 0xa4cc7f,
    gardenBush: 0x5c9460,
    skyTint: 0xd9f0ff,
    ambientTint: 0xffffff,
    ambientAlpha: 0,
  },
  sunset: {
    wall: 0xf5e5d8,
    floor: 0xd4b290,
    floorLine: 0xb9936f,
    gardenGrass: 0x99b36b,
    gardenBush: 0x4f7d53,
    skyTint: 0xffc4a3,
    ambientTint: 0xff9369,
    ambientAlpha: 0.12,
  },
  night: {
    wall: 0xd3d4e0,
    floor: 0xb09c88,
    floorLine: 0x94806d,
    gardenGrass: 0x4b6e52,
    gardenBush: 0x2f4d3a,
    skyTint: 0x222c4a,
    ambientTint: 0x10172b,
    ambientAlpha: 0.28,
  },
};

/**
 * Adorable Home signature walking white cat (side-profile 4-leg pose matching screenshot #1)
 */
function buildAdorableCatDataUri(): string {
  const ink = '#2A2321';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 80" width="220" height="160" fill="none">
    <ellipse cx="56" cy="68" rx="28" ry="5" fill="${ink}" opacity="0.1"/>
    <!-- Tail curving up softly on right -->
    <path d="M77 45 C90 42 93 52 86 58" stroke="#FFFFFF" stroke-width="6.5" stroke-linecap="round"/>
    <path d="M77 45 C90 42 93 52 86 58" stroke="${ink}" stroke-width="2" stroke-linecap="round"/>
    <!-- Back legs -->
    <path d="M68 50 L72 64 C73 67 67 67 66 64 L62 52" fill="#FFFFFF" stroke="${ink}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M76 47 L81 61 C82 64 76 64 75 61 L71 50" fill="#FFFFFF" stroke="${ink}" stroke-width="1.8" stroke-linejoin="round"/>
    <!-- Cat Torso -->
    <path d="M35 44 C42 35 66 34 78 44 C82 48 81 56 72 57 L42 57 C34 57 32 49 35 44 Z" fill="#FFFFFF" stroke="${ink}" stroke-width="1.9" stroke-linejoin="round"/>
    <!-- Front legs -->
    <path d="M38 52 L35 65 C34 68 40 68 41 65 L44 54" fill="#FFFFFF" stroke="${ink}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M46 53 L47 66 C47 69 53 69 53 66 L52 54" fill="#FFFFFF" stroke="${ink}" stroke-width="1.8" stroke-linejoin="round"/>
    <!-- Round Head -->
    <ellipse cx="34" cy="34" rx="14.5" ry="12.5" fill="#FFFFFF" stroke="${ink}" stroke-width="1.9"/>
    <!-- Pointed Ears -->
    <path d="M23 26 L21 15 L31 22 Z" fill="#FFFFFF" stroke="${ink}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M44 25 L47 15 L37 22 Z" fill="#FFFFFF" stroke="${ink}" stroke-width="1.8" stroke-linejoin="round"/>
    <!-- Tiny Adorable Home face -->
    <circle cx="28" cy="33" r="1.7" fill="${ink}"/>
    <circle cx="38" cy="33" r="1.7" fill="${ink}"/>
    <path d="M30 37.5 Q32 39.5 33.5 37.5 Q35 39.5 37 37.5" stroke="${ink}" stroke-width="1.4" stroke-linecap="round" fill="none"/>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * Seated couple on the sofa (seen from cozy 3/4 back-view with arms around each other,
 * matching Adorable Home screenshot #1, using each partner's real hair & outfit colors!)
 */
function buildSeatedCoupleDataUri(
  left: ChibiAppearance,
  right: ChibiAppearance
): string {
  const ink = '#2A2321';
  const leftSkin = CHIBI_SKIN_TONES.find((s) => s.id === left.skinTone) ?? CHIBI_SKIN_TONES[1];
  const leftHair = CHIBI_HAIR_COLORS.find((c) => c.id === left.hairColor) ?? CHIBI_HAIR_COLORS[0];
  const leftOutfit = CHIBI_OUTFITS.find((o) => o.id === left.outfit) ?? CHIBI_OUTFITS[0];

  const rightSkin = CHIBI_SKIN_TONES.find((s) => s.id === right.skinTone) ?? CHIBI_SKIN_TONES[0];
  const rightHair = CHIBI_HAIR_COLORS.find((c) => c.id === right.hairColor) ?? CHIBI_HAIR_COLORS[1];
  const rightOutfit = CHIBI_OUTFITS.find((o) => o.id === right.outfit) ?? CHIBI_OUTFITS[5];

  const leftLongHair =
    left.hairStyle === 'long_silky' || left.hairStyle === 'bob_bangs'
      ? `<path d="M68 58 C65 76 66 94 72 98 L108 98 C114 94 115 76 112 58 Z" fill="${leftHair.hex}" stroke="${ink}" stroke-width="2"/>`
      : '';
  const rightLongHair =
    right.hairStyle === 'long_silky' || right.hairStyle === 'bob_bangs'
      ? `<path d="M138 58 C135 78 136 96 142 100 L178 100 C184 96 185 78 182 58 Z" fill="${rightHair.hex}" stroke="${ink}" stroke-width="2"/>`
      : '';

  const leftBun =
    left.hairStyle === 'messy_bun'
      ? `<circle cx="90" cy="34" r="9" fill="${leftHair.hex}" stroke="${ink}" stroke-width="2"/>`
      : '';
  const rightBun =
    right.hairStyle === 'messy_bun'
      ? `<circle cx="160" cy="34" r="9" fill="${rightHair.hex}" stroke="${ink}" stroke-width="2"/>`
      : '';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 250 140" width="500" height="280" fill="none">
    <!-- Left partner torso & shoulders -->
    <path d="M56 112 C56 84 68 78 90 78 C112 78 122 86 122 112 Z" fill="${leftOutfit.primary}" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/>
    <!-- Right partner torso & shoulders -->
    <path d="M126 112 C126 86 138 78 160 78 C182 78 194 84 194 112 Z" fill="${rightOutfit.primary}" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/>
    <!-- Cozy arm wrapped around shoulder -->
    <path d="M112 92 C128 96 145 96 156 90" stroke="${leftSkin.hex}" stroke-width="9" stroke-linecap="round"/>
    <path d="M112 92 C128 96 145 96 156 90" stroke="${ink}" stroke-width="2" stroke-linecap="round"/>
    <!-- Left head & hair -->
    ${leftLongHair}
    <rect x="84" y="68" width="12" height="14" rx="4" fill="${leftSkin.hex}" stroke="${ink}" stroke-width="1.8"/>
    <ellipse cx="90" cy="54" rx="19" ry="18" fill="${leftSkin.hex}" stroke="${ink}" stroke-width="2"/>
    <path d="M70 55 C70 36 80 32 90 32 C100 32 110 36 110 55 C106 62 100 66 90 66 C80 66 74 62 70 55 Z" fill="${leftHair.hex}" stroke="${ink}" stroke-width="2"/>
    ${leftBun}
    <!-- Right head & hair -->
    ${rightLongHair}
    <rect x="154" y="68" width="12" height="14" rx="4" fill="${rightSkin.hex}" stroke="${ink}" stroke-width="1.8"/>
    <ellipse cx="160" cy="54" rx="19" ry="18" fill="${rightSkin.hex}" stroke="${ink}" stroke-width="2"/>
    <path d="M140 55 C140 36 150 32 160 32 C170 32 180 36 180 55 C176 62 170 66 160 66 C150 66 144 62 140 55 Z" fill="${rightHair.hex}" stroke="${ink}" stroke-width="2"/>
    ${rightBun}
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
        // 16:9 horizontal world (1400x760): landscape sees entire room, portrait pans smoothly
        scale = Math.max(vh / WORLD_H, vw / WORLD_W);
        world.scale.set(scale);
        const renderedW = WORLD_W * scale;
        const renderedH = WORLD_H * scale;
        world.y = Math.min(0, (vh - renderedH) / 2);
        minCamX = Math.min(0, vw - renderedW);
        if (camX === 0 && minCamX < 0) {
          camX = minCamX * 0.45;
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

      // ==================== 1. ADORABLE HOME 2.5D ROOM SHELL (Diagonal Floor + Ivory Wall) ====================
      const room = new PIXI.Graphics();
      // Back wall
      room.rect(0, 0, WORLD_W, 330).fill(pal.wall);
      // Diagonal wooden floor starting from sliding glass door (x=310,y=330 -> x=0,y=760)
      room.rect(0, 330, WORLD_W, WORLD_H - 330).fill(pal.floor);
      room.moveTo(310, 330).lineTo(WORLD_W, 330).stroke({ width: 2.2, color: OUTLINE });

      // Horizontal floor planks + diagonal plank joints matching Adorable Home #1
      for (let py = 368; py < WORLD_H; py += 38) {
        room.moveTo(0, py).lineTo(WORLD_W, py).stroke({ width: 1.3, color: pal.floorLine, alpha: 0.75 });
      }
      for (let px = 60; px < WORLD_W + 400; px += 155) {
        room.moveTo(px, 330).lineTo(px - 310, WORLD_H).stroke({ width: 1.2, color: pal.floorLine, alpha: 0.5 });
      }
      world.addChild(room);

      // ==================== 2. LEFT: ANGLED SLIDING GLASS GARDEN DOOR ====================
      const door = new PIXI.Graphics();
      // Outside garden background (clipped behind angled door frame)
      door.poly([0, 0, 310, 0, 310, 330, 0, 690]).fill(pal.skyTint);
      // Garden grass & walkway
      door.poly([0, 210, 310, 120, 310, 330, 0, 690]).fill(pal.gardenGrass);
      // Wooden garden fence posts
      [35, 115, 195, 265].forEach((fx) => {
        const fy = 120 - fx * 0.16;
        door.roundRect(fx, fy - 42, 24, 58, 4).fill(0xf4efe6).stroke({ width: 1.8, color: OUTLINE });
      });
      // Green garden bushes
      door.circle(55, 175, 36).circle(120, 155, 40).circle(205, 130, 38).circle(270, 115, 30).fill(pal.gardenBush);
      // Patio wooden deck
      door.poly([0, 560, 270, 285, 310, 330, 0, 690]).fill(0xe4d5bd).stroke({ width: 1.8, color: OUTLINE });

      // Glass door sliding frames
      door.poly([0, 0, 310, 0, 310, 330, 0, 690]).stroke({ width: 8, color: 0xffffff });
      door.poly([0, 0, 310, 0, 310, 330, 0, 690]).stroke({ width: 2.2, color: OUTLINE });
      door.moveTo(155, 0).lineTo(155, 510).stroke({ width: 6, color: 0xffffff });
      door.moveTo(152, 0).lineTo(152, 514).stroke({ width: 2, color: OUTLINE });
      door.moveTo(158, 0).lineTo(158, 506).stroke({ width: 2, color: OUTLINE });

      // Diagonal welcome mat inside door
      door.poly([185, 500, 250, 500, 335, 395, 270, 395]).fill(0xf7f3e8).stroke({ width: 1.8, color: OUTLINE });
      door.moveTo(197, 486).lineTo(259, 486).stroke({ width: 2, color: 0xe79e85 });
      world.addChild(door);

      // ==================== 3. CENTER BACK WALL: WOODEN CABINET + TODAY'S FRAME ====================
      const cabinet = new PIXI.Graphics();
      // 3-drawer oak sideboard (like screenshot #1!)
      cabinet.roundRect(525, 264, 270, 74, 4).fill(0xd4b475).stroke({ width: 2.2, color: OUTLINE });
      cabinet.rect(535, 274, 80, 52).stroke({ width: 1.6, color: OUTLINE });
      cabinet.rect(620, 274, 80, 52).stroke({ width: 1.6, color: OUTLINE });
      cabinet.rect(705, 274, 80, 52).stroke({ width: 1.6, color: OUTLINE });
      cabinet.circle(575, 300, 3.5).fill(0x9e7652).stroke({ width: 1.5, color: OUTLINE });
      cabinet.circle(660, 300, 3.5).fill(0x9e7652).stroke({ width: 1.5, color: OUTLINE });
      cabinet.circle(745, 300, 3.5).fill(0x9e7652).stroke({ width: 1.5, color: OUTLINE });
      // Short legs
      cabinet.rect(538, 338, 10, 14).fill(0x9e7652).stroke({ width: 1.8, color: OUTLINE });
      cabinet.rect(772, 338, 10, 14).fill(0x9e7652).stroke({ width: 1.8, color: OUTLINE });
      world.addChild(cabinet);

      // Today's Frame Wall Photo above cabinet
      const frameX = 598;
      const frameY = 74;
      const frameW = 124;
      const frameH = 142;

      const wallFrameGroup = new PIXI.Container();
      wallFrameGroup.eventMode = 'static';
      wallFrameGroup.cursor = 'pointer';

      const frameArt = new PIXI.Graphics();
      frameArt.roundRect(frameX - 8, frameY - 8, frameW + 16, frameH + 28, 8).fill(0xfffdf8).stroke({ width: 2.1, color: OUTLINE });
      frameArt.roundRect(frameX, frameY, frameW, frameH, 4).fill(0xf0ebe3).stroke({ width: 1.4, color: 0xd0c6b8 });
      wallFrameGroup.addChild(frameArt);

      const frameLabel = new PIXI.Text({
        text: "Today's Frame",
        style: {
          fontFamily: 'Plus Jakarta Sans, sans-serif',
          fontSize: 11,
          fontWeight: '700',
          fill: 0x2a2321,
        },
      });
      frameLabel.anchor.set(0.5, 0);
      frameLabel.position.set(frameX + frameW / 2, frameY + frameH + 4);
      wallFrameGroup.addChild(frameLabel);

      wallFrameGroup.on('pointertap', () => {
        if (dragDistance > 10) return;
        if (todayFrameUrl) {
          const cap = todayFrameCaption ? `“${todayFrameCaption}”` : '';
          const by = todayFrameAuthor ? `${todayFrameAuthor}: ` : '';
          showBubble(`📸 ${by}${cap || (locale === 'vi' ? 'Khoảnh khắc hôm nay trên tường!' : 'Today’s Frame!')}`);
        } else {
          showBubble(
            locale === 'vi'
              ? '📸 Chụp Today’s Frame ngoài Home để treo ảnh lên tường nhé!'
              : '📸 Snap a Today’s Frame at Home to hang it here!'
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
          const mask = new PIXI.Graphics().roundRect(frameX, frameY, frameW, frameH, 4).fill(0xffffff);
          photo.mask = mask;
          wallFrameGroup.addChild(mask);
          wallFrameGroup.addChild(photo);
        });
      }

      // ==================== 4. RIGHT: DIAGONAL WOODEN STAIRCASE ====================
      const stairs = new PIXI.Graphics();
      // Stair steps
      for (let i = 0; i < 7; i++) {
        const sx = 1085 + i * 38;
        const sy = 40 + i * 44;
        stairs.rect(sx, sy, 145, 28).fill(0x9e7652).stroke({ width: 2, color: OUTLINE });
      }
      // Diagonal outer handrail & posts
      stairs.poly([1045, 0, 1080, 0, 1345, 340, 1310, 340]).fill(0x8a6443).stroke({ width: 2.2, color: OUTLINE });
      [0, 1, 2, 3, 4].forEach((p) => {
        const px = 1095 + p * 52;
        const py = 25 + p * 62;
        stairs.rect(px, py - 90, 14, 92).fill(0x9e7652).stroke({ width: 1.8, color: OUTLINE });
      });
      stairs.poly([1045, -75, 1075, -75, 1355, 255, 1325, 255]).fill(0x9e7652).stroke({ width: 2.2, color: OUTLINE });
      world.addChild(stairs);

      // ==================== 5. FOREGROUND: COFFEE TABLE + COUPLE SEATED ON SOFA ====================
      // Low ivory coffee table (in front of sofa like screenshot #1)
      const table = new PIXI.Graphics();
      table.roundRect(475, 480, 290, 62, 6).fill(0xf3efe6).stroke({ width: 2.2, color: OUTLINE });
      table.roundRect(475, 470, 290, 42, 6).fill(0xfaf8f2).stroke({ width: 2.2, color: OUTLINE });
      table.rect(492, 540, 20, 24).fill(0xe4dfd3).stroke({ width: 2, color: OUTLINE });
      table.rect(728, 540, 20, 24).fill(0xe4dfd3).stroke({ width: 2, color: OUTLINE });
      world.addChild(table);

      // Couple seated on sofa (back-view cuddling, interactive!)
      const sofaGroup = new PIXI.Container();
      sofaGroup.eventMode = 'static';
      sofaGroup.cursor = 'pointer';

      // Sofa back seat behind couple
      const sofaBack = new PIXI.Graphics();
      sofaBack.roundRect(350, 565, 535, 155, 16).fill(0x7c8388).stroke({ width: 2.4, color: OUTLINE });
      sofaGroup.addChild(sofaBack);

      const coupleLayer = new PIXI.Container();
      sofaGroup.addChild(coupleLayer);

      // Sofa armrests & lower backrest framing couple from behind (exactly like screenshot #1!)
      const sofaFront = new PIXI.Graphics();
      sofaFront.roundRect(338, 608, 72, 130, 12).fill(0x6c7378).stroke({ width: 2.4, color: OUTLINE });
      sofaFront.roundRect(825, 608, 72, 130, 12).fill(0x6c7378).stroke({ width: 2.4, color: OUTLINE });
      sofaFront.roundRect(398, 636, 438, 102, 12).fill(0x7c8388).stroke({ width: 2.4, color: OUTLINE });
      sofaGroup.addChild(sofaFront);
      world.addChild(sofaGroup);

      const coupleUri = buildSeatedCoupleDataUri(myChibi, partnerChibi);
      let coupleSprite: import('pixi.js').Sprite | null = null;
      let coupleHop = 0;

      void loadHtmlImage(coupleUri).then((img) => {
        if (!img || cancelled) return;
        const sp = new PIXI.Sprite(PIXI.Texture.from(img));
        sp.anchor.set(0.5, 1);
        sp.scale.set(0.68);
        sp.position.set(618, 658);
        coupleLayer.addChild(sp);
        coupleSprite = sp;
      });

      sofaGroup.on('pointertap', () => {
        if (dragDistance > 10) return;
        coupleHop = 1;
        spawnHearts(618, 530, 6);
        const msg =
          myMood === 'missing_you' || partnerMood === 'missing_you'
            ? `${myName} & ${partnerName}: Đang nhớ nhau quá trời 💗`
            : `${myName} & ${partnerName}: Ngồi sofa chill cùng Mochi nè ✨`;
        showBubble(msg);
      });

      // ==================== 6. MOCHI WALKING CAT ON WOODEN FLOOR ====================
      const catUri = buildAdorableCatDataUri();
      let catSprite: import('pixi.js').Sprite | null = null;
      let catHop = 0;
      let catTargetX = 875;
      let catTargetY = 445;
      let catTimer = 2.5;

      void loadHtmlImage(catUri).then((img) => {
        if (!img || cancelled) return;
        const sp = new PIXI.Sprite(PIXI.Texture.from(img));
        sp.anchor.set(0.5, 1);
        sp.scale.set(0.54);
        sp.position.set(875, 445);
        sp.eventMode = 'static';
        sp.cursor = 'pointer';
        sp.on('pointertap', () => {
          if (dragDistance > 10) return;
          catHop = 1;
          spawnHearts(sp.x, sp.y - 60, 6);
          showBubble(
            locale === 'vi'
              ? 'Meo~ Mochi đang chạy lon ton trong phòng khách nè 💗'
              : 'Meow~ Mochi is strolling across the wooden floor 💗'
          );
        });
        world.addChild(sp);
        catSprite = sp;
      });

      // FX Hearts Layer
      const fxLayer = new PIXI.Container();
      world.addChild(fxLayer);

      const particles: { node: import('pixi.js').Text; vy: number; vx: number; life: number }[] = [];
      function spawnHearts(x: number, y: number, count: number) {
        for (let i = 0; i < count; i++) {
          const heart = new PIXI.Text({
            text: i % 2 === 0 ? '💗' : '✨',
            style: { fontSize: 20 + Math.random() * 6 },
          });
          heart.anchor.set(0.5);
          heart.position.set(x + (Math.random() - 0.5) * 44, y + (Math.random() - 0.5) * 16);
          fxLayer.addChild(heart);
          particles.push({
            node: heart,
            vy: -1.3 - Math.random() * 0.8,
            vx: (Math.random() - 0.5) * 0.7,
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

        if (coupleSprite) {
          const hop = coupleHop > 0 ? Math.sin(coupleHop * Math.PI) * 10 : 0;
          if (coupleHop > 0) coupleHop = Math.max(0, coupleHop - dt * 2.5);
          coupleSprite.y = 658 - hop;
          coupleSprite.scale.y = 0.68 + Math.sin(elapsed * 2) * 0.006;
        }

        if (catSprite) {
          const hop = catHop > 0 ? Math.sin(catHop * Math.PI) * 18 : 0;
          if (catHop > 0) catHop = Math.max(0, catHop - dt * 2.6);
          const dx = catTargetX - catSprite.x;
          const dy = catTargetY - catSprite.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 3) {
            catSprite.x += (dx / dist) * 34 * dt;
            catSprite.y += (dy / dist) * 18 * dt - hop * 0.05;
            catSprite.scale.x = dx < 0 ? 0.54 : -0.54;
            catSprite.y -= Math.abs(Math.sin(elapsed * 8)) * 0.35;
          } else {
            catSprite.y = catTargetY - hop;
            catTimer -= dt;
            if (catTimer <= 0) {
              const spots: [number, number][] = [
                [420, 430],
                [860, 445],
                [990, 520],
                [760, 415],
                [1080, 610],
              ];
              const next = spots[Math.floor(Math.random() * spots.length)];
              catTargetX = next[0];
              catTargetY = next[1];
              catTimer = 2.6 + Math.random() * 3.5;
            }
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
    <div className="relative h-full w-full overflow-hidden bg-[#F7F5EE]">
      <div ref={hostRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

      {!hasDragged && (
        <div className="pointer-events-none absolute top-14 left-1/2 z-10 -translate-x-1/2 rounded-full border border-[#2A2321]/15 bg-[#FFFDF8]/88 px-3 py-1 text-[11px] font-bold text-[#2A2321]/80 shadow-xs backdrop-blur-sm">
          {locale === 'vi' ? '← Kéo ngang để ngắm toàn bộ phòng →' : '← Drag horizontally to explore →'}
        </div>
      )}

      {bubbleText && (
        <div className="pointer-events-none absolute bottom-18 left-1/2 z-20 w-max max-w-[88%] -translate-x-1/2 rounded-full border border-[#2A2321]/25 bg-[#FFFDF8]/95 px-4 py-1.5 text-center text-xs font-extrabold text-[#2A2321] shadow-lg backdrop-blur-sm">
          {bubbleText}
        </div>
      )}
    </div>
  );
}
