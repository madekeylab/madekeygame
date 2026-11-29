// 스위치 색상 표준 어휘.
// DB와 이미지 분석 결과 모두 이 값만 사용하므로, 검색 시 문자열이 정확히 비교된다.
// 사진에서는 비슷한 색을 헷갈리기 쉬우므로 SIMILAR 그룹으로 부분 점수를 준다.

export const COLORS = {
  black: "검정",
  white: "흰색",
  milky: "우유빛(반투명 흰색)",
  clear: "투명",
  smoky: "스모키(투명 회색/검정)",
  gray: "회색",
  silver: "은색",
  cream: "크림/아이보리",
  beige: "베이지",
  brown: "갈색",
  red: "빨강",
  pink: "분홍",
  orange: "주황",
  yellow: "노랑",
  gold: "금색",
  green: "초록",
  mint: "민트",
  teal: "청록",
  blue: "파랑",
  navy: "남색",
  purple: "보라",
  lavender: "연보라",
};

export const COLOR_KEYS = Object.keys(COLORS);

// 서로 혼동되기 쉬운 색 그룹. 같은 그룹이면 "유사" 판정.
const SIMILAR_GROUPS = [
  ["white", "milky", "cream", "beige"],
  ["clear", "milky", "smoky"],
  ["black", "smoky", "gray"],
  ["gray", "silver"],
  ["cream", "beige", "yellow"],
  ["yellow", "gold", "orange"],
  ["red", "pink", "orange"],
  ["pink", "lavender", "purple"],
  ["purple", "navy", "blue"],
  ["blue", "teal", "navy"],
  ["green", "mint", "teal"],
  ["brown", "orange", "beige"],
];

/** 두 색의 일치도: 1 = 같음, 0.5 = 유사, 0 = 다름 */
export function colorSimilarity(a, b) {
  if (!a || !b) return 0;
  if (a === b) return 1;
  return SIMILAR_GROUPS.some((g) => g.includes(a) && g.includes(b)) ? 0.5 : 0;
}

export function isColor(value) {
  return COLOR_KEYS.includes(value);
}
