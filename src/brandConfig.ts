export interface BrandConfig {
  brandName: {
    en: string;
    ar: string;
  };
  jarLabel: string;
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

export interface LiveBrandOverride {
  brandName?: string;
  jarLabel?: string;
  couponCode?: string;
  accentColor?: string;
  storeUrl?: string;
}

/**
 * Centralized White-Label Brand Configuration.
 * Edit these values directly to rebrand the entire game, honey jars, theme, and reward flow.
 */
export const BRAND_CONFIG: BrandConfig = {
  brandName: {
    en: 'Manuka Harvest',
    ar: 'Manuka Harvest',
  },
  jarLabel: 'UMF 15',
  logoUrl: '', // Optional brand logo URL (blended subtly onto the green hills)
  productImageUrl: 'https://placehold.co/200x250/FFD700/000000?text=Manuka+Honey',
  discountCode: 'HONEY15',
  targetScoreForReward: 150,
  storeUrl: 'https://example.com/?utm_source=manuka_game',
  themeColors: {
    skyTop: '#87CEEB',
    skyBottom: '#E0F7FA',
    hills: '#4CAF50',
    ctaButton: '#F59E0B',
  },
};

const STORAGE_KEY = 'manuka_harvest_whitelabel_v3';
const HEX_COLOR_RE = /^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export function sanitizeBrandText(value: unknown, maxLen = 32): string | null {
  if (typeof value !== 'string') return null;
  const cleaned = value.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  if (!cleaned) return null;
  return cleaned.slice(0, maxLen);
}

export function sanitizeJarLabel(value: unknown, maxLen = 12): string | null {
  return sanitizeBrandText(value, maxLen);
}

export function sanitizeCouponCode(value: unknown, maxLen = 20): string | null {
  if (typeof value !== 'string') return null;
  const cleaned = value
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .toUpperCase()
    .trim();
  if (!cleaned) return null;
  return cleaned.slice(0, maxLen);
}

export function sanitizeHexColor(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  const match = HEX_COLOR_RE.exec(trimmed);
  if (!match) return null;
  const raw = match[1];
  if (raw.length === 3) {
    return `#${raw[0]}${raw[0]}${raw[1]}${raw[1]}${raw[2]}${raw[2]}`.toUpperCase();
  }
  return `#${raw}`.toUpperCase();
}

export function sanitizeHttpUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function hexToRgba(hex: string, alpha: number): string {
  const safe = sanitizeHexColor(hex) || BRAND_CONFIG.themeColors.ctaButton;
  const r = parseInt(safe.slice(1, 3), 16);
  const g = parseInt(safe.slice(3, 5), 16);
  const b = parseInt(safe.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Returns dark or light ink for WCAG-friendly readability on any dynamic accent color.
 */
export function getReadableInk(hex: string): string {
  const safe = sanitizeHexColor(hex) || BRAND_CONFIG.themeColors.ctaButton;
  const r = parseInt(safe.slice(1, 3), 16);
  const g = parseInt(safe.slice(3, 5), 16);
  const b = parseInt(safe.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.56 ? '#140F08' : '#FFFFFF';
}

export function applyLiveBrandOverride(
  base: BrandConfig,
  override: LiveBrandOverride
): BrandConfig {
  const nextBrand = sanitizeBrandText(override.brandName, 32);
  const nextJar = sanitizeJarLabel(override.jarLabel, 12);
  const nextCoupon = sanitizeCouponCode(override.couponCode, 20);
  const nextColor = sanitizeHexColor(override.accentColor);
  const nextUrl = sanitizeHttpUrl(override.storeUrl);

  const validUrl = nextUrl && nextUrl.length > 0 ? nextUrl : null;

  if (!nextBrand && !nextJar && !nextCoupon && !nextColor && !validUrl) return base;

  return {
    ...base,
    brandName: nextBrand ? { en: nextBrand, ar: nextBrand } : base.brandName,
    jarLabel: nextJar ?? base.jarLabel,
    discountCode: nextCoupon ?? base.discountCode,
    storeUrl: validUrl ?? base.storeUrl,
    themeColors: nextColor
      ? { ...base.themeColors, ctaButton: nextColor }
      : base.themeColors,
  };
}

export function readUrlBrandOverride(): LiveBrandOverride {
  if (typeof window === 'undefined') return {};
  try {
    const params = new URLSearchParams(window.location.search);
    return {
      brandName: params.get('brand') ?? undefined,
      jarLabel: params.get('jarLabel') ?? undefined,
      couponCode: params.get('coupon') ?? undefined,
      accentColor: params.get('color') ?? undefined,
      storeUrl: params.get('url') ?? undefined,
    };
  } catch {
    return {};
  }
}

export function loadActiveBrandConfig(): BrandConfig {
  let base: BrandConfig = structuredClone(BRAND_CONFIG);
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<BrandConfig>;
      const safeLogo = sanitizeHttpUrl(p.logoUrl);
      const safeProduct = sanitizeHttpUrl(p.productImageUrl);
      const safeStore = sanitizeHttpUrl(p.storeUrl);

      base = {
        brandName: {
          en: sanitizeBrandText(p.brandName?.en, 32) || BRAND_CONFIG.brandName.en,
          ar: sanitizeBrandText(p.brandName?.ar, 32) || BRAND_CONFIG.brandName.ar,
        },
        jarLabel: sanitizeJarLabel(p.jarLabel, 12) || BRAND_CONFIG.jarLabel,
        logoUrl: safeLogo === null ? BRAND_CONFIG.logoUrl : safeLogo,
        productImageUrl: safeProduct || BRAND_CONFIG.productImageUrl,
        discountCode: sanitizeCouponCode(p.discountCode, 20) || BRAND_CONFIG.discountCode,
        targetScoreForReward:
          typeof p.targetScoreForReward === 'number' &&
          Number.isFinite(p.targetScoreForReward) &&
          p.targetScoreForReward >= 10
            ? Math.min(1000, Math.round(p.targetScoreForReward))
            : BRAND_CONFIG.targetScoreForReward,
        storeUrl: safeStore || BRAND_CONFIG.storeUrl,
        themeColors: {
          skyTop: sanitizeHexColor(p.themeColors?.skyTop) || BRAND_CONFIG.themeColors.skyTop,
          skyBottom:
            sanitizeHexColor(p.themeColors?.skyBottom) || BRAND_CONFIG.themeColors.skyBottom,
          hills: sanitizeHexColor(p.themeColors?.hills) || BRAND_CONFIG.themeColors.hills,
          ctaButton:
            sanitizeHexColor(p.themeColors?.ctaButton) || BRAND_CONFIG.themeColors.ctaButton,
        },
      };
    }
  } catch {
    // ignore storage errors
  }

  // URL query params (?brand=...&jarLabel=...&coupon=...&color=...&url=...) override defaults for live demos.
  return applyLiveBrandOverride(base, readUrlBrandOverride());
}

export function saveActiveBrandConfig(config: BrandConfig): void {
  try {
    const safeLogo = sanitizeHttpUrl(config.logoUrl);
    const safeProduct = sanitizeHttpUrl(config.productImageUrl);
    const safeStore = sanitizeHttpUrl(config.storeUrl);
    const sanitized: BrandConfig = {
      brandName: {
        en: sanitizeBrandText(config.brandName.en, 32) || BRAND_CONFIG.brandName.en,
        ar: sanitizeBrandText(config.brandName.ar, 32) || BRAND_CONFIG.brandName.ar,
      },
      jarLabel: sanitizeJarLabel(config.jarLabel, 12) || BRAND_CONFIG.jarLabel,
      logoUrl: safeLogo === null ? '' : safeLogo,
      productImageUrl: safeProduct || BRAND_CONFIG.productImageUrl,
      discountCode: sanitizeCouponCode(config.discountCode, 20) || BRAND_CONFIG.discountCode,
      targetScoreForReward:
        Number.isFinite(config.targetScoreForReward) && config.targetScoreForReward >= 10
          ? Math.min(1000, Math.round(config.targetScoreForReward))
          : BRAND_CONFIG.targetScoreForReward,
      storeUrl: safeStore || BRAND_CONFIG.storeUrl,
      themeColors: {
        skyTop: sanitizeHexColor(config.themeColors.skyTop) || BRAND_CONFIG.themeColors.skyTop,
        skyBottom:
          sanitizeHexColor(config.themeColors.skyBottom) || BRAND_CONFIG.themeColors.skyBottom,
        hills: sanitizeHexColor(config.themeColors.hills) || BRAND_CONFIG.themeColors.hills,
        ctaButton:
          sanitizeHexColor(config.themeColors.ctaButton) || BRAND_CONFIG.themeColors.ctaButton,
      },
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // ignore storage errors
  }
}
