import Anthropic from "@anthropic-ai/sdk";
import { COLORS, COLOR_KEYS } from "./colors.js";
import { BRANDS } from "./brands.js";

export const MODEL = process.env.SWITCH_MODEL || "claude-opus-5-5";
const MEDIA_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const colorOrNull = { anyOf: [{ type: "string", enum: COLOR_KEYS }, { type: "null" }] };

const SCHEMA = {
  type: "object",
  properties: {
    is_switch: { type: "boolean" },
    brand: { anyOf: [{ type: "string" }, { type: "null" }] },
    brand_evidence: { type: "string" },
    stem_color: colorOrNull,
    top_housing_color: colorOrNull,
    bottom_housing_color: colorOrNull,
    confidence: { type: "string", enum: ["high", "medium", "low"] },
    notes: { type: "string" },
  },
  required: [
    "is_switch", "brand", "brand_evidence", "stem_color",
    "top_housing_color", "bottom_housing_color", "confidence", "notes",
  ],
  additionalProperties: false,
};

const SYSTEM = `You identify mechanical keyboard switches from photos.
Report what is visible in the photo; the result is used to search a switch database.

Colors - use exactly one of these keys for each part, or null if that part is not visible:
${Object.entries(COLORS).map(([k, v]) => `- ${k}: ${v}`).join("\n")}

Parts:
- stem_color: the cross-shaped (+) stem that the keycap mounts on.
- top_housing_color: the upper shell around the stem (where logos are usually molded).
- bottom_housing_color: the lower shell with the metal pins.
Distinguish transparent housings carefully: "clear" (see-through, colorless), "smoky" (see-through but tinted gray/black), "milky" (translucent white, frosted). A see-through housing tinted with a color (e.g. pink) gets that color.

Brand: read any logo or text molded on the top housing (e.g. CHERRY, a stylized G for Gateron, Kailh, Akko, JWK/Durock, TTC). Known brands: ${BRANDS.join(", ")}. Use null when no logo is legible - never guess a brand from colors alone. Put what you saw in brand_evidence.

If the photo is not a keyboard switch, set is_switch to false and the colors and brand to null. Write notes in Korean, one or two short sentences (e.g. what was hard to see, or a tip for a better photo).`;

let client;
function getClient() {
  client ??= new Anthropic();
  return client;
}

/**
 * 스위치 사진을 분석해 브랜드/색상을 추출한다.
 * @param {string} base64 이미지 base64 (data: 접두사 없이)
 * @param {string} mediaType image/jpeg 등
 */
export async function analyzeSwitchPhoto(base64, mediaType, { anthropic = getClient() } = {}) {
  if (!MEDIA_TYPES.includes(mediaType)) {
    throw new Error(`지원하지 않는 이미지 형식: ${mediaType}`);
  }

  const response = await anthropic.beta.messages.create({
    model: MODEL,
    max_tokens: 4096,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: {
      effort: "medium",
      format: { type: "json_schema", schema: SCHEMA },
    },
    system: SYSTEM,
    messages: [
      {
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: mediaType, data: base64 } },
          { type: "text", text: "이 스위치를 분석해 주세요." },
        ],
      },
    ],
  });

  if (response.stop_reason === "refusal") {
    throw new Error("이미지 분석이 거절되었습니다. 다른 사진으로 시도해 주세요.");
  }
  if (response.stop_reason === "max_tokens") {
    throw new Error("분석 응답이 잘렸습니다. 다시 시도해 주세요.");
  }

  const text = response.content
    .filter((b) => b.type === "text")
    .map((b) => b.text)
    .join("");
  return JSON.parse(text);
}
