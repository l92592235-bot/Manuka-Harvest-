export type Lang = 'ar' | 'en';

export type GamePhase = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export type RoundOutcome = 'TIME_VICTORY' | 'OUT_OF_LIVES' | 'CLAIMED_EARLY';

export interface UmfTier {
  id: string;
  label: string;
  mgo: string;
  minScore: number;
}

export const UMF_TIERS: UmfTier[] = [
  { id: 'umf8', label: 'UMF 8+', mgo: 'MGO 180+', minScore: 0 },
  { id: 'umf10', label: 'UMF 10+', mgo: 'MGO 260+', minScore: 30 },
  { id: 'umf14', label: 'UMF 14+', mgo: 'MGO 460+', minScore: 80 },
  { id: 'umf15', label: 'UMF 15+', mgo: 'MGO 525+', minScore: 150 },
  { id: 'umf19', label: 'UMF 19+', mgo: 'MGO 825+', minScore: 250 },
];

export const ROUND_DURATION = 35; // seconds
export const MAX_LIVES = 3;
export const SHIELD_DURATION = 5; // seconds (from honey jar)
export const BOOST_DURATION = 4; // seconds (2x Score + Speed from golden honey drop)
export const BEE_ASSET_URL = '/assets/aistudio/image_d64a9ba5_7c0a138d.png';

export function getUmfTier(score: number): UmfTier {
  for (let i = UMF_TIERS.length - 1; i >= 0; i--) {
    if (score >= UMF_TIERS[i].minScore) {
      return UMF_TIERS[i];
    }
  }
  return UMF_TIERS[0];
}

export function getSceneIndex(score: number): 0 | 1 | 2 {
  if (score >= 250) return 2;
  if (score >= 100) return 1;
  return 0;
}

