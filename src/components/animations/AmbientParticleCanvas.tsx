import * as React from 'react';
import type { Season } from '../../types/travel';
import type { TimeOfDay } from '../../types/theme';

export interface AmbientParticleCanvasProps {
  season: Season;
  timeOfDay: TimeOfDay;
  reducedMotion: boolean;
}

const MOTION_QUERY = '(prefers-reduced-motion: reduce)';
const RESIZE_THRESHOLD_PX = 24;
const MAX_DEVICE_PIXEL_RATIO = 2;
const TAU = Math.PI * 2;

function readMotionPreference(): boolean {
  if (typeof window === 'undefined') return false;

  return Boolean(
    window.matchMedia?.(MOTION_QUERY)?.matches ||
      document.documentElement.dataset.reducedMotion === 'true' ||
      document.body?.dataset.reducedMotion === 'true' ||
      document.getElementById('root')?.dataset.reducedMotion === 'true',
  );
}

function subscribeMotionPreference(notify: () => void): () => void {
  const media = window.matchMedia?.(MOTION_QUERY);

  if (media?.addEventListener) {
    media.addEventListener('change', notify);
  } else {
    media?.addListener?.(notify);
  }

  const observer =
    typeof MutationObserver !== 'undefined'
      ? new MutationObserver(notify)
      : null;

  for (const node of [
    document.documentElement,
    document.body,
    document.getElementById('root'),
  ]) {
    if (node) {
      observer?.observe(node, {
        attributes: true,
        attributeFilter: ['data-reduced-motion'],
      });
    }
  }

  return () => {
    if (media?.removeEventListener) {
      media.removeEventListener('change', notify);
    } else {
      media?.removeListener?.(notify);
    }

    observer?.disconnect();
  };
}

export function useTravelReducedMotion(forced = false): boolean {
  const preference = React.useSyncExternalStore(
    subscribeMotionPreference,
    readMotionPreference,
    () => false,
  );

  return forced || preference;
}

interface Particle {
  x: number;
  y: number;
  depth: number;
  phase: number;
  frequency: number;
  radius: number;
  velocity: number;
  rotation: number;
  spin: number;
  tint: number;
}

interface Ripple {
  x: number;
  y: number;
  age: number;
  lifetime: number;
  radius: number;
}

interface Meteor {
  x: number;
  y: number;
  age: number;
  lifetime: number;
  speed: number;
}

type SpriteKind =
  | 'crystal'
  | 'snow'
  | 'gold'
  | 'jade'
  | 'star'
  | 'blue'
  | 'violet'
  | 'amber';

type SpriteCache = Partial<Record<SpriteKind, HTMLCanvasElement>>;

const SPRITE_COLORS: Record<
  Exclude<SpriteKind, 'crystal' | 'snow'>,
  string
> = {
  gold: '255,193,71',
  jade: '91,211,146',
  star: '187,219,255',
  blue: '82,160,255',
  violet: '185,130,247',
  amber: '255,177,103',
};

function effectivePixelRatio(): number {
  return Math.min(
    MAX_DEVICE_PIXEL_RATIO,
    window.devicePixelRatio || 1,
  );
}

