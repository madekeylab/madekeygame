import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { isColor } from "./colors.js";
import { normalizeBrand } from "./brands.js";

const here = path.dirname(fileURLToPath(import.meta.url));
export const DB_PATH = process.env.SWITCH_DB_PATH || path.join(here, "..", "data", "switches.json");

const TYPES = ["linear", "tactile", "clicky", "silent_linear", "silent_tactile"];
const COLOR_FIELDS = ["stem_color", "top_housing_color", "bottom_housing_color"];

/** 레코드 검증. 문제 목록을 돌려준다(빈 배열이면 정상). */
export function validateSwitch(sw) {
  const errors = [];
  if (!sw.id || !/^[a-z0-9-]+$/.test(sw.id)) errors.push("id는 소문자/숫자/하이픈만");
  if (!sw.name) errors.push("name 필수");
  if (!sw.brand) errors.push("brand 필수");
  if (sw.type && !TYPES.includes(sw.type)) errors.push(`type은 ${TYPES.join("|")} 중 하나`);
  for (const f of COLOR_FIELDS) {
    if (!isColor(sw[f])) errors.push(`${f} 값 '${sw[f]}'은(는) 표준 색상이 아님`);
  }
  return errors;
}

export function loadSwitches(file = DB_PATH) {
  const list = JSON.parse(fs.readFileSync(file, "utf8"));
  const ids = new Set();
  for (const sw of list) {
    const errors = validateSwitch(sw);
    if (ids.has(sw.id)) errors.push("id 중복");
    ids.add(sw.id);
    if (errors.length) throw new Error(`스위치 '${sw.id}' 오류: ${errors.join(", ")}`);
  }
  return list;
}

export function addSwitch(list, sw, file = DB_PATH) {
  const record = { ...sw, brand: normalizeBrand(sw.brand), verified: Boolean(sw.verified) };
  const errors = validateSwitch(record);
  if (list.some((s) => s.id === record.id)) errors.push("id 중복");
  if (errors.length) return { errors };
  list.push(record);
  fs.writeFileSync(file, JSON.stringify(list, null, 2) + "\n");
  return { record };
}
