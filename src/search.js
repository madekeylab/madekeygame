import { colorSimilarity } from "./colors.js";
import { normalizeBrand } from "./brands.js";

// 가중치: 스템 색은 스위치를 가장 잘 구분하고, 브랜드는 각인이 보이면 결정적이다.
export const WEIGHTS = { brand: 3, stem_color: 3, top_housing_color: 2, bottom_housing_color: 2 };

/**
 * 조건과 스위치 목록을 받아 점수순 후보를 돌려준다.
 * 조건에서 비어 있는 항목(모르는 값)은 점수 계산에서 빠진다.
 *
 * @param {object[]} switches DB 레코드
 * @param {{brand?:string|null, stem_color?:string|null, top_housing_color?:string|null, bottom_housing_color?:string|null}} query
 * @param {{limit?:number, minScore?:number}} [opts]
 */
export function searchSwitches(switches, query, { limit = 10, minScore = 0.4 } = {}) {
  const brand = normalizeBrand(query.brand);
  const fields = ["stem_color", "top_housing_color", "bottom_housing_color"];

  let maxScore = 0;
  if (brand) maxScore += WEIGHTS.brand;
  for (const f of fields) if (query[f]) maxScore += WEIGHTS[f];
  if (maxScore === 0) return [];

  const results = switches.map((sw) => {
    let score = 0;
    const matched = {};
    if (brand) {
      const hit = sw.brand.toLowerCase() === brand.toLowerCase() ? 1 : 0;
      score += hit * WEIGHTS.brand;
      matched.brand = hit === 1 ? "exact" : "none";
    }
    for (const f of fields) {
      if (!query[f]) continue;
      const sim = colorSimilarity(query[f], sw[f]);
      score += sim * WEIGHTS[f];
      matched[f] = sim === 1 ? "exact" : sim > 0 ? "similar" : "none";
    }
    return { switch: sw, score: Math.round((score / maxScore) * 100) / 100, matched };
  });

  return results
    .filter((r) => r.score >= minScore)
    .sort((a, b) => b.score - a.score || a.switch.name.localeCompare(b.switch.name))
    .slice(0, limit);
}