function makeSprite(kind: SpriteKind): HTMLCanvasElement {
  const canvas = document.createElement('canvas');

  canvas.width = 96;
  canvas.height = 96;

  const context = canvas.getContext('2d');
  if (!context) return canvas;

  context.translate(48, 48);

  if (kind === 'crystal' || kind === 'snow') {
    const glow = context.createRadialGradient(0, 0, 0, 0, 0, 46);

    glow.addColorStop(0, 'rgba(255,255,255,.96)');
    glow.addColorStop(0.32, 'rgba(218,239,255,.56)');
    glow.addColorStop(1, 'rgba(151,202,245,0)');

    context.fillStyle = glow;
    context.fillRect(-48, -48, 96, 96);

    if (kind === 'crystal') {
      context.strokeStyle = 'rgba(244,252,255,.98)';
      context.lineWidth = 3;
      context.lineCap = 'round';
      context.lineJoin = 'round';

      for (let arm = 0; arm < 6; arm += 1) {
        context.beginPath();
        context.moveTo(0, -4);
        context.lineTo(0, -37);
        context.moveTo(-8, -30);
        context.lineTo(0, -22);
        context.lineTo(8, -30);
        context.moveTo(-6, -20);
        context.lineTo(0, -14);
        context.lineTo(6, -20);
        context.moveTo(0, -8);
        context.lineTo(7, -4);
        context.stroke();
        context.rotate(Math.PI / 3);
      }

      context.beginPath();
      context.arc(0, 0, 4, 0, TAU);
      context.fillStyle = '#ffffff';
      context.fill();
    }

    return canvas;
  }

  const rgb = SPRITE_COLORS[kind];
  const glow = context.createRadialGradient(0, 0, 0, 0, 0, 47);

  if (kind === 'star' || kind === 'gold' || kind === 'jade') {
    glow.addColorStop(0, 'rgba(255,255,245,1)');
    glow.addColorStop(0.12, `rgba(${rgb},.97)`);
    glow.addColorStop(0.36, `rgba(${rgb},.38)`);
    glow.addColorStop(1, `rgba(${rgb},0)`);
  } else {
    glow.addColorStop(0, `rgba(${rgb},.42)`);
    glow.addColorStop(0.64, `rgba(${rgb},.34)`);
    glow.addColorStop(0.84, `rgba(${rgb},.18)`);
    glow.addColorStop(1, `rgba(${rgb},0)`);
  }

  context.fillStyle = glow;
  context.fillRect(-48, -48, 96, 96);

  if (kind === 'star') {
    context.beginPath();
    context.moveTo(0, -40);
    context.lineTo(2.8, -3);
    context.lineTo(28, 0);
    context.lineTo(2.8, 3);
    context.lineTo(0, 40);
    context.lineTo(-2.8, 3);
    context.lineTo(-28, 0);
    context.lineTo(-2.8, -3);
    context.closePath();

    context.fillStyle = 'rgba(243,250,255,.84)';
    context.fill();
  }

  return canvas;
}

