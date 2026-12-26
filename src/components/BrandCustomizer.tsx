import { FormEvent, useState } from 'react';
import { X } from 'lucide-react';
import {
  BRAND_CONFIG,
  BrandConfig,
  getReadableInk,
  sanitizeBrandText,
  sanitizeCouponCode,
  sanitizeHexColor,
  sanitizeHttpUrl,
  sanitizeJarLabel,
} from '../brandConfig';
import { LocalizedTexts } from '../data/manukaData';

interface BrandCustomizerProps {
  t: LocalizedTexts;
  config: BrandConfig;
  onSave: (next: BrandConfig) => void;
  onClose: () => void;
}

export function BrandCustomizer({ t, config, onSave, onClose }: BrandCustomizerProps) {
  const [brandEn, setBrandEn] = useState(config.brandName.en);
  const [brandAr, setBrandAr] = useState(config.brandName.ar);
  const [jarLabel, setJarLabel] = useState(config.jarLabel);
  const [logoUrl, setLogoUrl] = useState(config.logoUrl);
  const [productImageUrl, setProductImageUrl] = useState(config.productImageUrl);
  const [discountCode, setDiscountCode] = useState(config.discountCode);
  const [targetScore, setTargetScore] = useState(String(config.targetScoreForReward));
  const [storeUrl, setStoreUrl] = useState(config.storeUrl);
  const [skyTop, setSkyTop] = useState(config.themeColors.skyTop);
  const [skyBottom, setSkyBottom] = useState(config.themeColors.skyBottom);
  const [hills, setHills] = useState(config.themeColors.hills);
  const [ctaButton, setCtaButton] = useState(config.themeColors.ctaButton);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsedScore = parseInt(targetScore, 10);
    const safeLogo = sanitizeHttpUrl(logoUrl);
    const safeProduct = sanitizeHttpUrl(productImageUrl);
    const safeStore = sanitizeHttpUrl(storeUrl);

    onSave({
      brandName: {
        en: sanitizeBrandText(brandEn, 32) || BRAND_CONFIG.brandName.en,
        ar: sanitizeBrandText(brandAr, 32) || BRAND_CONFIG.brandName.ar,
      },
      jarLabel: sanitizeJarLabel(jarLabel, 12) || BRAND_CONFIG.jarLabel,
      logoUrl: safeLogo === null ? '' : safeLogo,
      productImageUrl: safeProduct || BRAND_CONFIG.productImageUrl,
      discountCode: sanitizeCouponCode(discountCode, 20) || BRAND_CONFIG.discountCode,
      targetScoreForReward:
        Number.isFinite(parsedScore) && parsedScore >= 10
          ? Math.min(1000, parsedScore)
          : BRAND_CONFIG.targetScoreForReward,
      storeUrl: safeStore || BRAND_CONFIG.storeUrl,
      themeColors: {
        skyTop: sanitizeHexColor(skyTop) || BRAND_CONFIG.themeColors.skyTop,
        skyBottom: sanitizeHexColor(skyBottom) || BRAND_CONFIG.themeColors.skyBottom,
        hills: sanitizeHexColor(hills) || BRAND_CONFIG.themeColors.hills,
        ctaButton: sanitizeHexColor(ctaButton) || BRAND_CONFIG.themeColors.ctaButton,
      },
    });
    onClose();
  };

  const handleReset = () => {
    setBrandEn(BRAND_CONFIG.brandName.en);
    setBrandAr(BRAND_CONFIG.brandName.ar);
    setJarLabel(BRAND_CONFIG.jarLabel);
    setLogoUrl(BRAND_CONFIG.logoUrl);
    setProductImageUrl(BRAND_CONFIG.productImageUrl);
    setDiscountCode(BRAND_CONFIG.discountCode);
    setTargetScore(String(BRAND_CONFIG.targetScoreForReward));
    setStoreUrl(BRAND_CONFIG.storeUrl);
    setSkyTop(BRAND_CONFIG.themeColors.skyTop);
    setSkyBottom(BRAND_CONFIG.themeColors.skyBottom);
    setHills(BRAND_CONFIG.themeColors.hills);
    setCtaButton(BRAND_CONFIG.themeColors.ctaButton);
  };

  return (
    <div
      className="fixed inset-0 z-40 bg-[#0d0a07]/82 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="customizer-title"
    >
      <div className="w-full max-w-lg rounded-2xl bg-[#1c1712] border border-[rgba(242,212,128,0.3)] shadow-[0_24px_64px_rgba(0,0,0,0.68)] p-6 text-start select-text my-auto">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h2 id="customizer-title" className="text-lg font-semibold text-[#f7f1e5]">
              {t.customizerTitle}
            </h2>
            <p className="text-xs text-[#b8aa96] mt-1 leading-relaxed">
              {t.customizerSub}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeBtn}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#b8aa96] hover:text-[#f7f1e5] hover:bg-[#2a221b] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#d6c8b2] mb-1" htmlFor="wl-brand-en">
                {t.fieldBrandEn}
              </label>
              <input
                id="wl-brand-en"
                type="text"
                maxLength={32}
                value={brandEn}
                onChange={(e) => setBrandEn(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#120e0a] border border-[rgba(242,212,128,0.22)] text-sm text-[#f7f1e5] focus:outline-none focus:border-[#f2d480]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#d6c8b2] mb-1" htmlFor="wl-brand-ar">
                {t.fieldBrandAr}
              </label>
              <input
                id="wl-brand-ar"
                type="text"
                maxLength={32}
                value={brandAr}
                onChange={(e) => setBrandAr(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#120e0a] border border-[rgba(242,212,128,0.22)] text-sm text-[#f7f1e5] focus:outline-none focus:border-[#f2d480]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-[#d6c8b2] mb-1" htmlFor="wl-jar-label">
                {t.fieldJarLabel}
              </label>
              <input
                id="wl-jar-label"
                type="text"
                maxLength={12}
                value={jarLabel}
                onChange={(e) => setJarLabel(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#120e0a] border border-[rgba(242,212,128,0.22)] text-sm text-[#f7f1e5] focus:outline-none focus:border-[#f2d480]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#d6c8b2] mb-1" htmlFor="wl-code">
                {t.fieldDiscountCode}
              </label>
              <input
                id="wl-code"
                type="text"
                maxLength={20}
                value={discountCode}
                onChange={(e) => setDiscountCode(e.target.value.toUpperCase())}
                className="w-full px-3 py-2 rounded-lg bg-[#120e0a] border border-[rgba(242,212,128,0.22)] text-sm text-[#f2d480] font-semibold tracking-wider focus:outline-none focus:border-[#f2d480]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#d6c8b2] mb-1" htmlFor="wl-target">
                {t.fieldTargetScore}
              </label>
              <input
                id="wl-target"
                type="number"
                min={10}
                max={1000}
                step={10}
                value={targetScore}
                onChange={(e) => setTargetScore(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#120e0a] border border-[rgba(242,212,128,0.22)] text-sm text-[#f7f1e5] tabular-nums focus:outline-none focus:border-[#f2d480]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#d6c8b2] mb-1" htmlFor="wl-product-url">
              {t.fieldProductUrl}
            </label>
            <input
              id="wl-product-url"
              type="url"
              dir="ltr"
              value={productImageUrl}
              onChange={(e) => setProductImageUrl(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#120e0a] border border-[rgba(242,212,128,0.22)] text-xs text-[#f7f1e5] focus:outline-none focus:border-[#f2d480]"
            />
          </div>

          <div>
            <label className="block text-xs text-[#d6c8b2] mb-1" htmlFor="wl-logo-url">
              {t.fieldLogoUrl}
            </label>
            <input
              id="wl-logo-url"
              type="url"
              dir="ltr"
              placeholder="https://..."
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#120e0a] border border-[rgba(242,212,128,0.22)] text-xs text-[#f7f1e5] focus:outline-none focus:border-[#f2d480]"
            />
          </div>

          <div>
            <label className="block text-xs text-[#d6c8b2] mb-1" htmlFor="wl-store-url">
              {t.fieldStoreUrl}
            </label>
            <input
              id="wl-store-url"
              type="url"
              dir="ltr"
              value={storeUrl}
              onChange={(e) => setStoreUrl(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#120e0a] border border-[rgba(242,212,128,0.22)] text-xs text-[#f7f1e5] focus:outline-none focus:border-[#f2d480]"
            />
          </div>

          <div className="grid grid-cols-4 gap-2 pt-1">
            {[
              { id: 'c-sky-top', label: t.fieldSkyTop, val: skyTop, set: setSkyTop },
              { id: 'c-sky-bot', label: t.fieldSkyBottom, val: skyBottom, set: setSkyBottom },
              { id: 'c-hills', label: t.fieldHills, val: hills, set: setHills },
              { id: 'c-cta', label: t.fieldCta, val: ctaButton, set: setCtaButton },
            ].map((c) => (
              <label key={c.id} className="flex flex-col gap-1 text-[11px] text-[#d6c8b2]">
                <span className="truncate">{c.label}</span>
                <input
                  type="color"
                  value={c.val}
                  onChange={(e) => c.set(e.target.value)}
                  className="w-full h-8 rounded cursor-pointer bg-transparent border border-[rgba(242,212,128,0.25)]"
                />
              </label>
            ))}
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              className="flex-1 py-2.5 px-4 rounded-xl text-sm font-bold transition-all hover:brightness-105 cursor-pointer"
              style={{ backgroundColor: ctaButton, color: getReadableInk(ctaButton) }}
            >
              {t.saveBtn}
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="py-2.5 px-4 rounded-xl border border-[rgba(242,212,128,0.28)] text-[#d6c8b2] hover:text-[#f7f1e5] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              {t.resetBtn}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
