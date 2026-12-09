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
    wall: 0xf6f3e4,
    floor: 0xd7b994,
    floorLine: 0xba9a74,
    gardenGrass: 0xa6cf7e,
    gardenBush: 0x5b925e,
    skyTint: 0xdcf2ff,
    ambientTint: 0xffffff,
    ambientAlpha: 0,
  },
  sunset: {
    wall: 0xf5e2cd,
    floor: 0xcea982,
    floorLine: 0xb18b64,
    gardenGrass: 0x98b468,
    gardenBush: 0x4d7b51,
    skyTint: 0xffc6a5,
    ambientTint: 0xff9d6e,
    ambientAlpha: 0.1,
  },
  night: {
    wall: 0xdfdbe6,
    floor: 0xbca792,
    floorLine: 0x9c8671,
    gardenGrass: 0x5c8062,
    gardenBush: 0x395944,
    skyTint: 0x263459,
    ambientTint: 0x1b2547,
    ambientAlpha: 0.14,
  },
};

function buildAdorableCatDataUri(): string {
  const ink = '#2A2321';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 80" width="220" height="160" fill="none">
    <ellipse cx="56" cy="68" rx="28" ry="5" fill="${ink}" opacity="0.1"/>
    <path d="M77 45 C90 42 93 52 86 58" stroke="#FFFFFF" stroke-width="6.5" stroke-linecap="round"/>
    <path d="M77 45 C90 42 93 52 86 58" stroke="${ink}" stroke-width="2" stroke-linecap="round"/>
    <path d="M68 50 L72 64 C73 67 67 67 66 64 L62 52" fill="#FFFFFF" stroke="${ink}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M76 47 L81 61 C82 64 76 64 75 61 L71 50" fill="#FFFFFF" stroke="${ink}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M35 44 C42 35 66 34 78 44 C82 48 81 56 72 57 L42 57 C34 57 32 49 35 44 Z" fill="#FFFFFF" stroke="${ink}" stroke-width="1.9" stroke-linejoin="round"/>
    <path d="M38 52 L35 65 C34 68 40 68 41 65 L44 54" fill="#FFFFFF" stroke="${ink}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M46 53 L47 66 C47 69 53 69 53 66 L52 54" fill="#FFFFFF" stroke="${ink}" stroke-width="1.8" stroke-linejoin="round"/>
    <ellipse cx="34" cy="34" rx="14.5" ry="12.5" fill="#FFFFFF" stroke="${ink}" stroke-width="1.9"/>
    <path d="M23 26 L21 15 L31 22 Z" fill="#FFFFFF" stroke="${ink}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M44 25 L47 15 L37 22 Z" fill="#FFFFFF" stroke="${ink}" stroke-width="1.8" stroke-linejoin="round"/>
    <circle cx="28" cy="33" r="1.7" fill="${ink}"/>
    <circle cx="38" cy="33" r="1.7" fill="${ink}"/>
    <path d="M30 37.5 Q32 39.5 33.5 37.5 Q35 39.5 37 37.5" stroke="${ink}" stroke-width="1.4" stroke-linecap="round" fill="none"/>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

interface OurhomeAssetManifest {
  loungeBg?: string | null;
  sofa?: string | null;
  cabinet?: string | null;
  mochi?: string | null;
  charMe?: string | null;
  charPartner?: string | null;
}

async function loadAssetManifest(): Promise<OurhomeAssetManifest> {
  try {
    const res = await fetch('/ourhome/assets/manifest.json', { cache: 'no-store' });
    if (!res.ok) return {};
    return (await res.json()) as OurhomeAssetManifest;
  } catch {
    return {};
  }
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

type ActorActivity = 'walk' | 'stand' | 'sit';

interface ActorState {
  sprite: import('pixi.js').Sprite;
  activity: ActorActivity;
  targetX: number;
  targetY: number;
  timer: number;
  hop: number;
  sitSeatX: number;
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
  const [canPan, setCanPan] = useState(false);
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
      const manifest = await loadAssetManifest();
      if (cancelled) {
        app.destroy(true, { children: true, texture: true });
        return;
      }

      const [customBgImg, customSofaImg] = await Promise.all([
        manifest.loungeBg ? loadHtmlImage(manifest.loungeBg) : Promise.resolve(null),
        manifest.sofa ? loadHtmlImage(manifest.sofa) : Promise.resolve(null),
      ]);
      if (cancelled) {
        app.destroy(true, { children: true, texture: true });
        return;
      }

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
        const isPortrait = vw < vh;
        // Portrait mobile: zoom out slightly (~0.70) so sofa, frame, both characters & cat fit comfortably
        scale = isPortrait ? Math.max(vw / 620, vh / (WORLD_H * 1.34)) : vh / WORLD_H;
        world.scale.set(scale);
        const renderedW = WORLD_W * scale;
        const renderedH = WORLD_H * scale;
        world.y = isPortrait ? Math.round((vh - renderedH) * 0.46) : 0;
        if (renderedW >= vw) {
          minCamX = vw - renderedW;
          setCanPan(minCamX < -12);
          if (camX === 0) {
            camX = isPortrait ? minCamX * 0.44 : minCamX * 0.45;
          }
          camX = Math.max(minCamX, Math.min(0, camX));
          world.x = camX;
        } else {
          minCamX = 0;
          setCanPan(false);
          world.x = (vw - renderedW) / 2;
        }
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

      // ==================== 1..4. ROOM SHELL (Custom Illustrated PNG or Fallback) ====================
      if (customBgImg) {
        const bgSprite = new PIXI.Sprite(PIXI.Texture.from(customBgImg));
        const bgScale = Math.max(WORLD_W / customBgImg.width, WORLD_H / customBgImg.height);
        bgSprite.scale.set(bgScale);
        bgSprite.anchor.set(0.5);
        bgSprite.position.set(WORLD_W / 2, WORLD_H / 2);
        world.addChild(bgSprite);
      } else {
        const room = new PIXI.Graphics();
        room.rect(0, 0, WORLD_W, 330).fill(pal.wall);
        room.rect(0, 330, WORLD_W, WORLD_H - 330).fill(pal.floor);
        room.moveTo(310, 330).lineTo(WORLD_W, 330).stroke({ width: 2.2, color: OUTLINE });

        for (let py = 368; py < WORLD_H; py += 38) {
          room.moveTo(0, py).lineTo(WORLD_W, py).stroke({ width: 1.3, color: pal.floorLine, alpha: 0.75 });
        }
        for (let px = 60; px < WORLD_W + 400; px += 155) {
          room.moveTo(px, 330).lineTo(px - 310, WORLD_H).stroke({ width: 1.2, color: pal.floorLine, alpha: 0.5 });
        }
        world.addChild(room);

        // LEFT: ANGLED SLIDING GLASS GARDEN DOOR
        const door = new PIXI.Graphics();
        door.poly([0, 0, 310, 0, 310, 330, 0, 690]).fill(pal.skyTint);
        door.poly([0, 210, 310, 120, 310, 330, 0, 690]).fill(pal.gardenGrass);
        [35, 115, 195, 265].forEach((fx) => {
          const fy = 120 - fx * 0.16;
          door.roundRect(fx, fy - 42, 24, 58, 4).fill(0xf4efe6).stroke({ width: 1.8, color: OUTLINE });
        });
        door.circle(55, 175, 36).circle(120, 155, 40).circle(205, 130, 38).circle(270, 115, 30).fill(pal.gardenBush);
        door.poly([0, 560, 270, 285, 310, 330, 0, 690]).fill(0xe4d5bd).stroke({ width: 1.8, color: OUTLINE });
        door.poly([0, 0, 310, 0, 310, 330, 0, 690]).stroke({ width: 8, color: 0xffffff });
        door.poly([0, 0, 310, 0, 310, 330, 0, 690]).stroke({ width: 2.2, color: OUTLINE });
        door.moveTo(155, 0).lineTo(155, 510).stroke({ width: 6, color: 0xffffff });
        door.moveTo(152, 0).lineTo(152, 514).stroke({ width: 2, color: OUTLINE });
        door.moveTo(158, 0).lineTo(158, 506).stroke({ width: 2, color: OUTLINE });
        door.poly([185, 500, 250, 500, 335, 395, 270, 395]).fill(0xf7f3e8).stroke({ width: 1.8, color: OUTLINE });
        door.moveTo(197, 486).lineTo(259, 486).stroke({ width: 2, color: 0xe79e85 });
        world.addChild(door);

        // CENTER BACK WALL: CABINET
        const cabinet = new PIXI.Graphics();
        cabinet.roundRect(525, 264, 270, 74, 4).fill(0xd4b475).stroke({ width: 2.2, color: OUTLINE });
        cabinet.rect(535, 274, 80, 52).stroke({ width: 1.6, color: OUTLINE });
        cabinet.rect(620, 274, 80, 52).stroke({ width: 1.6, color: OUTLINE });
        cabinet.rect(705, 274, 80, 52).stroke({ width: 1.6, color: OUTLINE });
        cabinet.circle(575, 300, 3.5).fill(0x9e7652).stroke({ width: 1.5, color: OUTLINE });
        cabinet.circle(660, 300, 3.5).fill(0x9e7652).stroke({ width: 1.5, color: OUTLINE });
        cabinet.circle(745, 300, 3.5).fill(0x9e7652).stroke({ width: 1.5, color: OUTLINE });
        cabinet.rect(538, 338, 10, 14).fill(0x9e7652).stroke({ width: 1.8, color: OUTLINE });
        cabinet.rect(772, 338, 10, 14).fill(0x9e7652).stroke({ width: 1.8, color: OUTLINE });
        world.addChild(cabinet);

        // RIGHT: DIAGONAL WOODEN STAIRCASE
        const stairs = new PIXI.Graphics();
        for (let i = 0; i < 7; i++) {
          const sx = 1085 + i * 38;
          const sy = 40 + i * 44;
          stairs.rect(sx, sy, 145, 28).fill(0x9e7652).stroke({ width: 2, color: OUTLINE });
        }
        stairs.poly([1045, 0, 1080, 0, 1345, 340, 1310, 340]).fill(0x8a6443).stroke({ width: 2.2, color: OUTLINE });
        [0, 1, 2, 3, 4].forEach((p) => {
          const px = 1095 + p * 52;
          const py = 25 + p * 62;
          stairs.rect(px, py - 90, 14, 92).fill(0x9e7652).stroke({ width: 1.8, color: OUTLINE });
        });
        stairs.poly([1045, -75, 1075, -75, 1355, 255, 1325, 255]).fill(0x9e7652).stroke({ width: 2.2, color: OUTLINE });
        world.addChild(stairs);
      }

      // TODAY'S FRAME WALL PHOTO (Always live on wall!)
      const frameX = customBgImg ? 758 : 598;
      const frameY = customBgImg ? 172 : 74;
      const frameW = customBgImg ? 96 : 124;
      const frameH = customBgImg ? 108 : 142;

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

      // ==================== 5. FOREGROUND: SOFA + COFFEE TABLE (Custom PNG or Fallback) ====================
      const sofaBack = new PIXI.Graphics();
      if (!customBgImg && !customSofaImg) {
        sofaBack.roundRect(415, 458, 390, 94, 20).fill(0x868f96).stroke({ width: 2.2, color: OUTLINE });
        sofaBack.roundRect(435, 488, 52, 46, 10).fill(0xffb3c6).stroke({ width: 1.8, color: OUTLINE });
        sofaBack.roundRect(732, 488, 52, 46, 10).fill(0xfef08a).stroke({ width: 1.8, color: OUTLINE });
      }
      world.addChild(sofaBack);

      // Layer for Characters + Mochi (with automatic 2.5D Y-depth sorting)
      const actorsLayer = new PIXI.Container();
      actorsLayer.sortableChildren = true;
      world.addChild(actorsLayer);

      if (customSofaImg) {
        const sofaSprite = new PIXI.Sprite(PIXI.Texture.from(customSofaImg));
        sofaSprite.anchor.set(0.5, 1);
        sofaSprite.scale.set(Math.min(440 / customSofaImg.width, 220 / customSofaImg.height));
        sofaSprite.position.set(610, 680);
        world.addChild(sofaSprite);
      } else if (!customBgImg) {
        const sofaSeatAndTable = new PIXI.Graphics();
        sofaSeatAndTable.roundRect(398, 502, 36, 86, 12).fill(0x747d84).stroke({ width: 2.2, color: OUTLINE });
        sofaSeatAndTable.roundRect(786, 502, 36, 86, 12).fill(0x747d84).stroke({ width: 2.2, color: OUTLINE });
        sofaSeatAndTable.roundRect(430, 540, 360, 44, 10).fill(0x98a1a8).stroke({ width: 2.2, color: OUTLINE });
        sofaSeatAndTable.roundRect(475, 608, 270, 44, 6).fill(0xf3efe6).stroke({ width: 2.1, color: OUTLINE });
        sofaSeatAndTable.roundRect(475, 598, 270, 28, 6).fill(0xfaf8f2).stroke({ width: 2.1, color: OUTLINE });
        sofaSeatAndTable.rect(492, 652, 16, 20).fill(0xe4dfd3).stroke({ width: 1.8, color: OUTLINE });
        sofaSeatAndTable.rect(712, 652, 16, 20).fill(0xe4dfd3).stroke({ width: 1.8, color: OUTLINE });
        world.addChild(sofaSeatAndTable);
      }

      // ==================== 6. LIVING CHARACTERS (Custom PNG Sprites or Fallback SVG) ====================
      const myUri = manifest.charMe || buildChibiDataUri(myChibi, myMood);
      const partnerUri = manifest.charPartner || buildChibiDataUri(partnerChibi, partnerMood);
      const catUri = manifest.mochi || buildAdorableCatDataUri();

      let myActor: ActorState | null = null;
      let partnerActor: ActorState | null = null;
      let catSprite: import('pixi.js').Sprite | null = null;
      let catHop = 0;
      const customCatPath: [number, number][] = [
        [755, 670],
        [875, 655],
        [955, 630],
        [835, 690],
        [580, 725],
        [275, 665],
      ];
      let catPathIdx = 0;
      let catPathDir = 1;
      let catTargetX = customBgImg ? customCatPath[0][0] : 760;
      let catTargetY = customBgImg ? customCatPath[0][1] : 435;
      let catTimer = 3.0;

      const CHAR_SCALE = manifest.charMe ? 0.54 : 0.84;
      const CAT_SCALE = manifest.mochi ? 0.4 : 0.54;

      const myZones: [number, number][] = customBgImg
        ? [
            [975, 575],
            [1045, 595],
            [945, 645],
          ]
        : [
            [350, 490],
            [445, 475],
            [610, 460],
          ];
      const partnerZones: [number, number][] = customBgImg
        ? [
            [835, 585],
            [885, 635],
            [820, 665],
          ]
        : [
            [675, 578],
            [855, 475],
            [995, 505],
          ];

      void Promise.all([
        loadHtmlImage(myUri),
        loadHtmlImage(partnerUri),
        loadHtmlImage(catUri),
      ]).then(([myImg, pImg, cImg]) => {
        if (cancelled) return;

        if (myImg) {
          const sp = new PIXI.Sprite(PIXI.Texture.from(myImg));
          sp.anchor.set(0.5, 1);
          sp.scale.set(CHAR_SCALE);
          const initX = myZones[0][0];
          const initY = myZones[0][1];
          sp.position.set(initX, initY);
          sp.zIndex = Math.round(initY);
          sp.eventMode = 'static';
          sp.cursor = 'pointer';
          myActor = {
            sprite: sp,
            activity: 'stand',
            targetX: initX,
            targetY: initY,
            timer: 4.5,
            hop: 0,
            sitSeatX: 545,
          };
          sp.on('pointertap', () => {
            if (dragDistance > 10 || !myActor) return;
            myActor.hop = 1;
            spawnHearts(sp.x, sp.y - 140, 5);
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
        }

        if (pImg) {
          const sp = new PIXI.Sprite(PIXI.Texture.from(pImg));
          sp.anchor.set(0.5, 1);
          sp.scale.set(-CHAR_SCALE, CHAR_SCALE);
          const pInitX = partnerZones[0][0];
          const pInitY = partnerZones[0][1];
          sp.position.set(pInitX, pInitY);
          sp.zIndex = Math.round(pInitY);
          sp.eventMode = 'static';
          sp.cursor = 'pointer';
          partnerActor = {
            sprite: sp,
            activity: customBgImg ? 'stand' : 'sit',
            targetX: pInitX,
            targetY: pInitY,
            timer: 6.0,
            hop: 0,
            sitSeatX: 675,
          };
          sp.on('pointertap', () => {
            if (dragDistance > 10 || !partnerActor) return;
            partnerActor.hop = 1;
            spawnHearts(sp.x, sp.y - 140, 5);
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
        }

        if (cImg) {
          const sp = new PIXI.Sprite(PIXI.Texture.from(cImg));
          sp.anchor.set(0.5, 1);
          sp.scale.set(CAT_SCALE);
          sp.position.set(catTargetX, catTargetY);
          sp.eventMode = 'static';
          sp.cursor = 'pointer';
          sp.on('pointertap', () => {
            if (dragDistance > 10) return;
            catHop = 1;
            spawnHearts(sp.x, sp.y - 55, 6);
            showBubble(
              locale === 'vi'
                ? 'Meo~ Mochi đang chạy lon ton trong phòng khách nè 💗'
                : 'Meow~ Mochi is strolling across the wooden floor 💗'
            );
          });
          actorsLayer.addChild(sp);
          catSprite = sp;
        }
      });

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

      const updateActor = (
        actor: ActorState | null,
        zones: [number, number][],
        dt: number,
        elapsed: number,
        phaseOffset: number
      ) => {
        if (!actor) return;
        const { sprite } = actor;
        const hop = actor.hop > 0 ? Math.sin(actor.hop * Math.PI) * 18 : 0;
        if (actor.hop > 0) actor.hop = Math.max(0, actor.hop - dt * 2.5);

        if (actor.activity === 'walk') {
          const dx = actor.targetX - sprite.x;
          const dy = actor.targetY - sprite.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 4) {
            sprite.x += (dx / dist) * 34 * dt;
            sprite.y += (dy / dist) * 22 * dt;
            sprite.zIndex = Math.round(sprite.y);
            const facing = dx >= 0 ? 1 : -1;
            sprite.scale.x = facing * CHAR_SCALE;
            sprite.scale.y = CHAR_SCALE + Math.abs(Math.sin(elapsed * 7 + phaseOffset)) * 0.012;
          } else {
            const isSeat = !customBgImg && Math.abs(actor.targetX - actor.sitSeatX) < 6 && Math.abs(actor.targetY - 578) < 6;
            actor.activity = isSeat ? 'sit' : 'stand';
            actor.timer = isSeat ? 6 + Math.random() * 4 : 5.5 + Math.random() * 4.5;
          }
        } else {
          actor.timer -= dt;
          const baseY = actor.activity === 'sit' ? 578 : actor.targetY;
          sprite.y = baseY - hop;
          sprite.zIndex = Math.round(baseY);
          sprite.scale.y = CHAR_SCALE + Math.sin(elapsed * 2.2 + phaseOffset) * 0.007;

          if (actor.timer <= 0) {
            const goSit = !customBgImg && Math.random() < 0.35;
            if (goSit) {
              actor.targetX = actor.sitSeatX;
              actor.targetY = 578;
            } else {
              const otherSpots = zones.filter(
                (z) => Math.hypot(z[0] - sprite.x, z[1] - sprite.y) > 15
              );
              const pool = otherSpots.length > 0 ? otherSpots : zones;
              const next = pool[Math.floor(Math.random() * pool.length)];
              actor.targetX = next[0];
              actor.targetY = next[1];
            }
            actor.activity = 'walk';
          }
        }
      };

      let elapsed = 0;
      app.ticker.add((ticker) => {
        const dt = Math.min(ticker.deltaMS / 1000, 0.05);
        elapsed += dt;

        updateActor(myActor, myZones, dt, elapsed, 0);
        updateActor(partnerActor, partnerZones, dt, elapsed, 1.8);

        if (catSprite) {
          const hop = catHop > 0 ? Math.sin(catHop * Math.PI) * 18 : 0;
          if (catHop > 0) catHop = Math.max(0, catHop - dt * 2.6);
          const dx = catTargetX - catSprite.x;
          const dy = catTargetY - catSprite.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 3) {
            catSprite.x += (dx / dist) * 32 * dt;
            catSprite.y += (dy / dist) * 18 * dt - hop * 0.05;
            catSprite.zIndex = Math.round(catSprite.y);
            catSprite.scale.x = dx < 0 ? CAT_SCALE : -CAT_SCALE;
            catSprite.y -= Math.abs(Math.sin(elapsed * 7.5)) * 0.3;
          } else {
            catSprite.y = catTargetY - hop;
            catSprite.zIndex = Math.round(catTargetY);
            catTimer -= dt;
            if (catTimer <= 0) {
              if (customBgImg) {
                if (catPathIdx >= customCatPath.length - 1) catPathDir = -1;
                else if (catPathIdx <= 0) catPathDir = 1;
                catPathIdx += catPathDir;
                catTargetX = customCatPath[catPathIdx][0];
                catTargetY = customCatPath[catPathIdx][1];
              } else {
                const spots: [number, number][] = [
                  [460, 425],
                  [760, 435],
                  [920, 495],
                  [650, 415],
                  [1020, 595],
                ];
                const next = spots[Math.floor(Math.random() * spots.length)];
                catTargetX = next[0];
                catTargetY = next[1];
              }
              catTimer = 3.5 + Math.random() * 3.5;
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

      {canPan && !hasDragged && (
        <div className="pointer-events-none absolute top-14 left-1/2 z-10 -translate-x-1/2 rounded-full border border-[#2A2321]/15 bg-[#FFFDF8]/88 px-3 py-1 text-[11px] font-bold text-[#2A2321]/80 shadow-xs backdrop-blur-sm">
          {locale === 'vi' ? '← Kéo ngang để ngắm toàn bộ phòng →' : '← Drag horizontally to explore →'}
        </div>
      )}

      {bubbleText && (
        <div className="pointer-events-none absolute bottom-24 left-1/2 z-20 w-max max-w-[88%] -translate-x-1/2 rounded-full border border-[#2A2321]/25 bg-[#FFFDF8]/95 px-4 py-1.5 text-center text-xs font-extrabold text-[#2A2321] shadow-lg backdrop-blur-sm lg:bottom-20">
          {bubbleText}
        </div>
      )}
    </div>
  );
}
