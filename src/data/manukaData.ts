export type Lang = 'ar' | 'en';

export type GamePhase = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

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

export const MAX_LIVES = 3;
export const SHIELD_DURATION = 5; // seconds (from UMF 15 Jar)
export const BOOST_DURATION = 4; // seconds (2x Score + Speed from Golden Honey Drop)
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

export interface LocalizedTexts {
  langBtn: string;
  scoreLabel: string;
  gradeLabel: string;
  livesLabel: string;
  bestLabel: string;
  shieldActiveLabel: string;
  boostActiveLabel: string;
  title: string;
  motivationalBanner: (target: number) => string;
  powerupsSummary: string;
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
  claimCta: string;
  claimNow: string;
  jarLegend: string;
  dropLegend: string;
  spikeLegend: string;
  victoryTitle: string;
  victoryMsg: (code: string) => string;
  gameOverTitle: string;
  loseMsg: (target: number, remaining: number) => string;
  promoLabel: string;
  shopLink: string;
  controlsHint: string;
  shieldToast: string;
  boostToast: string;
  blockedToast: string;
  hitToast: string;
  rewardUnlockedToast: string;
  newBest: string;
  scenes: [string, string, string];
  customizerTitle: string;
  customizerSub: string;
  fieldBrandEn: string;
  fieldBrandAr: string;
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
    shieldActiveLabel: 'درع الحماية',
    boostActiveLabel: 'مضاعفة ×2',
    title: 'رحلة عسل المانوكا',
    motivationalBanner: (target) => `اجمع ${target} نقطة واربح كود خصم خاص!`,
    powerupsSummary: 'برطمان UMF 15 يمنح درع حماية (5 ثوانٍ) · قطرة العسل تضاعف النقاط والسرعة (4 ثوانٍ)',
    start: 'ابدأ اللعب الآن',
    replay: 'العب مجدداً',
    resume: 'متابعة اللعب',
    pauseTitle: 'إيقاف مؤقت',
    pauseAria: 'إيقاف مؤقت',
    muteAria: 'كتم الصوت',
    unmuteAria: 'تشغيل الصوت',
    customizeAria: 'تخصيص العلامة التجارية',
    copyCode: 'نسخ الكود',
    copied: 'تم النسخ!',
    claimCta: 'اطلب الآن واستخدم خصمك',
    claimNow: 'استلام كود الخصم',
    jarLegend: 'UMF 15 · درع 5ث',
    dropLegend: 'عسل · ×2 وسرعة 4ث',
    spikeLegend: 'أشواك · تجنّبها',
    victoryTitle: 'مبروك! ربحت خصمك الخاص',
    victoryMsg: (code) => `وصلت إلى الهدف المطلوب! استخدم الكود ${code} عند إتمام الطلب للحصول على خصمك الحصري.`,
    gameOverTitle: 'انتهت الجولة',
    loseMsg: (target, remaining) =>
      `أداء رائع! تبقّت لك ${remaining} نقطة فقط للوصول إلى ${target} وفتح كود الخصم.`,
    promoLabel: 'كود الخصم الحصري',
    shopLink: 'زيارة المتجر',
    controlsHint: 'باللمس أو الفأرة أو أسهم لوحة المفاتيح',
    shieldToast: 'درع الحماية! (5ث)',
    boostToast: '×2 سرعة ونقاط! (4ث)',
    blockedToast: 'صدّها الدرع!',
    hitToast: 'شائبة!',
    rewardUnlockedToast: 'تم فتح كود الخصم!',
    newBest: 'رقم قياسي جديد',
    scenes: ['الوادي الأخضر', 'غروب الذهب', 'قمة النقاء الملكي'],
    customizerTitle: 'إعدادات العلامة التجارية',
    customizerSub: 'عدّل بيانات العلامة التجارية، الصور، الألوان، وكود الخصم مباشرة.',
    fieldBrandEn: 'اسم العلامة (EN)',
    fieldBrandAr: 'اسم العلامة (AR)',
    fieldLogoUrl: 'رابط الشعار (اختياري)',
    fieldProductUrl: 'رابط صورة المنتج',
    fieldDiscountCode: 'كود الخصم',
    fieldTargetScore: 'نقاط الفوز بالخصم',
    fieldStoreUrl: 'رابط المتجر',
    fieldSkyTop: 'السماء (أعلى)',
    fieldSkyBottom: 'السماء (أسفل)',
    fieldHills: 'التلال',
    fieldCta: 'زر الشراء',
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
    shieldActiveLabel: 'Shield',
    boostActiveLabel: '2x Boost',
    title: 'Manuka Harvest',
    motivationalBanner: (target) => `Score ${target} points to unlock an exclusive discount!`,
    powerupsSummary: 'UMF 15 Jar activates a 5s Shield · Golden Drop triggers 4s 2x Score & Speed',
    start: 'Start Playing',
    replay: 'Play Again',
    resume: 'Resume',
    pauseTitle: 'Paused',
    pauseAria: 'Pause game',
    muteAria: 'Mute sound',
    unmuteAria: 'Unmute sound',
    customizeAria: 'Customize brand',
    copyCode: 'Copy Code',
    copied: 'Copied!',
    claimCta: 'Claim Discount & Shop Now',
    claimNow: 'Claim Discount Code',
    jarLegend: 'UMF 15 · 5s Shield',
    dropLegend: 'Drop · 4s 2x & Speed',
    spikeLegend: 'Spikes · Avoid',
    victoryTitle: 'Victory! Discount Unlocked',
    victoryMsg: (code) => `You hit the target score! Apply code ${code} at checkout to claim your exclusive reward.`,
    gameOverTitle: 'Round Complete',
    loseMsg: (target, remaining) =>
      `So close! Only ${remaining} more points to reach ${target} and unlock your discount code.`,
    promoLabel: 'Exclusive Discount Code',
    shopLink: 'Visit Store',
    controlsHint: 'Touch, mouse, or arrow keys to fly',
    shieldToast: 'Shield On! (5s)',
    boostToast: '2x Score & Speed! (4s)',
    blockedToast: 'Blocked!',
    hitToast: 'Spike!',
    rewardUnlockedToast: 'Discount Unlocked!',
    newBest: 'New Best Score',
    scenes: ['Green Valley', 'Golden Sunset', 'Royal Purity Peak'],
    customizerTitle: 'White-Label Brand Config',
    customizerSub: 'Edit brand name, logo/product URLs, theme colors, and discount rewards live.',
    fieldBrandEn: 'Brand Name (EN)',
    fieldBrandAr: 'Brand Name (AR)',
    fieldLogoUrl: 'Logo URL (Optional)',
    fieldProductUrl: 'Product Image URL',
    fieldDiscountCode: 'Discount Code',
    fieldTargetScore: 'Reward Target Score',
    fieldStoreUrl: 'Store URL',
    fieldSkyTop: 'Sky Top',
    fieldSkyBottom: 'Sky Bottom',
    fieldHills: 'Hills',
    fieldCta: 'CTA Button',
    saveBtn: 'Apply Changes',
    resetBtn: 'Reset Defaults',
    closeBtn: 'Close',
  },
};
