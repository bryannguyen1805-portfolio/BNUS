'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Moon, Sparkles, Sun, Sunset } from 'lucide-react';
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
  locale: 'vi' | 'en';
}

const STAGE_W = 800;
const STAGE_H = 450;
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
    wall: 0xfff8ec,
    wallTrim: 0xf4e3cc,
    floor: 0xeed4b4,
    floorPlank: 0xe0be96,
    sky: 0xbfe7ff,
    windowSun: 0xfff3b0,
    ambientTint: 0xffffff,
    ambientAlpha: 0,
    lampOn: false,
  },
  sunset: {
    wall: 0xffe8d6,
    wallTrim: 0xf5cbb2,
    floor: 0xe2be9c,
    floorPlank: 0xd2a880,
    sky: 0xffa69e,
    windowSun: 0xffd166,
    ambientTint: 0xff9e7d,
    ambientAlpha: 0.12,
    lampOn: true,
  },
  night: {
    wall: 0xd9d7e8,
    wallTrim: 0xc2bfd8,
    floor: 0xbda795,
    floorPlank: 0xa9907c,
    sky: 0x1e2b4d,
    windowSun: 0xfef08a,
    ambientTint: 0x141d38,
    ambientAlpha: 0.24,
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
  locale,
}: OurhomeLoungeCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [periodOverride, setPeriodOverride] = useState<'auto' | DayPeriod>('auto');
  const [bubbleText, setBubbleText] = useState<string | null>(null);
  const bubbleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activePeriod = useMemo<DayPeriod>(
    () => (periodOverride === 'auto' ? detectVietnamPeriod() : periodOverride),
    [periodOverride]
  );

  const showBubble = (msg: string) => {
    setBubbleText(msg);
    if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current);
    bubbleTimerRef.current = setTimeout(() => setBubbleText(null), 2800);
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
        width: STAGE_W,
        height: STAGE_H,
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
      container.innerHTML = '';
      container.appendChild(canvas);

      const pal = PERIOD_PALETTES[activePeriod];
      const root = new PIXI.Container();
      app.stage.addChild(root);

      // 1. Wall & Floor
      const roomBg = new PIXI.Graphics();
      roomBg.rect(0, 0, STAGE_W, 290).fill(pal.wall);
      roomBg.rect(0, 276, STAGE_W, 14).fill(pal.wallTrim);
      roomBg.rect(0, 290, STAGE_W, 160).fill(pal.floor);
      for (let y = 315; y < STAGE_H; y += 28) {
        roomBg.moveTo(0, y).lineTo(STAGE_W, y).stroke({ width: 1.5, color: pal.floorPlank, alpha: 0.75 });
      }
      root.addChild(roomBg);

      // 2. Window with Animated Clouds / Moon & Stars
      const windowX = 82;
      const windowY = 58;
      const windowW = 166;
      const windowH = 148;

      const skyGfx = new PIXI.Graphics();
      skyGfx.roundRect(windowX, windowY, windowW, windowH, 14).fill(pal.sky);
      if (activePeriod === 'night') {
        skyGfx.circle(windowX + 125, windowY + 38, 16).fill(pal.windowSun);
        skyGfx.circle(windowX + 132, windowY + 34, 14).fill(pal.sky);
        [
          [windowX + 35, windowY + 32],
          [windowX + 75, windowY + 24],
          [windowX + 55, windowY + 62],
          [windowX + 115, windowY + 86],
        ].forEach(([sx, sy]) => {
          skyGfx.circle(sx, sy, 2).fill(0xffffff);
        });
      } else {
        skyGfx.circle(windowX + 130, windowY + 42, 18).fill(pal.windowSun);
      }
      root.addChild(skyGfx);

      // Drifting clouds (day / sunset)
      const cloudContainer = new PIXI.Container();
      if (activePeriod !== 'night') {
        const cloud1 = new PIXI.Graphics();
        cloud1.circle(0, 0, 12).circle(12, -4, 14).circle(26, 0, 11).fill({ color: 0xffffff, alpha: 0.85 });
        cloud1.position.set(windowX + 32, windowY + 44);
        cloudContainer.addChild(cloud1);

        const cloud2 = new PIXI.Graphics();
        cloud2.circle(0, 0, 9).circle(10, -3, 11).circle(21, 0, 9).fill({ color: 0xffffff, alpha: 0.75 });
        cloud2.position.set(windowX + 95, windowY + 80);
        cloudContainer.addChild(cloud2);
      }
      const windowMask = new PIXI.Graphics().roundRect(windowX, windowY, windowW, windowH, 14).fill(0xffffff);
      cloudContainer.mask = windowMask;
      root.addChild(windowMask);
      root.addChild(cloudContainer);

      // Window frame & pastel curtains
      const windowFrame = new PIXI.Graphics();
      windowFrame
        .roundRect(windowX, windowY, windowW, windowH, 14)
        .stroke({ width: 5, color: 0xfffdf8 });
      windowFrame
        .roundRect(windowX, windowY, windowW, windowH, 14)
        .stroke({ width: 2.2, color: OUTLINE });
      windowFrame
        .moveTo(windowX + windowW / 2, windowY)
        .lineTo(windowX + windowW / 2, windowY + windowH)
        .moveTo(windowX, windowY + windowH / 2)
        .lineTo(windowX + windowW, windowY + windowH / 2)
        .stroke({ width: 3, color: 0xfffdf8 });
      // Curtains
      windowFrame
        .roundRect(windowX - 14, windowY - 6, 30, windowH + 18, 10)
        .fill(0xffd1dc)
        .stroke({ width: 2.2, color: OUTLINE });
      windowFrame
        .roundRect(windowX + windowW - 16, windowY - 6, 30, windowH + 18, 10)
        .fill(0xffd1dc)
        .stroke({ width: 2.2, color: OUTLINE });
      root.addChild(windowFrame);

      // 3. Today's Frame Wall Photo (Interactive!)
      const frameX = 485;
      const frameY = 66;
      const frameW = 114;
      const frameH = 128;

      const wallFrameGroup = new PIXI.Container();
      wallFrameGroup.eventMode = 'static';
      wallFrameGroup.cursor = 'pointer';

      const frameOuter = new PIXI.Graphics();
      frameOuter
        .roundRect(frameX - 8, frameY - 8, frameW + 16, frameH + 24, 12)
        .fill(0xfffdf9)
        .stroke({ width: 2.4, color: OUTLINE });
      frameOuter
        .roundRect(frameX, frameY, frameW, frameH, 8)
        .fill(0xf3e8ee)
        .stroke({ width: 1.5, color: 0xd6c7cf });
      wallFrameGroup.addChild(frameOuter);

      const frameLabel = new PIXI.Text({
        text: "Today's Frame",
        style: {
          fontFamily: 'Plus Jakarta Sans, sans-serif',
          fontSize: 10,
          fontWeight: '700',
          fill: 0x4a3631,
        },
      });
      frameLabel.anchor.set(0.5, 0);
      frameLabel.position.set(frameX + frameW / 2, frameY + frameH + 3);
      wallFrameGroup.addChild(frameLabel);

      wallFrameGroup.on('pointertap', () => {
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
      root.addChild(wallFrameGroup);

      if (todayFrameUrl) {
        void loadHtmlImage(todayFrameUrl).then((img) => {
          if (!img || cancelled) return;
          const tex = PIXI.Texture.from(img);
          const photo = new PIXI.Sprite(tex);
          const scale = Math.max(frameW / img.width, frameH / img.height);
          photo.scale.set(scale);
          photo.anchor.set(0.5);
          photo.position.set(frameX + frameW / 2, frameY + frameH / 2);

          const photoMask = new PIXI.Graphics()
            .roundRect(frameX, frameY, frameW, frameH, 8)
            .fill(0xffffff);
          photo.mask = photoMask;
          wallFrameGroup.addChild(photoMask);
          wallFrameGroup.addChild(photo);
        });
      }

      // 4. Pastel Rug, Cozy Sofa, Coffee Table, Monstera & Floor Lamp
      const furniture = new PIXI.Graphics();
      // Woven oval rug
      furniture
        .ellipse(415, 368, 195, 52)
        .fill(0xfde2e4)
        .stroke({ width: 2.2, color: OUTLINE });
      furniture
        .ellipse(415, 368, 165, 38)
        .stroke({ width: 1.5, color: 0xf4a2b8, alpha: 0.7 });

      // Cozy Sofa
      furniture
        .roundRect(265, 224, 240, 82, 22)
        .fill(0x9be2f2)
        .stroke({ width: 2.5, color: OUTLINE });
      furniture
        .roundRect(252, 250, 28, 62, 12)
        .fill(0x7fd2e6)
        .stroke({ width: 2.5, color: OUTLINE });
      furniture
        .roundRect(490, 250, 28, 62, 12)
        .fill(0x7fd2e6)
        .stroke({ width: 2.5, color: OUTLINE });
      furniture
        .roundRect(278, 272, 214, 34, 12)
        .fill(0xb8ecf7)
        .stroke({ width: 2.2, color: OUTLINE });
      // Pink throw pillow
      furniture
        .roundRect(294, 244, 38, 32, 10)
        .fill(0xff9ebb)
        .stroke({ width: 2.2, color: OUTLINE });

      // Coffee table
      furniture
        .roundRect(352, 340, 126, 20, 9)
        .fill(0xd9a773)
        .stroke({ width: 2.2, color: OUTLINE });
      furniture
        .roundRect(368, 358, 10, 22, 4)
        .fill(0xb98552)
        .stroke({ width: 2, color: OUTLINE });
      furniture
        .roundRect(452, 358, 10, 22, 4)
        .fill(0xb98552)
        .stroke({ width: 2, color: OUTLINE });

      // Monstera plant on right
      furniture
        .roundRect(652, 266, 46, 44, 10)
        .fill(0xf4a261)
        .stroke({ width: 2.2, color: OUTLINE });
      furniture
        .ellipse(660, 246, 20, 14)
        .fill(0x52b788)
        .stroke({ width: 2.2, color: OUTLINE });
      furniture
        .ellipse(688, 242, 22, 15)
        .fill(0x40916c)
        .stroke({ width: 2.2, color: OUTLINE });
      furniture
        .ellipse(675, 224, 18, 16)
        .fill(0x74c69d)
        .stroke({ width: 2.2, color: OUTLINE });

      // Floor lamp (near right of sofa)
      furniture
        .roundRect(558, 296, 36, 10, 5)
        .fill(0x8d6e63)
        .stroke({ width: 2, color: OUTLINE });
      furniture
        .moveTo(576, 296)
        .lineTo(576, 165)
        .stroke({ width: 4, color: OUTLINE });
      furniture
        .poly([552, 170, 600, 170, 590, 134, 562, 134])
        .fill(pal.lampOn ? 0xfef08a : 0xfff8e7)
        .stroke({ width: 2.2, color: OUTLINE });
      root.addChild(furniture);

      // Warm lamp glow at sunset / night
      if (pal.lampOn) {
        const lampGlow = new PIXI.Graphics();
        lampGlow.circle(576, 175, 95).fill({ color: 0xfde047, alpha: 0.16 });
        root.addChild(lampGlow);
      }

      // 5. Dynamic Chibi Sprites (Me & Partner)
      const actorsLayer = new PIXI.Container();
      root.addChild(actorsLayer);

      const myUri = buildChibiDataUri(myChibi, myMood);
      const partnerUri = buildChibiDataUri(partnerChibi, partnerMood);

      let mySprite: import('pixi.js').Sprite | null = null;
      let partnerSprite: import('pixi.js').Sprite | null = null;
      let myHop = 0;
      let partnerHop = 0;

      void Promise.all([loadHtmlImage(myUri), loadHtmlImage(partnerUri)]).then(([myImg, pImg]) => {
        if (cancelled) return;
        if (myImg) {
          const sp = new PIXI.Sprite(PIXI.Texture.from(myImg));
          sp.anchor.set(0.5, 1);
          sp.scale.set(0.46);
          sp.position.set(220, 344);
          sp.eventMode = 'static';
          sp.cursor = 'pointer';
          sp.on('pointertap', () => {
            myHop = 1;
            spawnHearts(220, 240, 4);
            showBubble(`${myName}: ${myMood === 'missing_you' ? 'Đang nhớ bạn lắm đó 💗' : myMood === 'need_hug' ? 'Cho ôm một cái đi 🫂' : 'Ở nhà cùng bạn vui ghê ✨'}`);
          });
          actorsLayer.addChild(sp);
          mySprite = sp;
        }
        if (pImg) {
          const sp = new PIXI.Sprite(PIXI.Texture.from(pImg));
          sp.anchor.set(0.5, 1);
          sp.scale.set(-0.46, 0.46);
          sp.position.set(596, 344);
          sp.eventMode = 'static';
          sp.cursor = 'pointer';
          sp.on('pointertap', () => {
            partnerHop = 1;
            spawnHearts(596, 240, 4);
            showBubble(`${partnerName}: ${partnerMood === 'missing_you' ? 'Nhớ bạn quá chừng 💗' : partnerMood === 'need_hug' ? 'Đang chờ bạn ôm nè 🫂' : 'Mình đang ở Ourhome đợi bạn! 😊'}`);
          });
          actorsLayer.addChild(sp);
          partnerSprite = sp;
        }
      });

      // 6. Living Mochi Cat (Wandering + Tail Wag + Tap Hearts!)
      const mochiGroup = new PIXI.Container();
      mochiGroup.position.set(415, 386);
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
      // Shadow
      mochiBody.ellipse(0, 4, 24, 6).fill({ color: OUTLINE, alpha: 0.12 });
      // Body & head
      mochiBody
        .ellipse(0, -14, 24, 18)
        .fill(0xffffff)
        .stroke({ width: 2.3, color: OUTLINE });
      // Ears
      mochiBody
        .poly([-18, -24, -13, -38, -4, -28])
        .fill(0xffffff)
        .stroke({ width: 2.2, color: OUTLINE });
      mochiBody
        .poly([18, -24, 13, -38, 4, -28])
        .fill(0xffffff)
        .stroke({ width: 2.2, color: OUTLINE });
      mochiBody.poly([-15, -26, -12, -34, -7, -28]).fill(0xffb3c6);
      mochiBody.poly([15, -26, 12, -34, 7, -28]).fill(0xffb3c6);
      // Eyes, blush & nose
      mochiBody.circle(-8, -16, 2.3).fill(OUTLINE);
      mochiBody.circle(8, -16, 2.3).fill(OUTLINE);
      mochiBody.ellipse(-13, -11, 3.8, 2.1).fill({ color: 0xff8fa3, alpha: 0.65 });
      mochiBody.ellipse(13, -11, 3.8, 2.1).fill({ color: 0xff8fa3, alpha: 0.65 });
      mochiBody.poly([-2, -13, 2, -13, 0, -10]).fill(0xff7fa3);
      mochiGroup.addChild(mochiBody);

      let mochiHop = 0;
      let mochiTargetX = 415;
      let mochiPauseTimer = 2.0;

      // Floating Heart Particle System
      const fxLayer = new PIXI.Container();
      root.addChild(actorsLayer);
      actorsLayer.addChild(mochiGroup);
      root.addChild(fxLayer);

      const particles: { node: import('pixi.js').Text; vy: number; vx: number; life: number }[] = [];
      function spawnHearts(x: number, y: number, count: number) {
        for (let i = 0; i < count; i++) {
          const heart = new PIXI.Text({
            text: i % 2 === 0 ? '💗' : '✨',
            style: { fontSize: 16 + Math.random() * 6 },
          });
          heart.anchor.set(0.5);
          heart.position.set(x + (Math.random() - 0.5) * 32, y + (Math.random() - 0.5) * 14);
          fxLayer.addChild(heart);
          particles.push({
            node: heart,
            vy: -0.9 - Math.random() * 0.8,
            vx: (Math.random() - 0.5) * 0.6,
            life: 1,
          });
        }
      }

      mochiGroup.on('pointertap', () => {
        mochiHop = 1;
        spawnHearts(mochiGroup.x, mochiGroup.y - 34, 6);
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

      // Ambient tint overlay for sunset/night
      if (pal.ambientAlpha > 0) {
        const overlay = new PIXI.Graphics();
        overlay.rect(0, 0, STAGE_W, STAGE_H).fill({ color: pal.ambientTint, alpha: pal.ambientAlpha });
        overlay.eventMode = 'none';
        root.addChild(overlay);
      }

      // 60fps Game Loop
      let elapsed = 0;
      app.ticker.add((ticker) => {
        const dt = Math.min(ticker.deltaMS / 1000, 0.05);
        elapsed += dt;

        // Clouds drift
        cloudContainer.children.forEach((c, idx) => {
          c.x += (idx === 0 ? 6 : 4) * dt;
          if (c.x > windowX + windowW + 20) c.x = windowX - 35;
        });

        // Chibis gentle breathing & tap hop
        if (mySprite) {
          const hopOffset = myHop > 0 ? Math.sin(myHop * Math.PI) * 18 : 0;
          if (myHop > 0) myHop = Math.max(0, myHop - dt * 2.4);
          mySprite.y = 344 - hopOffset;
          mySprite.scale.y = 0.46 + Math.sin(elapsed * 2.4) * 0.008;
        }
        if (partnerSprite) {
          const hopOffset = partnerHop > 0 ? Math.sin(partnerHop * Math.PI) * 18 : 0;
          if (partnerHop > 0) partnerHop = Math.max(0, partnerHop - dt * 2.4);
          partnerSprite.y = 344 - hopOffset;
          partnerSprite.scale.y = 0.46 + Math.sin(elapsed * 2.4 + 1.4) * 0.008;
        }

        // Mochi tail wag + cozy wandering
        mochiTail.rotation = Math.sin(elapsed * 4.5) * 0.24;
        const mHop = mochiHop > 0 ? Math.sin(mochiHop * Math.PI) * 20 : 0;
        if (mochiHop > 0) mochiHop = Math.max(0, mochiHop - dt * 2.6);

        const dx = mochiTargetX - mochiGroup.x;
        if (Math.abs(dx) > 2) {
          const dir = Math.sign(dx);
          mochiGroup.x += dir * 34 * dt;
          mochiGroup.scale.x = dir >= 0 ? 1 : -1;
          mochiGroup.y = 386 - mHop - Math.abs(Math.sin(elapsed * 8)) * 3;
        } else {
          mochiGroup.y = 386 - mHop;
          mochiPauseTimer -= dt;
          if (mochiPauseTimer <= 0) {
            const spots = [295, 360, 415, 495, 535];
            mochiTargetX = spots[Math.floor(Math.random() * spots.length)];
            mochiPauseTimer = 2.5 + Math.random() * 3.5;
          }
        }

        // Particles update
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
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[var(--text-primary)]">
          <Sparkles className="h-3.5 w-3.5 text-[#FF7FA3]" />
          {locale === 'vi'
            ? 'Phòng Khách 2D · Chạm vào Mochi, Chibi hoặc Khung ảnh!'
            : '2D Living Lounge · Tap Mochi, Chibis or Wall Frame!'}
        </span>

        {/* Day/Sunset/Night preview switcher */}
        <div className="flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-0.5 text-[11px] font-bold">
          {(
            [
              { id: 'auto', vi: 'Tự động', en: 'Auto', icon: null },
              { id: 'day', vi: 'Sáng', en: 'Day', icon: Sun },
              { id: 'sunset', vi: 'Chiều', en: 'Sunset', icon: Sunset },
              { id: 'night', vi: 'Đêm', en: 'Night', icon: Moon },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setPeriodOverride(item.id)}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2 py-0.5 transition-colors ${
                  periodOverride === item.id
                    ? 'bg-[var(--bg-surface)] text-[#075BEE] shadow-xs dark:text-[#08C9E8]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {Icon && <Icon className="h-3 w-3" />}
                <span>{locale === 'vi' ? item.vi : item.en}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Responsive 16:9 PixiJS Stage Container */}
      <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-[#4A3631]/15 bg-[#FFF8EC] shadow-inner dark:border-[var(--border-subtle)]">
        <div ref={hostRef} className="h-full w-full" />

        {bubbleText && (
          <div className="pointer-events-none absolute bottom-3 left-1/2 z-20 w-max max-w-[90%] -translate-x-1/2 rounded-full border border-[#4A3631]/15 bg-white/95 px-3.5 py-1.5 text-center text-xs font-bold text-[#4A3631] shadow-md backdrop-blur-sm">
            {bubbleText}
          </div>
        )}
      </div>
    </div>
  );
}
