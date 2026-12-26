import { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Clock,
  Copy,
  Gift,
  Heart,
  Pause,
  Play,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  BRAND_CONFIG,
  BrandConfig,
  applyLiveBrandOverride,
  getReadableInk,
  hexToRgba,
  loadActiveBrandConfig,
  saveActiveBrandConfig,
} from './brandConfig';
import { BeeShowcase } from './components/BeeShowcase';
import { BrandCustomizer } from './components/BrandCustomizer';
import { ProductImage } from './components/ProductImage';
import {
  BOOST_DURATION,
  Lang,
  MAX_LIVES,
  ROUND_DURATION,
  SHIELD_DURATION,
  TEXTS,
  formatTimer,
  getUmfTier,
} from './data/manukaData';
import { soundEngine } from './game/audio';
import { HudSnapshot, ManukaGameEngine } from './game/engine';

export default function App() {
  const [lang, setLang] = useState<Lang>('en');
  const [muted, setMuted] = useState<boolean>(() => soundEngine.isMuted());
  const [brandConfig, setBrandConfig] = useState<BrandConfig>(() => loadActiveBrandConfig());
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const [hud, setHud] = useState<HudSnapshot>({
    phase: 'TITLE_MENU',
    outcome: null,
    timeRemaining: ROUND_DURATION,
    score: 0,
    bestScore: 0,
    lives: MAX_LIVES,
    shieldRemaining: 0,
    boostRemaining: 0,
    umfLabel: 'UMF 8+',
    sceneIndex: 0,
    rewardUnlocked: false,
    isNewBest: false,
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<ManukaGameEngine | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const t = TEXTS[lang];
  const activeBrandName = brandConfig.brandName[lang] || BRAND_CONFIG.brandName[lang];
  const accentColor = brandConfig.themeColors.ctaButton || BRAND_CONFIG.themeColors.ctaButton;
  const accentInk = getReadableInk(accentColor);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    engineRef.current?.setLang(lang);
  }, [lang]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new ManukaGameEngine(canvas, (snapshot) => {
      setHud(snapshot);
    });
    engine.setLang(lang);
    engine.setBrandConfig(brandConfig);
    engineRef.current = engine;

    return () => {
      engine.destroy();
      engineRef.current = null;
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  // Listen for live White-Label brand updates from a parent sales-demo iframe without reloading.
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const data = event.data;
      if (!data || typeof data !== 'object' || data.type !== 'UPDATE_BRAND') return;
      setBrandConfig((prev) => {
        const next = applyLiveBrandOverride(prev, {
          brandName: data.brandName,
          jarLabel: data.jarLabel,
          couponCode: data.couponCode,
          accentColor: data.accentColor,
          storeUrl: data.storeUrl,
        });
        if (next !== prev) {
          engineRef.current?.setBrandConfig(next);
        }
        return next;
      });
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const handleSaveBrand = (next: BrandConfig) => {
    setBrandConfig(next);
    saveActiveBrandConfig(next);
    engineRef.current?.setBrandConfig(next);
  };

  const handleToggleLang = () => setLang((prev) => (prev === 'ar' ? 'en' : 'ar'));
  const handleToggleMute = () => setMuted(soundEngine.toggleMute());

  const handleStart = () => {
    setCopied(false);
    engineRef.current?.start();
  };

  const handleTogglePause = () => engineRef.current?.togglePause();

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(brandConfig.discountCode);
    } catch {
      const temp = document.createElement('textarea');
      temp.value = brandConfig.discountCode;
      document.body.appendChild(temp);
      temp.select();
      try {
        document.execCommand('copy');
      } catch {
        // ignore
      }
      document.body.removeChild(temp);
    }
    setCopied(true);
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 2000);
  };

  const finalTier = getUmfTier(hud.score);
  const isVictory =
    hud.outcome === 'TIME_VICTORY' ||
    hud.outcome === 'CLAIMED_EARLY' ||
    hud.score >= brandConfig.targetScoreForReward;
  const isUrgent = hud.phase === 'PLAYING' && hud.timeRemaining <= 10;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0f0c08] text-[#f7f1e5]">
      {/* Full-Viewport Clean Game Canvas */}
      <canvas
        ref={canvasRef}
        className="block w-full h-full touch-none cursor-pointer"
        aria-label={t.title}
      />

      {/* Minimal Top HUD + Centered 35-Second Countdown Timer */}
      <header className="fixed top-0 inset-x-0 z-10 px-3 sm:px-5 pt-3 flex items-start justify-between gap-2 pointer-events-none">
        {/* Left: Score & Grade */}
        <div
          className="flex items-center gap-2 bg-[#0f0c08]/75 backdrop-blur-md border rounded-xl px-3 py-2 text-xs sm:text-sm shadow-[0_4px_16px_rgba(0,0,0,0.28)]"
          style={{ borderColor: hexToRgba(accentColor, 0.5) }}
        >
          <span className="tabular-nums font-bold whitespace-nowrap" style={{ color: accentColor }}>
            {hud.score}
          </span>
          <span className="hidden sm:inline text-white/35" aria-hidden="true">·</span>
          <span className="hidden sm:inline font-semibold text-white whitespace-nowrap">
            {hud.umfLabel}
          </span>
        </div>

        {/* Center: 35-Second Countdown Timer (00:35) */}
        {(hud.phase === 'PLAYING' || hud.phase === 'PAUSED') && (
          <div
            aria-label={`${t.timerAria}: ${formatTimer(hud.timeRemaining)}`}
            className={`absolute left-1/2 -translate-x-1/2 top-3 inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 backdrop-blur-md border text-sm sm:text-base font-extrabold tabular-nums shadow-[0_4px_16px_rgba(0,0,0,0.32)] transition-colors ${
              isUrgent
                ? 'bg-[#3b0f18]/88 border-[#fb7185] text-[#fecdd3]'
                : 'bg-[#0f0c08]/80 text-white'
            }`}
            style={isUrgent ? undefined : { borderColor: hexToRgba(accentColor, 0.65) }}
          >
            <Clock
              className={`w-4 h-4 shrink-0 ${isUrgent ? 'text-[#fb7185]' : ''}`}
              style={isUrgent ? undefined : { color: accentColor }}
              aria-hidden="true"
            />
            <span>{formatTimer(hud.timeRemaining)}</span>
          </div>
        )}

        {/* Right: Lives & Utility Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto shrink-0">
          {hud.phase === 'PLAYING' && (
            <div
              className="hidden sm:flex items-center gap-1 bg-[#0f0c08]/75 backdrop-blur-md border border-[rgba(255,255,255,0.18)] rounded-xl px-2.5 py-2"
              aria-label={`${t.livesLabel}: ${hud.lives} / ${MAX_LIVES}`}
            >
              {Array.from({ length: MAX_LIVES }).map((_, idx) => (
                <Heart
                  key={idx}
                  className={`w-4 h-4 transition-colors ${
                    idx < hud.lives
                      ? 'text-[#fb923c] fill-[#fb923c]'
                      : 'text-white/25 fill-transparent'
                  }`}
                  aria-hidden="true"
                />
              ))}
            </div>
          )}

          {(hud.phase === 'PLAYING' || hud.phase === 'PAUSED') && (
            <button
              type="button"
              onClick={handleTogglePause}
              aria-label={hud.phase === 'PAUSED' ? t.resume : t.pauseAria}
              className="w-9 h-9 flex items-center justify-center rounded-xl bg-[#0f0c08]/75 backdrop-blur-md border border-[rgba(255,255,255,0.2)] text-white hover:border-[#ffd700] transition-colors cursor-pointer"
            >
              {hud.phase === 'PAUSED' ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
            </button>
          )}

          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={muted ? t.unmuteAria : t.muteAria}
            className="w-9 h-9 flex items-center justify-center rounded-xl bg-[#0f0c08]/75 backdrop-blur-md border border-[rgba(255,255,255,0.2)] text-white hover:border-[#ffd700] transition-colors cursor-pointer"
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-white/60" />
            ) : (
              <Volume2 className="w-4 h-4" style={{ color: accentColor }} />
            )}
          </button>

          <button
            type="button"
            onClick={() => setCustomizerOpen(true)}
            aria-label={t.customizeAria}
            className="w-9 h-9 flex items-center justify-center rounded-xl bg-[#0f0c08]/75 backdrop-blur-md border border-[rgba(255,255,255,0.2)] hover:border-[#ffd700] transition-colors cursor-pointer"
            style={{ color: accentColor }}
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleToggleLang}
            className="h-9 px-3 rounded-xl bg-[#0f0c08]/80 backdrop-blur-md border border-[rgba(255,255,255,0.28)] hover:bg-[#1e1812] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            style={{ color: accentColor }}
          >
            {t.langBtn}
          </button>
        </div>
      </header>

      {/* Mobile Hearts + Active Power-Up Timers */}
      {hud.phase === 'PLAYING' && (
        <div className="fixed top-16 inset-x-3 sm:inset-x-5 z-10 flex flex-col gap-1.5 pointer-events-none w-fit">
          <div
            className="sm:hidden flex items-center gap-1 bg-[#0f0c08]/70 backdrop-blur-sm border border-[rgba(255,255,255,0.16)] rounded-lg px-2 py-1 w-fit"
            aria-label={`${t.livesLabel}: ${hud.lives} / ${MAX_LIVES}`}
          >
            {Array.from({ length: MAX_LIVES }).map((_, idx) => (
              <Heart
                key={idx}
                className={`w-3.5 h-3.5 ${
                  idx < hud.lives
                    ? 'text-[#fb923c] fill-[#fb923c]'
                    : 'text-white/25 fill-transparent'
                }`}
                aria-hidden="true"
              />
            ))}
          </div>

          {hud.shieldRemaining > 0 && (
            <div className="flex items-center gap-2 bg-[#0b2236]/82 backdrop-blur-sm border border-[#7dd3fc]/50 rounded-lg px-2.5 py-1 text-[11px] text-[#e0f2fe]">
              <Shield className="w-3.5 h-3.5 text-[#7dd3fc] shrink-0" aria-hidden="true" />
              <span className="font-semibold whitespace-nowrap">{t.shieldActiveLabel}</span>
              <div className="w-12 h-1.5 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full bg-[#38bdf8] origin-left rtl:origin-right"
                  style={{
                    width: '100%',
                    transform: `scaleX(${Math.min(1, hud.shieldRemaining / SHIELD_DURATION)})`,
                  }}
                />
              </div>
              <span className="tabular-nums">{hud.shieldRemaining.toFixed(1)}s</span>
            </div>
          )}

          {hud.boostRemaining > 0 && (
            <div className="flex items-center gap-2 bg-[#362705]/84 backdrop-blur-sm border border-[#fde047]/55 rounded-lg px-2.5 py-1 text-[11px] text-[#fef9c3]">
              <Zap className="w-3.5 h-3.5 text-[#fde047] shrink-0" aria-hidden="true" />
              <span className="font-semibold whitespace-nowrap">{t.boostActiveLabel}</span>
              <div className="w-12 h-1.5 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full bg-[#facc15] origin-left rtl:origin-right"
                  style={{
                    width: '100%',
                    transform: `scaleX(${Math.min(1, hud.boostRemaining / BOOST_DURATION)})`,
                  }}
                />
              </div>
              <span className="tabular-nums">{hud.boostRemaining.toFixed(1)}s</span>
            </div>
          )}
        </div>
      )}

      {/* Touchpoint 1: Start Screen ("Powered by [brandName]" + Quick 1-Line Visual Guide) */}
      {hud.phase === 'TITLE_MENU' && !customizerOpen && (
        <div className="fixed inset-0 z-20 flex items-center justify-center p-4 bg-black/38 backdrop-blur-[2px]">
          <div
            className="w-full max-w-md rounded-3xl bg-gradient-to-b from-[#1e1812]/94 to-[#120e09]/96 backdrop-blur-md border shadow-[0_24px_60px_rgba(0,0,0,0.65)] px-6 py-6 sm:py-7 text-center"
            style={{ borderColor: hexToRgba(accentColor, 0.56) }}
          >
            <div
              className="text-xs sm:text-sm font-extrabold tracking-wide mb-1.5"
              style={{ color: accentColor }}
            >
              {t.poweredBy(activeBrandName)}
            </div>
            <h1 className="font-display-heading text-2xl sm:text-3xl text-white text-balance mb-4">
              {t.title}
            </h1>

            {/* Side-by-side Bee Character + Product Image Showcase */}
            <div className="flex items-center justify-center gap-5 py-1.5 mb-4">
              <BeeShowcase size={108} />
              <ProductImage
                src={brandConfig.productImageUrl}
                alt={`${activeBrandName} — ${t.title}`}
                className="w-[98px] h-[122px] shrink-0"
              />
            </div>

            {/* Motivational 35-second Banner */}
            <div
              className="rounded-xl border px-4 py-2.5 text-sm font-semibold text-[#f7f1e5] mb-3"
              style={{
                backgroundColor: hexToRgba(accentColor, 0.16),
                borderColor: hexToRgba(accentColor, 0.48),
              }}
            >
              {t.motivationalBanner(brandConfig.targetScoreForReward)}
            </div>

            {/* Quick 1-line Visual Guide */}
            <p className="text-xs sm:text-[13px] font-medium text-[#e7dcc8] mb-5">
              {t.quickGuideLine}
            </p>

            <button
              type="button"
              onClick={handleStart}
              style={{ backgroundColor: accentColor, color: accentInk }}
              className="w-full py-3.5 px-7 rounded-xl hover:brightness-105 active:scale-[0.98] text-base font-extrabold transition-all shadow-[0_8px_24px_rgba(0,0,0,0.35)] cursor-pointer"
            >
              {t.start}
            </button>

            <p className="text-[11px] text-[#b5a792] mt-3">{t.controlsHint}</p>
          </div>
        </div>
      )}

      {/* Pause Overlay */}
      {hud.phase === 'PAUSED' && !customizerOpen && (
        <div className="fixed inset-0 z-20 bg-[#0d0a07]/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className="w-full max-w-sm rounded-3xl bg-[#1c1712] border p-7 text-center shadow-[0_24px_60px_rgba(0,0,0,0.6)]"
            style={{ borderColor: hexToRgba(accentColor, 0.45) }}
          >
            <h2 className="font-display-heading text-2xl mb-6" style={{ color: accentColor }}>
              {t.pauseTitle}
            </h2>
            <div className="flex flex-col gap-3">
              {hud.rewardUnlocked && (
                <button
                  type="button"
                  onClick={() => engineRef.current?.claimRewardNow()}
                  style={{ backgroundColor: accentColor, color: accentInk }}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-6 rounded-xl hover:brightness-105 text-sm font-extrabold transition-all cursor-pointer"
                >
                  <Gift className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t.claimNow}</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleTogglePause}
                style={
                  hud.rewardUnlocked
                    ? { borderColor: hexToRgba(accentColor, 0.48), color: accentColor }
                    : { backgroundColor: accentColor, color: accentInk }
                }
                className={`w-full py-3 px-6 rounded-xl text-sm font-bold transition-all cursor-pointer ${
                  hud.rewardUnlocked ? 'border hover:bg-[#2a2118]' : 'hover:brightness-105'
                }`}
              >
                {t.resume}
              </button>
              <button
                type="button"
                onClick={handleStart}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-6 rounded-xl border border-[rgba(255,215,0,0.28)] text-[#e3d9c8] hover:bg-[#2a2118] text-sm font-semibold transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{t.replay}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Touchpoint 3: Celebratory 35-Second Round Victory / Coupon Modal */}
      {hud.phase === 'GAME_OVER' && !customizerOpen && (
        <div className="fixed inset-0 z-20 bg-[#0d0a07]/86 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div
            className="w-full max-w-md rounded-3xl bg-gradient-to-b from-[#1f1912] to-[#130f0b] border p-6 text-center shadow-[0_24px_64px_rgba(0,0,0,0.72)] my-auto"
            style={{ borderColor: hexToRgba(accentColor, 0.6) }}
          >
            <div
              className="text-xs font-extrabold tracking-[0.12em] mb-1"
              style={{ color: accentColor }}
            >
              {activeBrandName}
            </div>
            <h2 className="font-display-heading text-2xl text-white mb-1">
              {isVictory ? t.victoryTitle : t.gameOverTitle}
            </h2>
            {hud.isNewBest && (
              <p className="text-xs font-medium text-[#86efac] mb-2">{t.newBest}</p>
            )}

            {/* Centered Product Image */}
            <div className="flex justify-center my-3">
              <ProductImage
                src={brandConfig.productImageUrl}
                alt={activeBrandName}
                className="w-[100px] h-[125px]"
              />
            </div>

            <div className="grid grid-cols-3 gap-2 py-2.5 mb-3 border-y border-white/12">
              <div>
                <div className="text-[11px] text-[#b5a792]">{t.scoreLabel}</div>
                <div className="text-lg font-bold text-white tabular-nums">{hud.score}</div>
              </div>
              <div>
                <div className="text-[11px] text-[#b5a792]">{t.gradeLabel}</div>
                <div className="text-lg font-bold tabular-nums" style={{ color: accentColor }}>
                  {finalTier.label}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#b5a792]">{t.bestLabel}</div>
                <div className="text-lg font-bold text-white tabular-nums">{hud.bestScore}</div>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-[#e3d9c8] leading-relaxed mb-4">
              {hud.outcome === 'TIME_VICTORY'
                ? t.victoryTimeMsg(activeBrandName, brandConfig.discountCode)
                : isVictory
                  ? t.victoryScoreMsg(brandConfig.discountCode)
                  : t.loseMsg}
            </p>

            {/* Prominent Coupon Code Card with One-Tap Copy Code */}
            <div
              className="rounded-2xl border-2 border-dashed p-3 mb-4"
              style={{
                backgroundColor: hexToRgba(accentColor, 0.14),
                borderColor: accentColor,
              }}
            >
              <span className="block text-[11px] text-[#f5ecd4] mb-1.5">
                {t.promoLabel}
              </span>
              <div className="flex items-center justify-between gap-2">
                <span
                  className="flex-1 text-start ps-2 text-lg sm:text-xl font-black tracking-[0.08em] tabular-nums truncate"
                  style={{ color: accentColor }}
                >
                  {t.winCodePrefix}: {brandConfig.discountCode}
                </span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  style={{ backgroundColor: accentColor, color: accentInk }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl hover:brightness-105 text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? t.copied : t.copyCode}</span>
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <a
                href={brandConfig.storeUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ backgroundColor: accentColor, color: accentInk }}
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl hover:brightness-105 text-sm sm:text-base font-extrabold transition-all shadow-[0_8px_22px_rgba(0,0,0,0.3)]"
              >
                <span>{t.shopAtBrand(activeBrandName)}</span>
                <ArrowUpRight className="w-4 h-4 shrink-0" />
              </a>

              <button
                type="button"
                onClick={handleStart}
                style={{ borderColor: hexToRgba(accentColor, 0.48), color: accentColor }}
                className="w-full py-2.5 px-6 rounded-xl border hover:bg-[#2a2118] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                {t.replay}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* White-Label Brand Config Editor */}
      {customizerOpen && (
        <BrandCustomizer
          t={t}
          config={brandConfig}
          onSave={handleSaveBrand}
          onClose={() => setCustomizerOpen(false)}
        />
      )}
    </div>
  );
}