export function formatTimer(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export interface LocalizedTexts {
  langBtn: string;
  scoreLabel: string;
  gradeLabel: string;
  livesLabel: string;
  bestLabel: string;
  timerAria: string;
  shieldActiveLabel: string;
  boostActiveLabel: string;
  poweredBy: (brand: string) => string;
  title: string;
  quickGuideLine: string;
  motivationalBanner: (target: number) => string;
  start: string;
  replay: string;
  resume: string;
  pauseTitle: string;
  pauseAria: string;
  muteAria: string;
  unmuteAria: string;
  customizeAria: string;
  copyCode: string;
  copied: string;
  shopAtBrand: (brand: string) => string;
  claimNow: string;
  victoryTitle: string;
  victoryTimeMsg: (brand: string, code: string) => string;
  victoryScoreMsg: (code: string) => string;
  gameOverTitle: string;
  loseMsg: string;
  promoLabel: string;
  winCodePrefix: string;
  controlsHint: string;
  shieldToast: string;
  boostToast: string;
  blockedToast: string;
  hitToast: string;
  rewardUnlockedToast: string;
  victoryToast: string;
  newBest: string;
  scenes: [string, string, string];
  customizerTitle: string;
  customizerSub: string;
  fieldBrandEn: string;
  fieldBrandAr: string;
  fieldJarLabel: string;
  fieldLogoUrl: string;
  fieldProductUrl: string;
  fieldDiscountCode: string;
  fieldTargetScore: string;
  fieldStoreUrl: string;
  fieldSkyTop: string;
  fieldSkyBottom: string;
  fieldHills: string;
  fieldCta: string;
  saveBtn: string;
  resetBtn: string;
  closeBtn: string;
}

export const TEXTS: Record<Lang, LocalizedTexts> = {
  ar: {
    langBtn: 'EN',
    scoreLabel: 'النقاط',
    gradeLabel: 'التركيز',
    livesLabel: 'الحيوية',
    bestLabel: 'الأفضل',
    timerAria: 'الوقت المتبقي',
    shieldActiveLabel: 'درع الحماية',
    boostActiveLabel: 'مضاعفة ×2',
    poweredBy: (brand) => `برعاية ${brand}`,
    title: 'رحلة عسل المانوكا',
    quickGuideLine: '🍯 اجمع العسل والبرطمانات = نقاط | 👾 تجنّب الأشواك البنفسجية',
    motivationalBanner: () => 'صمد 35 ثانية لربح كود خصم حصري!',
    start: 'ابدأ الجولة (35 ثانية)',
    replay: 'العب مجدداً',
    resume: 'متابعة اللعب',
    pauseTitle: 'إيقاف مؤقت',
    pauseAria: 'إيقاف مؤقت',
    muteAria: 'كتم الصوت',
    unmuteAria: 'تشغيل الصوت',
    customizeAria: 'تخصيص العلامة التجارية',
    copyCode: 'نسخ الكود',
    copied: 'تم النسخ!',
    shopAtBrand: (brand) => `تسوّق من ${brand}`,
    claimNow: 'استلام كود الخصم',
    victoryTitle: 'مبروك! ربحت الجولة وكود الخصم',
    victoryTimeMsg: (brand, code) =>
      `أكملت جولة الـ 35 ثانية بنجاح! استخدم الكود ${code} في متجر ${brand}.`,
    victoryScoreMsg: (code) => `أداء رائع! استخدم الكود ${code} عند إتمام الطلب.`,
    gameOverTitle: 'انتهت المحاولات',
    loseMsg: 'جرّب جولة جديدة وحافظ على حيوية واحدة على الأقل لنهاية الـ 35 ثانية!',
    promoLabel: 'كود الخصم الحصري',
    winCodePrefix: 'كود الفوز',
    controlsHint: 'باللمس أو الفأرة أو أسهم لوحة المفاتيح',
    shieldToast: 'درع الحماية! (5ث)',
    boostToast: '×2 سرعة ونقاط! (4ث)',
    blockedToast: 'صدّها الدرع!',
    hitToast: 'شائبة!',
    rewardUnlockedToast: 'تم فتح كود الخصم!',
    victoryToast: 'انتهى الوقت · مبروك!',
    newBest: 'رقم قياسي جديد',
    scenes: ['الوادي الأخضر', 'غروب الذهب', 'قمة النقاء الملكي'],
    customizerTitle: 'إعدادات العلامة التجارية',
    customizerSub: 'عدّل اسم الشركة، ملصق البرطمان، الصور، الألوان، وكود الخصم مباشرة.',
    fieldBrandEn: 'اسم العلامة (EN)',
    fieldBrandAr: 'اسم العلامة (AR)',
    fieldJarLabel: 'ملصق برطمان العسل',
    fieldLogoUrl: 'رابط الشعار (اختياري)',
    fieldProductUrl: 'رابط صورة المنتج',
    fieldDiscountCode: 'كود الخصم',
    fieldTargetScore: 'نقاط الهدف الإضافي',
    fieldStoreUrl: 'رابط المتجر',
    fieldSkyTop: 'السماء (أعلى)',
    fieldSkyBottom: 'السماء (أسفل)',
    fieldHills: 'التلال',
    fieldCta: 'اللون المميز / الزر',
    saveBtn: 'تطبيق التغييرات',
    resetBtn: 'استعادة الافتراضي',
    closeBtn: 'إغلاق',
  },
  en: {
    langBtn: 'عربي',
    scoreLabel: 'Score',
    gradeLabel: 'Grade',
    livesLabel: 'Vitality',
    bestLabel: 'Best',
    timerAria: 'Time remaining',
    shieldActiveLabel: 'Shield',
    boostActiveLabel: '2x Boost',
    poweredBy: (brand) => `Powered by ${brand}`,
    title: 'Manuka Harvest',
    quickGuideLine: '🍯 Collect Honey & Jars = Points | 👾 Avoid Purple Spikes',
    motivationalBanner: () => 'Survive 35 seconds to unlock an exclusive coupon!',
    start: 'Play 35s Round',
    replay: 'Play Again',
    resume: 'Resume',
    pauseTitle: 'Paused',
    pauseAria: 'Pause game',
    muteAria: 'Mute sound',
    unmuteAria: 'Unmute sound',
    customizeAria: 'Customize brand',
    copyCode: 'Copy Code',
    copied: 'Copied!',
    shopAtBrand: (brand) => `Shop at ${brand}`,
    claimNow: 'Claim Discount Code',
    victoryTitle: 'Victory! Coupon Unlocked',
    victoryTimeMsg: (brand, code) =>
      `You survived the 35-second round! Use code ${code} at ${brand}.`,
    victoryScoreMsg: (code) => `Great harvest! Apply code ${code} at checkout.`,
    gameOverTitle: 'Out of Hearts',
    loseMsg: 'Give it another try and finish the 35 seconds with at least 1 heart left!',
    promoLabel: 'Exclusive Coupon Code',
    winCodePrefix: 'WIN CODE',
    controlsHint: 'Touch, mouse, or arrow keys to fly',
    shieldToast: 'Shield On! (5s)',
    boostToast: '2x Score & Speed! (4s)',
    blockedToast: 'Blocked!',
    hitToast: 'Spike!',
    rewardUnlockedToast: 'Coupon Unlocked!',
    victoryToast: 'Time Up · Victory!',
    newBest: 'New Best Score',
    scenes: ['Green Valley', 'Golden Sunset', 'Royal Purity Peak'],
    customizerTitle: 'White-Label Brand Config',
    customizerSub: 'Edit brand name, honey jar label, theme accent, coupon code, and store link live.',
    fieldBrandEn: 'Brand Name (EN)',
    fieldBrandAr: 'Brand Name (AR)',
    fieldJarLabel: 'Honey Jar Label',
    fieldLogoUrl: 'Logo URL (Optional)',
    fieldProductUrl: 'Product Image URL',
    fieldDiscountCode: 'Coupon Code',
    fieldTargetScore: 'Bonus Target Score',
    fieldStoreUrl: 'Store URL',
    fieldSkyTop: 'Sky Top',
    fieldSkyBottom: 'Sky Bottom',
    fieldHills: 'Hills',
    fieldCta: 'Accent / CTA',
    saveBtn: 'Apply Changes',
    resetBtn: 'Reset Defaults',
    closeBtn: 'Close',
  },
};
