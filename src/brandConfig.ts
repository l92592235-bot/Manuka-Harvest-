export interface BrandConfig {
  brandName: {
    en: string;
    ar: string;
  };
  logoUrl: string;
  productImageUrl: string;
  discountCode: string;
  targetScoreForReward: number;
  storeUrl: string;
  themeColors: {
    skyTop: string;
    skyBottom: string;
    hills: string;
    ctaButton: string;
  };
}

/**
 * Centralized White-Label Brand Configuration.
 * Edit these values directly to rebrand the entire game, assets, theme, and reward flow.
 */
export const BRAND_CONFIG: BrandConfig = {
  brandName: {
    en: 'Green Valley',
    ar: 'الوادي الأخضر',
  },
  logoUrl: '', // Optional brand logo URL (blended subtly onto the green hills)
  productImageUrl: 'https://placehold.co/200x250/FFD700/000000?text=Manuka+Honey',
  discountCode: 'HONEY15',
  targetScoreForReward: 150,
  storeUrl: 'https://example.com/?utm_source=manuka_game',
  themeColors: {
    skyTop: '#87CEEB',
    skyBottom: '#E0F7FA',
    hills: '#4CAF50',
    ctaButton: '#FF9800',
  },
};

const STORAGE_KEY = 'manuka_harvest_whitelabel_v2';

export function loadActiveBrandConfig(): BrandConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(BRAND_CONFIG);
    const p = JSON.parse(raw) as Partial<BrandConfig>;
    return {
      brandName: {
        en: (p.brandName?.en || BRAND_CONFIG.brandName.en).slice(0, 32),
        ar: (p.brandName?.ar || BRAND_CONFIG.brandName.ar).slice(0, 32),
      },
      logoUrl: typeof p.logoUrl === 'string' ? p.logoUrl.trim() : BRAND_CONFIG.logoUrl,
      productImageUrl:
        typeof p.productImageUrl === 'string' && p.productImageUrl.trim()
          ? p.productImageUrl.trim()
          : BRAND_CONFIG.productImageUrl,
      discountCode: (p.discountCode || BRAND_CONFIG.discountCode).toUpperCase().slice(0, 20),
      targetScoreForReward:
        typeof p.targetScoreForReward === 'number' &&
        Number.isFinite(p.targetScoreForReward) &&
        p.targetScoreForReward >= 10
          ? Math.min(1000, Math.round(p.targetScoreForReward))
          : BRAND_CONFIG.targetScoreForReward,
      storeUrl:
        typeof p.storeUrl === 'string' && p.storeUrl.trim()
          ? p.storeUrl.trim()
          : BRAND_CONFIG.storeUrl,
      themeColors: {
        skyTop: p.themeColors?.skyTop || BRAND_CONFIG.themeColors.skyTop,
        skyBottom: p.themeColors?.skyBottom || BRAND_CONFIG.themeColors.skyBottom,
        hills: p.themeColors?.hills || BRAND_CONFIG.themeColors.hills,
        ctaButton: p.themeColors?.ctaButton || BRAND_CONFIG.themeColors.ctaButton,
      },
    };
  } catch {
    return structuredClone(BRAND_CONFIG);
  }
}

export function saveActiveBrandConfig(config: BrandConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore storage errors
  }
}
