// 브랜드 표기 정규화. 하우징 각인/로고는 표기가 제각각이라 별칭으로 통일한다.
const BRAND_ALIASES = {
  Cherry: ["cherry", "cherry mx", "체리"],
  Gateron: ["gateron", "게이트론", "g"],
  Kailh: ["kailh", "kaihua", "카일", "카일h"],
  Akko: ["akko", "아코"],
  Outemu: ["outemu", "오테뮤"],
  JWK: ["jwk", "jwick", "durock", "듀록"],
  TTC: ["ttc", "티티씨"],
  KTT: ["ktt"],
  NovelKeys: ["novelkeys", "nk", "nk_", "노벨키"],
  Zeal: ["zeal", "zealpc", "zealios"],
  HMX: ["hmx"],
  Tecsee: ["tecsee"],
  Everglide: ["everglide"],
  Huano: ["huano"],
  Leobog: ["leobog"],
};

export const BRANDS = Object.keys(BRAND_ALIASES);

/** 자유 입력 브랜드명을 표준 브랜드명으로. 모르면 원문을 그대로 돌려준다. */
export function normalizeBrand(raw) {
  if (!raw) return null;
  const s = String(raw).trim().toLowerCase().replace(/[\s_-]+/g, " ");
  if (!s || s === "unknown") return null;
  for (const [brand, aliases] of Object.entries(BRAND_ALIASES)) {
    if (brand.toLowerCase() === s || aliases.includes(s)) return brand;
  }
  return String(raw).trim();
}