export function AmbientParticleCanvas({
  season,
  timeOfDay,
  reducedMotion,
}: AmbientParticleCanvasProps) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const spriteCacheRef = React.useRef<SpriteCache>({});
  const still = useTravelReducedMotion(reducedMotion);

  React.useEffect(() => {
    const rawCanvas = canvasRef.current;
    if (!rawCanvas) return;

    const canvas: HTMLCanvasElement = rawCanvas;
    const rawContext = canvas.getContext('2d', { alpha: true });
    if (!rawContext) return;

    const context: CanvasRenderingContext2D = rawContext;

    if (still) {
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    const night = timeOfDay === 'night';
    const winter = season === 'winter';
    const sprites = spriteCacheRef.current;
    const viewport = window.visualViewport;

    function sprite(kind: SpriteKind): HTMLCanvasElement {
      const cached = sprites[kind];
      if (cached) return cached;

      const created = makeSprite(kind);
      sprites[kind] = created;
      return created;
    }

    let width = 1;
    let height = 1;
    let ratio = 0;
    let frame: number | null = null;
    let previous = 0;
    let elapsed = 0;
    let desiredWind = 0;
    let wind = 0;
    let nextMeteor = 3.5 + Math.random() * 4;
    let meteor: Meteor | null = null;
    let resizePending = true;
    let disposed = false;

    const particles: Particle[] = [];
    const ripples: Ripple[] = [];
    const bokeh: Particle[] = [];

    function particle(): Particle {
      const depth = 0.18 + Math.random() * 0.82;

      return {
        x: Math.random() * width,
        y: Math.random() * height,
        depth,
        phase: Math.random() * TAU,
        frequency: 0.35 + Math.random() * 1.25,
        radius: 1.2 + depth * depth * 6.2,
        velocity: 12 + depth * depth * 49,
        rotation: Math.random() * TAU,
        spin: (Math.random() - 0.5) * 0.9,
        tint: Math.random(),
      };
    }

    function resetRipple(target: Ripple, randomAge: boolean): void {
      const lifetime = 2.8 + Math.random() * 4;

      target.x = Math.random() * width;
      target.y = height * (0.56 + Math.random() * 0.43);
      target.age = randomAge ? Math.random() * lifetime : 0;
      target.lifetime = lifetime;
      target.radius = 23 + Math.random() * 80;
    }

    function createRipple(): Ripple {
      const target: Ripple = {
        x: 0,
        y: 0,
        age: 0,
        lifetime: 1,
        radius: 1,
      };

      resetRipple(target, true);

      return target;
    }

    function resizeParticles(
      collection: Particle[],
      count: number,
      scaleX: number,
      scaleY: number,
    ): void {
      if (collection.length > count) {
        collection.length = count;
      }

      if (scaleX !== 1 || scaleY !== 1) {
        for (const item of collection) {
          item.x *= scaleX;
          item.y *= scaleY;
        }
      }

      while (collection.length < count) {
        collection.push(particle());
      }
    }

    function resizeRipples(
      count: number,
      scaleX: number,
      scaleY: number,
    ): void {
      if (ripples.length > count) {
        ripples.length = count;
      }

      if (scaleX !== 1 || scaleY !== 1) {
        for (const item of ripples) {
          item.x *= scaleX;
          item.y *= scaleY;
        }
      }

      while (ripples.length < count) {
        ripples.push(createRipple());
      }
    }

    /**
     * 尺寸始终与最后一次实际缓冲区分配比较。
     * 连续小幅变化累计超过阈值后才提交，避免地址栏动画逐帧重置画布。
     */
    function resize(nextRatio: number): void {
      const nextWidth = Math.max(1, window.innerWidth);
      const nextHeight = Math.max(1, window.innerHeight);

      const widthChanged =
        Math.abs(nextWidth - width) > RESIZE_THRESHOLD_PX;
      const heightChanged =
        Math.abs(nextHeight - height) > RESIZE_THRESHOLD_PX;
      const ratioChanged = nextRatio !== ratio;

      if (!widthChanged && !heightChanged && !ratioChanged) {
        return;
      }

      const scaleX = nextWidth / width;
      const scaleY = nextHeight / height;

      width = nextWidth;
      height = nextHeight;
      ratio = nextRatio;

      const pixelWidth = Math.max(1, Math.round(width * ratio));
      const pixelHeight = Math.max(1, Math.round(height * ratio));

      if (canvas.width !== pixelWidth) {
        canvas.width = pixelWidth;
      }

      if (canvas.height !== pixelHeight) {
        canvas.height = pixelHeight;
      }

      context.setTransform(
        pixelWidth / width,
        0,
        0,
        pixelHeight / height,
        0,
        0,
      );

      context.imageSmoothingEnabled = true;

      const count = Math.round(
        Math.max(
          30,
          Math.min(
            night ? 190 : 125,
            (width * height) / (night ? 10500 : 15000),
          ),
        ),
      );

      resizeParticles(particles, count, scaleX, scaleY);

      if (night) {
        resizeParticles(
          bokeh,
          Math.min(18, Math.ceil(count / 9)),
          scaleX,
          scaleY,
        );
      } else if (!winter) {
        resizeRipples(
          Math.min(12, Math.ceil(count / 8)),
          scaleX,
          scaleY,
        );
      }

      if (meteor && (scaleX !== 1 || scaleY !== 1)) {
        const traveled = meteor.age * meteor.speed;

        meteor.x = (meteor.x - traveled) * scaleX + traveled;
        meteor.y =
          (meteor.y + traveled * 0.48) * scaleY -
          traveled * 0.48;
      }
    }

    function drawSprite(
      source: HTMLCanvasElement,
      x: number,
      y: number,
      radius: number,
      alpha: number,
    ): void {
      context.globalAlpha = Math.max(0, Math.min(1, alpha));
      context.drawImage(
        source,
        x - radius,
        y - radius,
        radius * 2,
        radius * 2,
      );
    }

    function drawWinter(dt: number): void {
      const snow = sprite('snow');
      const crystal = sprite('crystal');

      wind += (desiredWind - wind) * (1 - Math.exp(-2.6 * dt));

      for (const p of particles) {
        const sway = Math.sin(elapsed * p.frequency + p.phase);

        p.x += (wind * p.depth + sway * (5 + 9 * p.depth) + 3) * dt;
        p.y += p.velocity * dt;
        p.rotation += p.spin * dt;

        if (p.y > height + 16) {
          p.y = -15;
          p.x = Math.random() * width;
        }

        if (p.x < -18) p.x = width + 18;
        if (p.x > width + 18) p.x = -18;

        const alpha = 0.24 + p.depth * 0.54 + 0.08 * sway;

        if (p.depth > 0.56) {
          context.save();
          context.translate(p.x, p.y);
          context.rotate(p.rotation);
          drawSprite(crystal, 0, 0, p.radius * 1.7, alpha);
          context.restore();
        } else {
          drawSprite(snow, p.x, p.y, p.radius * 1.8, alpha);
        }
      }
    }

    function drawSummer(dt: number): void {
      const gold = sprite('gold');
      const jade = sprite('jade');

      for (const p of particles) {
        const wave = elapsed * p.frequency + p.phase;

        p.x += (Math.sin(wave) * 7 + Math.cos(wave * 0.43) * 2) * dt;
        p.y += (-4 - 6 * p.depth + Math.cos(wave * 0.7) * 4) * dt;

        if (p.y < -16) {
          p.y = height + 16;
          p.x = Math.random() * width;
        }

        if (p.x < -16) p.x = width + 16;
        if (p.x > width + 16) p.x = -16;

        const brightness = 0.5 + Math.sin(wave * 1.6) * 0.5;

        drawSprite(
          p.tint > 0.42 ? gold : jade,
          p.x,
          p.y,
          p.radius * (1.7 + brightness * 0.8),
          (0.12 + 0.44 * brightness) * p.depth,
        );
      }

      context.lineCap = 'round';

      for (const r of ripples) {
        r.age += dt;

        if (r.age >= r.lifetime) {
          resetRipple(r, false);
          continue;
        }

        const t = r.age / r.lifetime;
        const radius = r.radius * (0.18 + t * 0.82);

        context.globalAlpha = Math.sin(t * Math.PI) * 0.22;
        context.strokeStyle = '#70c5bb';
        context.lineWidth = 0.85;
        context.beginPath();
        context.ellipse(
          r.x,
          r.y,
          radius,
          radius * 0.105,
          -0.04,
          0.2,
          2.75,
        );
        context.stroke();

        context.strokeStyle = '#ffffff';
        context.lineWidth = 1.5;
        context.beginPath();
        context.ellipse(
          r.x + 4,
          r.y + 3,
          radius * 0.74,
          radius * 0.075,
          -0.04,
          3.4,
          5.9,
        );
        context.stroke();
      }
    }

    function drawNight(dt: number): void {
      const blue = sprite('blue');
      const violet = sprite('violet');
      const amber = sprite('amber');
      const star = sprite('star');

      for (const p of bokeh) {
        const wave = elapsed * 0.18 * p.frequency + p.phase;

        const source =
          p.tint < 0.36 ? blue : p.tint < 0.72 ? violet : amber;

        drawSprite(
          source,
          p.x + Math.sin(wave) * 20,
          p.y + Math.cos(wave * 0.79) * 12,
          16 + p.depth * 55,
          0.14 + 0.12 * Math.sin(wave * 1.7),
        );
      }

      for (const p of particles) {
        const flicker = Math.sin(
          p.phase + elapsed * p.frequency * 1.5,
        );

        const alpha =
          (0.37 + flicker * 0.27) * (0.35 + p.depth * 0.65);

        drawSprite(
          star,
          p.x,
          p.y,
          1.45 + p.depth * p.depth * 5.5,
          alpha,
        );
      }

      if (!meteor && elapsed >= nextMeteor) {
        meteor = {
          x: width * (0.25 + Math.random() * 0.72),
          y: height * Math.random() * 0.38,
          age: 0,
          lifetime: 0.76 + Math.random() * 0.48,
          speed: 420 + Math.random() * 230,
        };

        nextMeteor = elapsed + 6 + Math.random() * 10;
      }

      if (!meteor) return;

      const m = meteor;
      m.age += dt;

      const progress = m.age / m.lifetime;

      if (progress >= 1) {
        meteor = null;
        return;
      }

      const x = m.x - m.age * m.speed;
      const y = m.y + m.age * m.speed * 0.48;
      const length = Math.min(160, 35 + m.age * 340);
      const tailX = x + length;
      const tailY = y - length * 0.48;

      const gradient = context.createLinearGradient(
        x,
        y,
        tailX,
        tailY,
      );

      gradient.addColorStop(0, 'rgba(243,250,255,.98)');
      gradient.addColorStop(0.28, 'rgba(162,211,255,.72)');
      gradient.addColorStop(1, 'rgba(116,159,255,0)');

      const alpha = Math.sin(progress * Math.PI) * 0.77;

      context.globalAlpha = alpha;
      context.strokeStyle = gradient;
      context.lineWidth = 1.35;
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(tailX, tailY);
      context.stroke();

      drawSprite(star, x, y, 8, alpha);
    }

    function scheduleFrame(): void {
      if (disposed || document.hidden || frame !== null) return;

      frame = window.requestAnimationFrame(tick);
    }

    function cancelFrame(): void {
      if (frame !== null) {
        window.cancelAnimationFrame(frame);
        frame = null;
      }
    }

    function requestResize(): void {
      if (disposed) return;

      resizePending = true;
      scheduleFrame();
    }

    function tick(now: number): void {
      frame = null;

      if (disposed || document.hidden) return;

      const nextRatio = effectivePixelRatio();

      if (resizePending || nextRatio !== ratio) {
        resizePending = false;
        resize(nextRatio);
      }

      const dt = previous
        ? Math.max(0, Math.min(0.05, (now - previous) / 1000))
        : 0;

      previous = now;
      elapsed += dt;

      context.globalAlpha = 1;
      context.clearRect(0, 0, width, height);

      if (night) {
        drawNight(dt);
      } else if (winter) {
        drawWinter(dt);
      } else {
        drawSummer(dt);
      }

      context.globalAlpha = 1;

      scheduleFrame();
    }

    function visibilityChanged(): void {
      if (disposed) return;

      cancelFrame();
      previous = 0;
      resizePending = true;

      context.globalAlpha = 1;
      context.clearRect(0, 0, width, height);

      if (!document.hidden) {
        scheduleFrame();
      }
    }

    function pointerMoved(event: PointerEvent): void {
      desiredWind =
        (event.clientX / Math.max(1, window.innerWidth) - 0.5) * 57;
    }

    function pointerLeft(): void {
      desiredWind = 0;
    }

    window.addEventListener('resize', requestResize, {
      passive: true,
    });

    viewport?.addEventListener('resize', requestResize, {
      passive: true,
    });

    document.addEventListener('visibilitychange', visibilityChanged);

    if (winter && !night) {
      window.addEventListener('pointermove', pointerMoved, {
        passive: true,
      });

      document.documentElement.addEventListener(
        'pointerleave',
        pointerLeft,
      );
    }

    scheduleFrame();

    return () => {
      disposed = true;
      cancelFrame();

      window.removeEventListener('resize', requestResize);
      viewport?.removeEventListener('resize', requestResize);

      document.removeEventListener(
        'visibilitychange',
        visibilityChanged,
      );

      window.removeEventListener('pointermove', pointerMoved);

      document.documentElement.removeEventListener(
        'pointerleave',
        pointerLeft,
      );

      context.setTransform(1, 0, 0, 1, 0, 0);
      context.globalAlpha = 1;
      context.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [season, timeOfDay, still]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-[5]"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 5,
        display: 'block',
      }}
    />
  );
}
