import { BRAND_CONFIG, BrandConfig } from '../brandConfig';
import {
  BOOST_DURATION,
  GamePhase,
  Lang,
  MAX_LIVES,
  ROUND_DURATION,
  RoundOutcome,
  SHIELD_DURATION,
  TEXTS,
  getSceneIndex,
  getUmfTier,
} from '../data/manukaData';
import { soundEngine } from './audio';
import { ProcessedBeeSprite, drawFallbackBee, loadCutoutBeeSprite } from './beeSprite';

type ItemKind = 'jar' | 'honey' | 'toxin';

interface FallingItem {
  id: number;
  kind: ItemKind;
  x: number;
  y: number;
  vy: number;
  vx: number;
  radius: number;
  rot: number;
  rotSpeed: number;
  wobblePhase: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

interface AmbientPollen {
  x: number;
  y: number;
  r: number;
  speed: number;
  phase: number;
  alpha: number;
}

interface Cloud {
  x: number;
  y: number;
  scale: number;
  speed: number;
  alpha: number;
}

interface Star {
  x: number;
  y: number;
  r: number;
  phase: number;
}

type RGB = [number, number, number];

function hexToRgb(hex: string, fallback: RGB): RGB {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) return [r, g, b];
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) return [r, g, b];
  }
  return fallback;
}

