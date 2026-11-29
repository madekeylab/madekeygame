import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import Anthropic from "@anthropic-ai/sdk";
import { loadSwitches, addSwitch } from "./db.js";
import { searchSwitches } from "./search.js";
import { analyzeSwitchPhoto } from "./analyze.js";
import { COLORS } from "./colors.js";
import { BRANDS } from "./brands.js";

const here = path.dirname(fileURLToPath(import.meta.url));

export function createApp({ switches = loadSwitches(), analyze = analyzeSwitchPhoto } = {}) {
  const app = express();
  app.use(express.json({ limit: "15mb" }));
  app.use(express.static(path.join(here, "..", "public")));

  app.get("/api/meta", (_req, res) => res.json({ colors: COLORS, brands: BRANDS }));

  app.get("/api/switches", (_req, res) => res.json(switches));

  // 색상/브랜드로 직접 검색
  app.get("/api/search", (req, res) => {
    const { brand, stem_color, top_housing_color, bottom_housing_color } = req.query;
    res.json({ results: searchSwitches(switches, { brand, stem_color, top_housing_color, bottom_housing_color }) });
  });

  // 사진 → 분석 → 검색
  app.post("/api/identify", async (req, res) => {
    const { image } = req.body ?? {};
    const m = /^data:(image\/[a-z]+);base64,(.+)$/s.exec(image ?? "");
    if (!m) return res.status(400).json({ error: "image는 data URL(base64) 형식이어야 합니다." });

    try {
      const analysis = await analyze(m[2], m[1]);
      const results = analysis.is_switch ? searchSwitches(switches, analysis) : [];
      res.json({ analysis, results });
    } catch (err) {
      console.error(err);
      if (err instanceof Anthropic.RateLimitError) {
        return res.status(429).json({ error: "요청이 많습니다. 잠시 후 다시 시도해 주세요." });
      }
      if (err instanceof Anthropic.AuthenticationError) {
        return res.status(500).json({ error: "서버의 Anthropic API 키 설정을 확인해 주세요." });
      }
      if (err instanceof Anthropic.APIError) {
        return res.status(502).json({ error: "이미지 분석 서비스 오류가 발생했습니다." });
      }
      res.status(500).json({ error: err.message });
    }
  });

  // 스위치 추가
  app.post("/api/switches", (req, res) => {
    const { record, errors } = addSwitch(switches, req.body ?? {});
    if (errors) return res.status(400).json({ errors });
    res.status(201).json(record);
  });

  return app;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 3000;
  createApp().listen(port, () => console.log(`스위치 검색 서비스: http://localhost:${port}`));
}
