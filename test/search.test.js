import { test } from "node:test";
import assert from "node:assert/strict";
import { searchSwitches } from "../src/search.js";
import { loadSwitches } from "../src/db.js";
import { normalizeBrand } from "../src/brands.js";
import { createApp } from "../src/server.js";

const switches = loadSwitches();

test("DB 시드 데이터가 검증을 통과한다", () => {
  assert.ok(switches.length > 0);
});

test("모든 조건이 맞으면 1위, 점수 1", () => {
  const [top] = searchSwitches(switches, {
    brand: "cherry", stem_color: "red", top_housing_color: "black", bottom_housing_color: "black",
  });
  assert.equal(top.switch.id, "cherry-mx-red");
  assert.equal(top.score, 1);
});

test("하우징으로 일반판과 RGB판을 구분한다", () => {
  const [top] = searchSwitches(switches, {
    brand: "Cherry", stem_color: "red", top_housing_color: "clear", bottom_housing_color: "clear",
  });
  assert.equal(top.switch.id, "cherry-mx-red-rgb");
});

test("브랜드를 모르면 색상만으로 검색한다", () => {
  const results = searchSwitches(switches, {
    brand: null, stem_color: "yellow", top_housing_color: "milky", bottom_housing_color: "milky",
  });
  assert.equal(results[0].switch.id, "gateron-milky-yellow");
  assert.equal(results[0].matched.brand, undefined);
});

test("비슷한 색은 부분 점수를 받는다 (clear를 smoky로 오인)", () => {
  const results = searchSwitches(switches, {
    stem_color: "black", top_housing_color: "clear", bottom_housing_color: "clear",
  });
  const ink = results.find((r) => r.switch.id === "gateron-ink-black-v2");
  assert.ok(ink, "유사 색상 후보가 포함되어야 함");
  assert.equal(ink.matched.top_housing_color, "similar");
});

test("조건이 없으면 빈 결과", () => {
  assert.deepEqual(searchSwitches(switches, {}), []);
});

test("브랜드 별칭 정규화", () => {
  assert.equal(normalizeBrand("게이트론"), "Gateron");
  assert.equal(normalizeBrand("CHERRY MX"), "Cherry");
  assert.equal(normalizeBrand("Durock"), "JWK");
  assert.equal(normalizeBrand("unknown"), null);
});

test("POST /api/identify: 분석 결과로 검색한다 (Claude 호출은 대체)", async () => {
  const fakeAnalyze = async (_b64, mediaType) => {
    assert.equal(mediaType, "image/jpeg");
    return {
      is_switch: true, brand: "Gateron", brand_evidence: "G logo", stem_color: "red",
      top_housing_color: "clear", bottom_housing_color: "black", confidence: "high", notes: "",
    };
  };
  const server = createApp({ switches, analyze: fakeAnalyze }).listen(0);
  try {
    const { port } = server.address();
    const res = await fetch(`http://localhost:${port}/api/identify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image: "data:image/jpeg;base64,AAAA" }),
    });
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.results[0].switch.id, "gateron-red");

    const bad = await fetch(`http://localhost:${port}/api/identify`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: "{}",
    });
    assert.equal(bad.status, 400);
  } finally {
    server.close();
  }
});