function darken(c: RGB, factor: number): RGB {
  return [Math.round(c[0] * factor), Math.round(c[1] * factor), Math.round(c[2] * factor)];
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpRgb(a: RGB, b: RGB, t: number): RGB {
  return [
    Math.round(lerp(a[0], b[0], t)),
    Math.round(lerp(a[1], b[1], t)),
    Math.round(lerp(a[2], b[2], t)),
  ];
}

function rgbStr(c: RGB, alpha = 1): string {
  return alpha >= 1 ? `rgb(${c[0]},${c[1]},${c[2]})` : `rgba(${c[0]},${c[1]},${c[2]},${alpha})`;
}

interface ScenePalette {
  skyTop: RGB;
  skyMid: RGB;
  skyLow: RGB;
  farHill: RGB;
  midHill: RGB;
  frontHill: RGB;
  cloud: RGB;
  cloudAlpha: number;
  starAlpha: number;
  pollen: RGB;
  blossomAlpha: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  outcome: RoundOutcome | null;
  timeRemaining: number;
  score: number;
  bestScore: number;
  lives: number;
  shieldRemaining: number;
  boostRemaining: number;
  umfLabel: string;
  sceneIndex: 0 | 1 | 2;
  rewardUnlocked: boolean;
  isNewBest: boolean;
}

const BEST_SCORE_KEY = 'manuka_harvest_best_score';

function loadBestScore(): number {
  try {
    const raw = localStorage.getItem(BEST_SCORE_KEY);
    const parsed = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function saveBestScore(score: number): void {
  try {
    localStorage.setItem(BEST_SCORE_KEY, String(score));
  } catch {
    // ignore storage errors
  }
}

export class ManukaGameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onHudUpdate: (snapshot: HudSnapshot) => void;

  private rafId: number | null = null;
  private lastTime = 0;
  private elapsed = 0;
  private width = 1024;
  private height = 768;
  private dpr = 1;

  private phase: GamePhase = 'TITLE_MENU';
  private lang: Lang = 'ar';
  private brandConfig: BrandConfig = structuredClone(BRAND_CONFIG);
  private logoImg: HTMLImageElement | null = null;
  private logoLoaded = false;

  private score = 0;
  private bestScore = loadBestScore();
  private isNewBest = false;
  private lives = MAX_LIVES;
  private timeRemaining = ROUND_DURATION;
  private outcome: RoundOutcome | null = null;
  private shieldTimer = 0;
  private boostTimer = 0;
  private invulnTimer = 0;
  private shakeTimer = 0;
  private rewardUnlocked = false;
  private currentScene: 0 | 1 | 2 = 0;
  private sceneBlend = 0;

  private spawnTimer = 0;
  private itemSeq = 0;
  private items: FallingItem[] = [];
  private particles: Particle[] = [];
  private popups: FloatingText[] = [];
  private shockwaves: Shockwave[] = [];
  private pollens: AmbientPollen[] = [];
  private clouds: Cloud[] = [];
  private stars: Star[] = [];

  private beeSprite: ProcessedBeeSprite | null = null;
  private player = {
    x: 500,
    y: 500,
    targetX: 500,
    targetY: 500,
    vx: 0,
    vy: 0,
    facing: -1,
    tilt: 0,
    size: 86,
  };

  private keys = new Set<string>();
  private lastHudPush = 0;

  constructor(canvas: HTMLCanvasElement, onHudUpdate: (snapshot: HudSnapshot) => void) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.onHudUpdate = onHudUpdate;

    this.resize();
    this.seedAmbient();
    this.bindEvents();
    this.pushHud(true);

    loadCutoutBeeSprite().then((sprite) => {
      this.beeSprite = sprite;
    });

    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  public setLang(lang: Lang): void {
    this.lang = lang;
  }

  public setBrandConfig(config: BrandConfig): void {
    const prevLogo = this.brandConfig.logoUrl;
    this.brandConfig = structuredClone(config);
    this.rewardUnlocked = this.score >= this.brandConfig.targetScoreForReward;

    if (config.logoUrl !== prevLogo) {
      this.loadLogo(config.logoUrl);
    }
    this.pushHud(true);
  }

  private loadLogo(url: string): void {
    this.logoImg = null;
    this.logoLoaded = false;
    if (!url.trim()) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      this.logoImg = img;
      this.logoLoaded = true;
    };
    img.onerror = () => {
      this.logoImg = null;
      this.logoLoaded = false;
    };
    img.src = url.trim();
  }

  public start(): void {
    soundEngine.unlock();
    this.score = 0;
    this.lives = MAX_LIVES;
    this.timeRemaining = ROUND_DURATION;
    this.outcome = null;
    this.shieldTimer = 0;
    this.boostTimer = 0;
    this.invulnTimer = 0;
    this.shakeTimer = 0;
    this.rewardUnlocked = false;
    this.isNewBest = false;
    this.currentScene = 0;
    this.sceneBlend = 0;
    this.items = [];
    this.particles = [];
    this.popups = [];
    this.shockwaves = [];
    this.spawnTimer = 0.2;
    this.player.x = this.width / 2;
    this.player.y = this.height * 0.72;
    this.player.targetX = this.player.x;
    this.player.targetY = this.player.y;
    this.player.vx = 0;
    this.player.vy = 0;
    this.phase = 'PLAYING';
    this.pushHud(true);
  }

  public togglePause(): void {
    if (this.phase === 'PLAYING') {
      this.phase = 'PAUSED';
      this.pushHud(true);
    } else if (this.phase === 'PAUSED') {
      this.phase = 'PLAYING';
      this.lastTime = performance.now();
      this.pushHud(true);
    }
  }

  public claimRewardNow(): void {
    if (this.rewardUnlocked) {
      this.finishGame('CLAIMED_EARLY');
    }
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.canvas.removeEventListener('pointerdown', this.handlePointer);
    this.canvas.removeEventListener('pointermove', this.handlePointer);
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);
    this.canvas.addEventListener('pointerdown', this.handlePointer);
    this.canvas.addEventListener('pointermove', this.handlePointer);
  }

  private handleResize = (): void => {
    this.resize();
  };

  private handlePointer = (e: PointerEvent): void => {
    if (this.phase !== 'PLAYING') return;
    if (e.pointerType === 'touch') {
      e.preventDefault();
    }
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    this.player.targetX = Math.max(44, Math.min(this.width - 44, x));
    this.player.targetY = Math.max(82, Math.min(this.height - 60, y));
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    const active = document.activeElement;
    if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')) {
      return;
    }

    if (e.key === ' ' || e.key === 'Escape' || e.key.toLowerCase() === 'p') {
      if (this.phase === 'PLAYING' || this.phase === 'PAUSED') {
        e.preventDefault();
        this.togglePause();
        return;
      }
    }
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
      if (this.phase === 'PLAYING') e.preventDefault();
      this.keys.add(e.key);
    }
    if (['a', 'd', 'w', 's', 'A', 'D', 'W', 'S'].includes(e.key)) {
      this.keys.add(e.key.toLowerCase());
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.key);
    this.keys.delete(e.key.toLowerCase());
  };

  public resize(): void {
    this.width = Math.max(300, window.innerWidth);
    this.height = Math.max(400, window.innerHeight);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    this.player.size = this.width < 520 ? 78 : 94;
    this.player.x = Math.max(44, Math.min(this.width - 44, this.player.x));
    this.player.y = Math.max(82, Math.min(this.height - 60, this.player.y));
    this.player.targetX = this.player.x;
    this.player.targetY = this.player.y;
  }

  private seedAmbient(): void {
    this.pollens = [];
    for (let i = 0; i < 36; i++) {
      this.pollens.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        r: 1.5 + Math.random() * 2.5,
        speed: 10 + Math.random() * 16,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.28 + Math.random() * 0.45,
      });
    }
    this.clouds = [];
    for (let i = 0; i < 5; i++) {
      this.clouds.push({
        x: Math.random() * this.width,
        y: this.height * (0.08 + Math.random() * 0.3),
        scale: 0.78 + Math.random() * 0.65,
        speed: 8 + Math.random() * 11,
        alpha: 0.55 + Math.random() * 0.32,
      });
    }
    this.stars = [];
    for (let i = 0; i < 70; i++) {
      this.stars.push({
        x: Math.random(),
        y: Math.random() * 0.6,
        r: 0.8 + Math.random() * 1.8,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  private pushHud(force = false): void {
    const now = performance.now();
    if (!force && now - this.lastHudPush < 70) return;
    this.lastHudPush = now;
    const tier = getUmfTier(this.score);
    this.onHudUpdate({
      phase: this.phase,
      outcome: this.outcome,
      timeRemaining: Math.max(0, this.timeRemaining),
      score: this.score,
      bestScore: this.bestScore,
      lives: this.lives,
      shieldRemaining: Math.max(0, this.shieldTimer),
      boostRemaining: Math.max(0, this.boostTimer),
      umfLabel: tier.label,
      sceneIndex: this.currentScene,
      rewardUnlocked: this.rewardUnlocked,
      isNewBest: this.isNewBest,
    });
  }

  /**
   * Spawns a separate, non-overlapping object with generous visual spacing for mobile touch clarity.
   */
  private spawnItem(): void {
    const roll = Math.random();
    let kind: ItemKind;

    if (roll < 0.34) {
      kind = 'jar';
    } else if (roll < 0.70) {
      kind = 'honey';
    } else {
      kind = 'toxin';
    }

    // Keep very early moments welcoming.
    if (this.score < 15 && kind === 'toxin' && Math.random() < 0.55) {
      kind = 'honey';
    }

    const isMobile = this.width < 520;
    const radiusMap: Record<ItemKind, number> = {
      jar: isMobile ? 27 : 31,
      honey: isMobile ? 22 : 25,
      toxin: isMobile ? 23 : 26,
    };
    const r = radiusMap[kind];
    const margin = Math.max(22, this.width * 0.05);
    const span = Math.max(80, this.width - (margin + r) * 2);
    const startY = -r - 24;

    // Guarantee zero overlap against existing objects near the upper spawn zone.
    let chosenX: number | null = null;
    for (let attempt = 0; attempt < 14; attempt++) {
      const candidateX = margin + r + Math.random() * span;
      let overlaps = false;
      for (const existing of this.items) {
        if (existing.y < 190) {
          const minDist = existing.radius + r + 32;
          if (Math.hypot(candidateX - existing.x, startY - existing.y) < minDist) {
            overlaps = true;
            break;
          }
        }
      }
      if (!overlaps) {
        chosenX = candidateX;
        break;
      }
    }

    if (chosenX === null) {
      // Wait slightly for upper zone to clear instead of stacking items.
      this.spawnTimer = 0.22;
      return;
    }

    const difficulty = Math.min(1.8, 1 + this.score / 250);
    const baseSpeed = kind === 'toxin' ? 148 : kind === 'jar' ? 124 : 132;

    this.items.push({
      id: ++this.itemSeq,
      kind,
      x: chosenX,
      y: startY,
      vy: (baseSpeed + Math.random() * 40) * (0.88 + difficulty * 0.22),
      vx: (Math.random() - 0.5) * 16, // gentler drift keeps separation clean
      radius: r,
      rot: (Math.random() - 0.5) * 0.16,
      rotSpeed: (Math.random() - 0.5) * (kind === 'toxin' ? 1.6 : 0.35),
      wobblePhase: Math.random() * Math.PI * 2,
    });
  }

  private emitParticles(x: number, y: number, color: string, count: number, speed = 150): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const spd = speed * (0.45 + Math.random() * 0.78);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 20,
        life: 0.42 + Math.random() * 0.26,
        maxLife: 0.68,
        size: 3 + Math.random() * 4.5,
        color,
      });
    }
  }

  private emitPopup(x: number, y: number, text: string, color: string, scale = 1): void {
    this.popups.push({
      x,
      y,
      vy: -60,
      text,
      color,
      life: 1.05,
      maxLife: 1.05,
      scale,
    });
  }

  private emitShockwave(x: number, y: number, color: string, maxRadius = 96): void {
    this.shockwaves.push({
      x,
      y,
      radius: 18,
      maxRadius,
      life: 0.42,
      maxLife: 0.42,
      color,
    });
  }

  private checkMilestones(): void {
    const t = TEXTS[this.lang];
    const nextScene = getSceneIndex(this.score);
    if (nextScene > this.currentScene) {
      this.currentScene = nextScene;
      soundEngine.playRankUp();
      this.emitParticles(this.width / 2, this.height * 0.35, '#ffe07d', 24, 210);
      this.emitPopup(this.width / 2, this.height * 0.3, t.scenes[nextScene], '#fff2b2', 1.4);
    }

    if (!this.rewardUnlocked && this.score >= this.brandConfig.targetScoreForReward) {
      this.rewardUnlocked = true;
      soundEngine.playRankUp();
      this.emitParticles(this.player.x, this.player.y, '#ffd700', 28, 220);
      this.emitPopup(this.width / 2, this.height * 0.4, t.rewardUnlockedToast, '#ffd700', 1.38);
    }

    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      this.isNewBest = true;
      saveBestScore(this.bestScore);
    }
  }

  private update(dt: number): void {
    this.elapsed += dt;

    const targetBlend = this.currentScene;
    this.sceneBlend += (targetBlend - this.sceneBlend) * (1 - Math.exp(-1.5 * dt));

    for (const c of this.clouds) {
      c.x += c.speed * dt;
      if (c.x - 100 * c.scale > this.width) c.x = -120 * c.scale;
    }
    for (const p of this.pollens) {
      p.y -= p.speed * dt;
      p.x += Math.sin(this.elapsed * 1.1 + p.phase) * 12 * dt;
      if (p.y < -12) {
        p.y = this.height + 12;
        p.x = Math.random() * this.width;
      }
    }

    if (this.phase === 'TITLE_MENU') {
      this.player.x = this.width / 2 + Math.sin(this.elapsed * 1.1) * Math.min(90, this.width * 0.14);
      this.player.y = this.height * 0.18 + Math.cos(this.elapsed * 1.9) * 10;
      this.player.facing = Math.cos(this.elapsed * 1.1) > 0 ? 1 : -1;
      this.player.tilt = Math.sin(this.elapsed * 1.1) * 0.08;
      return;
    }

    if (this.phase !== 'PLAYING') return;

    // Speed boost when Golden Honey Drop 2x multiplier is active.
    const speedMult = this.boostTimer > 0 ? 1.38 : 1;

    const moveSpeed = Math.max(410, this.width * 0.44) * speedMult;
    let kx = 0;
    let ky = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('a')) kx -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('d')) kx += 1;
    if (this.keys.has('ArrowUp') || this.keys.has('w')) ky -= 1;
    if (this.keys.has('ArrowDown') || this.keys.has('s')) ky += 1;
    if (kx !== 0 || ky !== 0) {
      const len = Math.hypot(kx, ky);
      this.player.targetX = Math.max(
        44,
        Math.min(this.width - 44, this.player.targetX + (kx / len) * moveSpeed * dt)
      );
      this.player.targetY = Math.max(
        82,
        Math.min(this.height - 60, this.player.targetY + (ky / len) * moveSpeed * dt)
      );
    }

    const prevX = this.player.x;
    const prevY = this.player.y;
    const smooth = 1 - Math.exp(-(13 * speedMult) * dt);
    this.player.x += (this.player.targetX - this.player.x) * smooth;
    this.player.y += (this.player.targetY - this.player.y) * smooth;
    this.player.vx = (this.player.x - prevX) / Math.max(0.001, dt);
    this.player.vy = (this.player.y - prevY) / Math.max(0.001, dt);

    if (Math.abs(this.player.vx) > 22) {
      this.player.facing = this.player.vx > 0 ? 1 : -1;
    }
    const targetTilt = Math.max(-0.28, Math.min(0.28, this.player.vx * 0.0005));
    this.player.tilt += (targetTilt - this.player.tilt) * (1 - Math.exp(-10 * dt));

    if (this.shieldTimer > 0) this.shieldTimer = Math.max(0, this.shieldTimer - dt);
    if (this.boostTimer > 0) this.boostTimer = Math.max(0, this.boostTimer - dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);

    // 35-second round countdown timer
    this.timeRemaining = Math.max(0, this.timeRemaining - dt);
    if (this.timeRemaining <= 0) {
      if (this.lives > 0) {
        this.rewardUnlocked = true;
        this.emitParticles(this.width / 2, this.height * 0.36, '#ffd700', 34, 240);
        this.emitShockwave(this.player.x, this.player.y, '#ffd700', 140);
        this.finishGame('TIME_VICTORY');
      } else {
        this.finishGame('OUT_OF_LIVES');
      }
      return;
    }

    // Sparkling golden speed trail intensified during boost.
    if (Math.random() < (this.boostTimer > 0 ? 0.72 : 0.18)) {
      this.particles.push({
        x: this.player.x + (Math.random() - 0.5) * 22,
        y: this.player.y + 10 + (Math.random() - 0.5) * 12,
        vx: -this.player.vx * 0.1 + (Math.random() - 0.5) * 24,
        vy: 20 + Math.random() * 24,
        life: 0.34,
        maxLife: 0.34,
        size: this.boostTimer > 0 ? 4.4 : 2.8,
        color: this.boostTimer > 0 ? '#ffe470' : '#f7d56a',
      });
    }

    // Spawn rhythm
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnItem();
      const widthFactor = Math.max(0.78, Math.min(1.22, 760 / this.width));
      const rate = Math.max(0.38, (0.94 - this.score * 0.0012) * widthFactor);
      this.spawnTimer = rate * (0.82 + Math.random() * 0.36);
    }

    const hitRadius = this.player.size * 0.42;
    const t = TEXTS[this.lang];

    for (let i = this.items.length - 1; i >= 0; i--) {
      const item = this.items[i];
      item.y += item.vy * dt;
      item.x += (item.vx + Math.sin(this.elapsed * 1.8 + item.wobblePhase) * 10) * dt;
      item.rot += item.rotSpeed * dt;

      if (item.x < item.radius + 10) {
        item.x = item.radius + 10;
        item.vx = Math.abs(item.vx);
      } else if (item.x > this.width - item.radius - 10) {
        item.x = this.width - item.radius - 10;
        item.vx = -Math.abs(item.vx);
      }

      const dist = Math.hypot(this.player.x - item.x, this.player.y - item.y);
      const effectiveHitDist =
        this.shieldTimer > 0 && item.kind === 'toxin'
          ? this.player.size * 0.62 + item.radius * 0.72
          : hitRadius + item.radius * 0.86;

      if (dist < effectiveHitDist) {
        const mult = this.boostTimer > 0 ? 2 : 1;

        if (item.kind === 'toxin') {
          if (this.shieldTimer > 0) {
            // Protective shield cleanly blocks & shatters purple spikes!
            soundEngine.playMagnet();
            this.emitParticles(item.x, item.y, '#7dd3fc', 16, 185);
            this.emitShockwave(this.player.x, this.player.y, '#7dd3fc', 110);
            this.emitPopup(item.x, item.y - 12, t.blockedToast, '#bae6fd', 1.15);
          } else if (this.invulnTimer <= 0) {
            this.lives -= 1;
            this.invulnTimer = 1.25;
            this.shakeTimer = 0.28;
            soundEngine.playHit();
            this.emitParticles(item.x, item.y, '#b46bd6', 14, 175);
            this.emitPopup(item.x, item.y - 12, t.hitToast, '#f0abfc', 1.12);
            if (this.lives <= 0) {
              this.lives = 0;
              this.finishGame('OUT_OF_LIVES');
            }
            this.pushHud(true);
          }
        } else if (item.kind === 'jar') {
          // UMF 15 Jar: awards points AND activates 5s glowing protective shield!
          const pts = 15 * mult;
          this.score += pts;
          this.shieldTimer = SHIELD_DURATION;
          soundEngine.playOil();
          this.emitParticles(item.x, item.y, '#7dd3fc', 16, 170);
          this.emitShockwave(this.player.x, this.player.y, '#bae6fd', 96);
          this.emitPopup(item.x, item.y - 16, `+${pts} · ${t.shieldToast}`, '#bae6fd', 1.12);
          this.checkMilestones();
          this.pushHud(true);
        } else if (item.kind === 'honey') {
          // Golden Honey Drop: awards points AND activates 4s 2x multiplier + speed boost!
          const pts = 10 * mult;
          this.score += pts;
          this.boostTimer = BOOST_DURATION;
          soundEngine.playHoney(mult === 2 ? 4 : 2);
          this.emitParticles(item.x, item.y, '#fde047', 14, 160);
          this.emitPopup(item.x, item.y - 14, `+${pts} · ${t.boostToast}`, '#fef08a', 1.1);
          this.checkMilestones();
          this.pushHud(true);
        }

        this.items.splice(i, 1);
        continue;
      }

      if (item.y - item.radius > this.height + 34) {
        this.items.splice(i, 1);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 120 * dt;
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.life -= dt;
      if (pop.life <= 0) {
        this.popups.splice(i, 1);
        continue;
      }
      pop.y += pop.vy * dt;
      pop.vy *= 0.94;
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      if (sw.life <= 0) {
        this.shockwaves.splice(i, 1);
        continue;
      }
      const progress = 1 - sw.life / sw.maxLife;
      sw.radius = 18 + (sw.maxRadius - 18) * (1 - Math.pow(1 - progress, 3));
    }

    this.pushHud(false);
  }

  private finishGame(outcome: RoundOutcome): void {
    this.phase = 'GAME_OVER';
    this.outcome = outcome;
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      this.isNewBest = true;
      saveBestScore(this.bestScore);
    }
    if (outcome === 'TIME_VICTORY' || outcome === 'CLAIMED_EARLY') {
      soundEngine.playRankUp();
    } else {
      soundEngine.playGameOver();
    }
    this.pushHud(true);
  }

  private getPalettes(): ScenePalette[] {
    const skyTopRgb = hexToRgb(this.brandConfig.themeColors.skyTop, [135, 206, 235]);
    const skyBotRgb = hexToRgb(this.brandConfig.themeColors.skyBottom, [224, 247, 250]);
    const hillsRgb = hexToRgb(this.brandConfig.themeColors.hills, [76, 175, 80]);

    return [
      // 0: Brand Green Valley (driven dynamically by BRAND_CONFIG.themeColors)
      {
        skyTop: skyTopRgb,
        skyMid: lerpRgb(skyTopRgb, skyBotRgb, 0.55),
        skyLow: skyBotRgb,
        farHill: lerpRgb(hillsRgb, skyBotRgb, 0.45),
        midHill: hillsRgb,
        frontHill: darken(hillsRgb, 0.72),
        cloud: [255, 255, 255],
        cloudAlpha: 0.72,
        starAlpha: 0,
        pollen: [255, 244, 175],
        blossomAlpha: 0.92,
      },
      // 1: Golden Sunset
      {
        skyTop: [72, 66, 118],
        skyMid: [224, 132, 86],
        skyLow: [250, 206, 132],
        farHill: [112, 74, 86],
        midHill: [84, 62, 52],
        frontHill: [48, 38, 28],
        cloud: [255, 212, 168],
        cloudAlpha: 0.45,
        starAlpha: 0.22,
        pollen: [255, 224, 122],
        blossomAlpha: 0.55,
      },
      // 2: Royal Purity Peak
      {
        skyTop: [16, 18, 38],
        skyMid: [38, 30, 58],
        skyLow: [98, 72, 42],
        farHill: [42, 34, 52],
        midHill: [28, 24, 34],
        frontHill: [18, 14, 20],
        cloud: [216, 188, 128],
        cloudAlpha: 0.14,
        starAlpha: 1,
        pollen: [248, 212, 112],
        blossomAlpha: 0.25,
      },
    ];
  }

  private getInterpolatedPalette(): ScenePalette {
    const palettes = this.getPalettes();
    const idx = Math.floor(Math.max(0, Math.min(1.999, this.sceneBlend)));
    const nextIdx = Math.min(2, idx + 1);
    const t = Math.max(0, Math.min(1, this.sceneBlend - idx));
    const a = palettes[idx];
    const b = palettes[nextIdx];
    return {
      skyTop: lerpRgb(a.skyTop, b.skyTop, t),
      skyMid: lerpRgb(a.skyMid, b.skyMid, t),
      skyLow: lerpRgb(a.skyLow, b.skyLow, t),
      farHill: lerpRgb(a.farHill, b.farHill, t),
      midHill: lerpRgb(a.midHill, b.midHill, t),
      frontHill: lerpRgb(a.frontHill, b.frontHill, t),
      cloud: lerpRgb(a.cloud, b.cloud, t),
      cloudAlpha: lerp(a.cloudAlpha, b.cloudAlpha, t),
      starAlpha: lerp(a.starAlpha, b.starAlpha, t),
      pollen: lerpRgb(a.pollen, b.pollen, t),
      blossomAlpha: lerp(a.blossomAlpha, b.blossomAlpha, t),
    };
  }

  private render(): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const pal = this.getInterpolatedPalette();

    ctx.save();
    if (this.shakeTimer > 0) {
      const mag = this.shakeTimer * 18;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    // 1. Dynamic Sky Gradient driven by BRAND_CONFIG.themeColors
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, rgbStr(pal.skyTop));
    sky.addColorStop(0.55, rgbStr(pal.skyMid));
    sky.addColorStop(0.84, rgbStr(pal.skyLow));
    sky.addColorStop(1, rgbStr(pal.frontHill));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // 2. Twinkling stars in sunset/royal night scenes.
    if (pal.starAlpha > 0.02) {
      for (const s of this.stars) {
        const twinkle = 0.55 + Math.sin(this.elapsed * 2.4 + s.phase) * 0.45;
        ctx.fillStyle = `rgba(255, 245, 205, ${pal.starAlpha * twinkle})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 3. Sun / Setting Sun / Crescent Moon.
    const sunX = w * 0.8;
    const sunY = lerp(h * 0.16, h * 0.54, Math.min(1, this.sceneBlend));
    if (this.sceneBlend < 1.35) {
      const sunFade = Math.max(0, 1 - Math.max(0, this.sceneBlend - 0.9) * 2.2);
      const sg = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 200);
      sg.addColorStop(0, `rgba(255, 248, 210, ${0.9 * sunFade})`);
      sg.addColorStop(0.35, `rgba(255, 218, 138, ${0.38 * sunFade})`);
      sg.addColorStop(1, 'rgba(255, 205, 110, 0)');
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, w, h * 0.85);
    }

    if (this.sceneBlend > 1.05) {
      const moonAlpha = Math.min(1, (this.sceneBlend - 1.05) * 1.15);
      const mx = w * 0.22;
      const my = h * 0.18;
      ctx.save();
      ctx.globalAlpha = moonAlpha;
      ctx.fillStyle = '#fce5a2';
      ctx.beginPath();
      ctx.arc(mx, my, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = rgbStr(pal.skyTop);
      ctx.beginPath();
      ctx.arc(mx + 11, my - 7, 25, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 4. Clouds.
    for (const c of this.clouds) {
      this.drawCloud(ctx, c.x, c.y, c.scale, pal.cloud, pal.cloudAlpha * c.alpha);
    }

    // 5. Rolling hills + optional subtle brand logo watermark blended onto the bottom hills.
    this.drawLandscape(ctx, w, h, pal);

    // 6. Ambient pollen motes.
    for (const p of this.pollens) {
      ctx.fillStyle = rgbStr(pal.pollen, p.alpha);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 7. Crisp falling items.
    for (const item of this.items) {
      this.drawItem(ctx, item);
    }

    // 8. Bee + glowing shield & 2x boost visual effects (hidden behind Start modal so no duplicate bee appears).
    if (this.phase !== 'TITLE_MENU') {
      this.drawPlayer(ctx);
    }

    // 8b. Expanding shield shockwaves.
    for (const sw of this.shockwaves) {
      const a = Math.max(0, sw.life / sw.maxLife);
      ctx.save();
      ctx.globalAlpha = a * 0.85;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 3.5 * a + 1;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 9. Particles & popups.
    for (const p of this.particles) {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * a + 1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    for (const pop of this.popups) {
      const a = Math.max(0, Math.min(1, (pop.life / pop.maxLife) * 1.25));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(pop.x, pop.y);
      ctx.scale(pop.scale, pop.scale);
      ctx.font = '700 18px "Plus Jakarta Sans", "Tajawal", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(14, 10, 8, 0.8)';
      ctx.strokeText(pop.text, 0, 0);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, 0, 0);
      ctx.restore();
    }

    ctx.restore();
  }

  private drawCloud(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    s: number,
    color: RGB,
    alpha: number
  ): void {
    if (alpha <= 0.02) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = rgbStr(color, alpha);
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.arc(30, -10, 36, 0, Math.PI * 2);
    ctx.arc(68, 0, 26, 0, Math.PI * 2);
    ctx.arc(32, 12, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawLandscape(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    pal: ScenePalette
  ): void {
    // Far hill
    ctx.fillStyle = rgbStr(pal.farHill, 0.72);
    ctx.beginPath();
    ctx.moveTo(0, h * 0.75);
    ctx.quadraticCurveTo(w * 0.22, h * 0.57, w * 0.48, h * 0.7);
    ctx.quadraticCurveTo(w * 0.78, h * 0.55, w, h * 0.73);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Mid hill
    ctx.fillStyle = rgbStr(pal.midHill);
    ctx.beginPath();
    ctx.moveTo(0, h * 0.83);
    ctx.quadraticCurveTo(w * 0.28, h * 0.7, w * 0.58, h * 0.81);
    ctx.quadraticCurveTo(w * 0.86, h * 0.73, w, h * 0.82);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Foreground green hill
    ctx.fillStyle = rgbStr(pal.frontHill);
    ctx.beginPath();
    ctx.moveTo(0, h * 0.9);
    ctx.quadraticCurveTo(w * 0.34, h * 0.84, w * 0.68, h * 0.9);
    ctx.quadraticCurveTo(w * 0.9, h * 0.86, w, h * 0.89);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Subtle semi-transparent brand logo/billboard watermark blended onto the bottom green hills.
    if (this.logoLoaded && this.logoImg) {
      ctx.save();
      ctx.globalAlpha = 0.24;
      const maxW = Math.min(180, w * 0.32);
      const maxH = 54;
      const aspect = this.logoImg.naturalWidth / Math.max(1, this.logoImg.naturalHeight);
      let drawW = maxW;
      let drawH = drawW / aspect;
      if (drawH > maxH) {
        drawH = maxH;
        drawW = drawH * aspect;
      }
      ctx.drawImage(this.logoImg, (w - drawW) / 2, h * 0.935 - drawH / 2, drawW, drawH);
      ctx.restore();
    } else {
      const sponsorName = (this.brandConfig.brandName[this.lang] || '').trim();
      if (sponsorName) {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `700 ${Math.max(13, Math.min(20, Math.round(w * 0.026)))}px "Plus Jakarta Sans", "Tajawal", sans-serif`;
        ctx.globalAlpha = 0.34;
        ctx.fillStyle = '#ffffff';
        ctx.fillText(sponsorName, w / 2, h * 0.945);
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = this.brandConfig.themeColors.ctaButton;
        const barW = Math.min(120, Math.max(54, sponsorName.length * 7));
        ctx.fillRect(w / 2 - barW / 2, h * 0.945 + 12, barW, 2.5);
        ctx.restore();
      }
    }

    // Manuka blossoms along the foreground.
    if (pal.blossomAlpha > 0.1) {
      const count = Math.min(12, Math.max(6, Math.floor(w / 120)));
      for (let i = 0; i < count; i++) {
        const fx = (w / count) * (i + 0.5);
        const sway = Math.sin(this.elapsed * 1.6 + i * 1.3) * 2.2;
        const fy = h * (0.89 + (i % 3) * 0.022) + sway;
        this.drawManukaBlossom(ctx, fx, fy, i % 2 === 0 ? 7 : 5.5, pal.blossomAlpha);
      }
    }
  }

  private drawManukaBlossom(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    alpha: number
  ): void {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.fillStyle = '#fff5f2';
    for (let i = 0; i < 5; i++) {
      const a = (Math.PI * 2 * i) / 5;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85, r * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#c88c4b';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawPlayer(ctx: CanvasRenderingContext2D): void {
    const hoverY = Math.sin(this.elapsed * 8) * 3.5;

    ctx.save();
    ctx.translate(this.player.x, this.player.y + hoverY);

    // 2x Score & Speed Boost golden glow halo
    if (this.boostTimer > 0 && this.phase === 'PLAYING') {
      const pulse = 1 + Math.sin(this.elapsed * 12) * 0.08;
      const bg = ctx.createRadialGradient(0, 0, 12, 0, 0, this.player.size * 0.78 * pulse);
      bg.addColorStop(0, 'rgba(255, 224, 96, 0.52)');
      bg.addColorStop(0.65, 'rgba(255, 196, 46, 0.18)');
      bg.addColorStop(1, 'rgba(255, 196, 46, 0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(0, 0, this.player.size * 0.78 * pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft ground shadow
    ctx.fillStyle = 'rgba(12, 16, 12, 0.14)';
    ctx.beginPath();
    ctx.ellipse(0, this.player.size * 0.62, this.player.size * 0.32, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Draw bee (blink briefly only when hurt and unshielded)
    if (!(this.invulnTimer > 0 && Math.floor(this.invulnTimer * 14) % 2 === 0)) {
      ctx.save();
      ctx.rotate(this.player.tilt);
      if (this.player.facing === 1) ctx.scale(-1, 1);

      if (this.beeSprite) {
        const drawH = this.player.size;
        const drawW = drawH * this.beeSprite.aspect;
        ctx.drawImage(this.beeSprite.canvas, -drawW / 2, -drawH / 2, drawW, drawH);
      } else {
        drawFallbackBee(ctx, this.player.size, this.elapsed);
      }
      ctx.restore();
    }

    // 5s Glowing Protective Shield Bubble from UMF 15 Jar
    if (this.shieldTimer > 0 && this.phase === 'PLAYING') {
      const shieldR = this.player.size * 0.64;
      const pulse = 1 + Math.sin(this.elapsed * 9) * 0.04;
      const fade = this.shieldTimer < 1.2 ? 0.45 + Math.sin(this.elapsed * 20) * 0.35 : 1;

      ctx.save();
      ctx.globalAlpha = fade;
      const sg = ctx.createRadialGradient(-shieldR * 0.25, -shieldR * 0.25, 8, 0, 0, shieldR * pulse);
      sg.addColorStop(0, 'rgba(224, 242, 254, 0.36)');
      sg.addColorStop(0.7, 'rgba(56, 189, 248, 0.18)');
      sg.addColorStop(1, 'rgba(14, 165, 233, 0.46)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(0, 0, shieldR * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(186, 230, 253, 0.92)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, shieldR * pulse, 0, Math.PI * 2);
      ctx.stroke();

      // Rotating shield energy arc
      ctx.strokeStyle = 'rgba(255, 244, 180, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, shieldR * pulse + 4, this.elapsed * 3.5, this.elapsed * 3.5 + 1.35);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  private drawItem(ctx: CanvasRenderingContext2D, item: FallingItem): void {
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.rotate(item.rot);

    switch (item.kind) {
      case 'jar':
        this.drawUmf15Jar(ctx, item.radius);
        break;
      case 'honey':
        this.drawHoneyDrop(ctx, item.radius);
        break;
      case 'toxin':
        this.drawPurpleSpike(ctx, item.radius);
        break;
    }

    ctx.restore();
  }

  private drawUmf15Jar(ctx: CanvasRenderingContext2D, r: number): void {
    // Subtle protective sky-gold shimmer around UMF 15 shield jar
    const glow = ctx.createRadialGradient(0, 2, 4, 0, 2, r * 1.48);
    glow.addColorStop(0, 'rgba(186, 230, 253, 0.55)');
    glow.addColorStop(0.55, 'rgba(255, 214, 96, 0.25)');
    glow.addColorStop(1, 'rgba(186, 230, 253, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 2, r * 1.48, 0, Math.PI * 2);
    ctx.fill();

    // Rich amber jar body
    const jg = ctx.createLinearGradient(-r * 0.85, 0, r * 0.85, 0);
    jg.addColorStop(0, '#784007');
    jg.addColorStop(0.3, '#e5a828');
    jg.addColorStop(0.7, '#ba7212');
    jg.addColorStop(1, '#5d3004');
    ctx.fillStyle = jg;
    ctx.strokeStyle = '#3b1e02';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-r * 0.82, -r * 0.56, r * 1.64, r * 1.42, 9);
    ctx.fill();
    ctx.stroke();

    // Gold lid
    ctx.fillStyle = '#f0cb63';
    ctx.strokeStyle = '#704d0e';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-r * 0.72, -r * 0.94, r * 1.44, r * 0.42, 5);
    ctx.fill();
    ctx.stroke();

    // Crisp white label with bold "UMF 15"
    ctx.fillStyle = '#fbf6ea';
    ctx.strokeStyle = '#c4962b';
    ctx.lineWidth = 1.2;
    ctx.fillRect(-r * 0.76, -r * 0.24, r * 1.52, r * 0.8);
    ctx.strokeRect(-r * 0.76, -r * 0.24, r * 1.52, r * 0.8);

    const rawLabel =
      (this.brandConfig.jarLabel || '').trim() ||
      (this.brandConfig.brandName[this.lang] || '').trim() ||
      'UMF 15';
    const jarText = rawLabel.slice(0, 12);
    const fontScale = jarText.length > 8 ? 0.24 : jarText.length > 6 ? 0.28 : 0.34;
    ctx.fillStyle = '#1b140d';
    ctx.font = `800 ${Math.round(r * fontScale)}px "Plus Jakarta Sans", "Tajawal", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(jarText, 0, r * 0.16);

    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(-r * 0.64, -r * 0.46, r * 0.14, r * 1.18);
  }

  private drawHoneyDrop(ctx: CanvasRenderingContext2D, r: number): void {
    const glow = ctx.createRadialGradient(0, 2, 2, 0, 2, r * 1.5);
    glow.addColorStop(0, 'rgba(255, 224, 92, 0.62)');
    glow.addColorStop(1, 'rgba(255, 212, 82, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 2, r * 1.5, 0, Math.PI * 2);
    ctx.fill();

    const g = ctx.createLinearGradient(-r * 0.6, -r, r * 0.7, r);
    g.addColorStop(0, '#fff09c');
    g.addColorStop(0.5, '#f4ae1a');
    g.addColorStop(1, '#bd6408');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#753c05';
    ctx.lineWidth = 1.8;

    ctx.beginPath();
    ctx.moveTo(0, -r * 1.05);
    ctx.bezierCurveTo(r * 0.96, -r * 0.1, r * 0.96, r * 0.96, 0, r * 0.96);
    ctx.bezierCurveTo(-r * 0.96, r * 0.96, -r * 0.96, -r * 0.1, 0, -r * 1.05);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.28, r * 0.16, r * 0.15, r * 0.34, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawPurpleSpike(ctx: CanvasRenderingContext2D, r: number): void {
    // Subtle dark-violet rim glow for instant contrast against bright sky
    const halo = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 1.38);
    halo.addColorStop(0, 'rgba(147, 51, 234, 0.38)');
    halo.addColorStop(1, 'rgba(147, 51, 234, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.38, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#581c87';
    ctx.strokeStyle = '#e9d5ff';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    const spikes = 8;
    for (let i = 0; i < spikes * 2; i++) {
      const a = (Math.PI * i) / spikes;
      const rad = i % 2 === 0 ? r * 1.06 : r * 0.6;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner bright X emblem for clear hazard silhouette
    ctx.strokeStyle = '#f5d0fe';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-r * 0.28, -r * 0.28);
    ctx.lineTo(r * 0.28, r * 0.28);
    ctx.moveTo(r * 0.28, -r * 0.28);
    ctx.lineTo(-r * 0.28, r * 0.28);
    ctx.stroke();
  }

  private loop = (now: number): void => {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    this.update(dt);
    this.render();

    this.rafId = requestAnimationFrame(this.loop);
  };
}
