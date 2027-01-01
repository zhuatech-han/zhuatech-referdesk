// 知华科技 · https://www.zhuatech.cn/ · 微信 zhuatech / zhuatech2
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import jsQR from "jsqr";
import { base, env, password, wait } from "./client.js";
const browser = await chromium.launch({
  channel: process.env.CHANNEL || "msedge",
});
const errors = [],
  screens = new Set();
const widths = [1440, 1366, 721, 720, 421, 420, 390, 360, 320];
const page = async (path, w) => {
  const p = await browser.newPage({
    locale: "zh-CN",
    timezoneId: "Asia/Shanghai",
    viewport: { width: w, height: 844 },
  });
  p.setDefaultTimeout(7500);
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(path);
  return p;
};
const button = (p, name) =>
  p.getByRole("button", { name, exact: true }).first();
const click = (p, name) => button(p, name).click();
const seen = (p, t) => p.getByText(t, { exact: true }).first().waitFor();
const size = (p, width) =>
  p.setViewportSize({
    width,
    height: { 1440: 900, 1366: 768, 360: 800, 320: 720 }[width] || 844,
  });
mkdirSync("review/screens", { recursive: true });
const snap = async (p, n) => {
  await p.evaluate(() => document.fonts.ready);
  await p.mouse.move(0, 0);
  await wait(150);
  const dims = await p.evaluate(() => [
    document.documentElement.scrollWidth,
    innerWidth,
  ]);
  assert.equal(...dims, n);
  await p.screenshot({ path: "review/screens/" + n + ".png" });
  screens.add(n);
};
const menu = async (p, k) => {
  if (p.viewportSize().width <= 720) await click(p, "导航菜单");
  await p.locator('[data-menu="' + k + '"]').click();
  await p.locator(".results[aria-busy=false]").waitFor();
};
const flow = async () => {
  const p = await page(base + "/admin.html", 1440);
  await button(p, "登录").waitFor();
  await snap(p, "login");
  await p.getByLabel("员工账号").fill("admin");
  await p.getByLabel("密码").fill(env.ADMIN_PASSWORD);
  await click(p, "登录");
  await p.locator(".desktop-record-table tbody tr").first().waitFor();
  for (const w of widths) {
    await size(p, w);
    assert.equal(await p.locator(".mobile-record-list").isVisible(), w <= 720);
    await snap(p, "list-" + w);
    await click(p, "查看");
    await p.locator("dialog.record-drawer[open]").waitFor();
    assert.match(await p.locator("dialog[open]").innerText(), /花园午后/);
    await snap(p, "detail-" + w);
    await click(p.locator(".record-drawer"), "核验达标");
    await p.locator(".editor[open] input").first().waitFor();
    await snap(p, "verify-" + w);
    await p.keyboard.press("Escape");
    await p.locator("dialog.editor").first().waitFor({ state: "hidden" });
    await click(p, "关闭详情");
    await p.locator(".record-drawer").waitFor({ state: "detached" });
  }
  console.log("List, drawer and verification form checked:", widths);
  await click(p, "下一页");
  await seen(p, "2 / 2");
  await p.getByLabel("关键词").fill("春茶");
  await p.getByLabel("关键词").press("Enter");
  await seen(p, "1 / 1");
  await snap(p, "filter");
  await click(p, "重置");
  await seen(p, "1 / 2");
  await size(p, 1440);
  await p.route(
    "**/api/records?*",
    (r) => r.fulfill({ status: 503, body: "" }),
    { times: 1 },
  );
  await click(p, "刷新");
  await button(p, "重试").waitFor();
  await snap(p, "retry");
  await click(p, "重试");
  await seen(p, "1 / 2");
  await menu(p, "campaigns");
  await snap(p, "campaigns");
  await click(p, "新建活动");
  const dialog = p.locator(".editor[open]");
  for (const [label, value] of Object.entries({
    活动名称: "冬日手冲 · 好友同行",
    达标条件: "好友到店单笔消费满 58 元",
    邀请礼: "耶加雪菲挂耳咖啡两包",
    总名额: "12",
    每人上限: "13",
  }))
    await dialog.getByLabel(label).fill(value);
  await click(p, "保存");
  await seen(p, "每人上限不能超过总名额");
  await dialog.getByLabel("每人上限").fill("2");
  await snap(p, "create");
  await size(p, 390);
  await snap(p, "create-phone");
  await click(p, "保存");
  await seen(p, "新建活动成功");
  await wait(5000);
  const register = async (q, phone) => {
    await click(q, "注册账号");
    await q.getByLabel("手机号", { exact: true }).fill(phone);
    await q.getByLabel("密码").fill(password);
    await q.getByRole("checkbox").check();
    await click(q, "注册并登录");
    await button(q, "退出").waitFor();
  };
  const a = await page(base, 390);
  await button(a, "登录").waitFor();
  await snap(a, "guest-login");
  await register(a, "13900009001");
  await button(a, "生成邀请链接").waitFor();
  for (const w of widths) {
    await size(a, w);
    await snap(a, "activities-" + w);
  }
  await size(a, 390);
  await click(a, "生成邀请链接");
  await a.locator("canvas").waitFor();
  await a.waitForFunction(
    () => document.querySelector("canvas")?.width === 224,
  );
  const url = await a.getByLabel("邀请链接").inputValue();
  const rgba = await a
    .locator("canvas")
    .evaluate((c) =>
      Array.from(c.getContext("2d").getImageData(0, 0, 224, 224).data),
    );
  assert.equal(jsQR(new Uint8ClampedArray(rgba), 224, 224)?.data, url);
  assert.match(url, /#invite=[0-9A-F]{32}$/);
  await snap(a, "share");
  await a.reload();
  await button(a, "查看邀请二维码").waitFor();
  const b = await page(url, 360);
  await button(b, "注册账号").waitFor();
  await snap(b, "landing");
  await register(b, "13900009002");
  await snap(b, "accept");
  await button(b, "确认接受并登记").dblclick();
  const voucher = (q) => q.locator(".voucher strong").first().innerText();
  const visit = await voucher(b);
  await snap(b, "pass");
  assert.equal(await b.locator(".voucher").count(), 1);
  await click(a, "参与记录");
  await seen(a, "待核验");
  assert(!(await a.locator("body").innerText()).includes(visit));
  await menu(p, "relations");
  await click(p, "查看");
  await click(p.locator(".record-drawer"), "核验达标");
  const confirm = async (expected) => {
    await click(p, "确认");
    await seen(p, expected + "成功");
  };
  await dialog.getByLabel("到店码").fill("0000000000");
  await dialog.getByLabel("消费凭证").fill("W-228");
  await click(p, "确认");
  await seen(p, "到店码不匹配");
  assert.equal(await dialog.getByLabel("消费凭证").inputValue(), "W-228");
  await dialog.getByLabel("到店码").fill(visit);
  await confirm("核验达标");
  await size(p, 1440);
  await click(p, "发放奖励");
  await snap(p, "issue");
  await confirm("发放奖励");
  await click(a, "刷新");
  const gift = await voucher(a);
  await snap(a, "gift");
  await click(p, "核销奖励");
  await snap(p, "redeem");
  await dialog.getByLabel("领奖码").fill(gift);
  await confirm("核销奖励");
  await click(a, "刷新");
  await seen(a, "已核销");
  await snap(a, "used");
  await click(p, "查看");
  await snap(p, "completed");
  await click(p, "关闭详情");
  for (const k of ["stats", "accounts", "roles", "audit"]) {
    await menu(p, k);
    await snap(p, k);
    if (k === "stats") {
      await size(p, 360);
      await snap(p, "stats-phone");
      await size(p, 1440);
    }
  }
  await click(p, "退出");
  await button(p, "登录").waitFor();
  assert.equal(await p.locator(".workspace").count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    "QR decoded; real register, join, verify, issue, redeem, status, retry, paging and logout passed",
  );
  console.log(browser.version(), screens.size, "screens, no page errors");
};
try {
  await flow();
} finally {
  await browser.close();
}
