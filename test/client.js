// 知华科技 · https://www.zhuatech.cn/ · 微信 zhuatech / zhuatech2
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { randomBytes } from "node:crypto";
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const env = parseEnv(readFileSync(process.env.REFER_TEST_ENV, "utf8"));
assert.equal(env.WEB_PORT, "18585", "只在独立验收环境运行");
export const base = "http://127.0.0.1:" + env.WEB_PORT;
export const password = randomBytes(16).toString("hex");
export let count = 0;
export function client() {
  let cookie = "";
  return async (path, body, expected = 200, extra = {}) => {
    const r = await fetch(base + "/api/" + path, {
      headers: {
        cookie,
        "content-type": "application/json",
        "X-Refer": "1",
        ...extra,
      },
      method: body ? "POST" : "GET",
      body: body ? JSON.stringify(body) : undefined,
    });
    const v = await r.json().catch(() => null);
    const next = r.headers.get("set-cookie");
    if (next) cookie = next.split(";")[0];
    count++;
    assert(
      [expected].flat().includes(r.status),
      path + " expected " + expected + " got " + r.status + " " + v?.error,
    );
    return r.ok ? v : r.status;
  };
}
