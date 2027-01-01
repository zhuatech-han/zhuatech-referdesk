// 知华科技 · https://www.zhuatech.cn/ · 微信 zhuatech / zhuatech2
import assert from "node:assert/strict";
import { env, client, password, count, wait } from "./client.js";
const admin = client(),
  staff = client(),
  anon = client();
const records = "records?kind=relations";
const auth = { login: "admin", password: env.ADMIN_PASSWORD };
await anon(records, null, 401);
await anon("login", auth, 403, { "X-Refer": "" });
await anon("login", auth, 403, { "Sec-Fetch-Site": "cross-site" });
await admin("login", auth);
const employee = {
  kind: "accounts",
  key: "counter",
  title: "前台核验",
  org: 1,
  role: 2,
  password,
  enabled: true,
};
await admin("directory", employee);
await staff("login", { login: "counter", password });
await staff("directory", null, 403);
await staff("records?kind=stats", null, 403);
const now = Date.now();
const config = {
  title: "春茶品鉴 · 同行礼",
  gift: "白瓷品茗杯",
  rule: "好友到店单笔消费满 88 元",
  starts: now - 60000,
  ends: now + 86400000 * 30,
  quota: 1,
  personal: 1,
};
await staff("campaign", config, 403);
await admin("campaign", { ...config, personal: 2 }, 400);
await admin("campaign", { ...config, ends: now - 5000 }, 409);
const { id } = await admin("campaign", config);
const customers = [];
for (let i = 0; i < 6; i++) {
  const c = client();
  const data = {
    phone: "1390000100" + i,
    register: true,
    consent: true,
    password,
  };
  if (!i) await c("customer", { ...data, consent: false }, 400);
  await c("customer", data);
  customers.push(c);
}
const [a, b, ...guests] = customers;
await a(records, null, 401);
await a("directory", null, 401);
const share = async (c, k = id) => (await c("link/" + k, {})).token;
const t = await share(a),
  u = await share(b);
assert.equal(await share(a), t);
const pub = await anon("center?token=" + t);
assert.deepEqual(Object.keys(pub), ["invite"]);
assert(!/tail|inviter|phone|pwd|token|voucher/.test(JSON.stringify(pub)));
await anon("center?token=invalid", null, 400);
await anon("join", { token: t }, 401);
await a("join", { token: t }, 409);
await b("join", { token: t }, 409);
const race = await Promise.all(
  [t, u, t, u].map((token) => guests[0]("join", { token }, [200, 409])),
);
const win = race.findIndex((r) => r.id);
assert.equal(race.filter((r) => r.id).length, 1);
const owner = win % 2 ? b : a,
  other = owner === a ? b : a,
  chosen = win % 2 ? u : t;
const ids = [race[win].id];
await guests[0]("link/" + id, {}, 409);
await guests[0]("join", { token: chosen }, 409);
for (const c of guests.slice(1))
  ids.push((await c("join", { token: chosen })).id);
console.log(
  "4-way attribution: 1 winner. Self, duplicate, chain, missing auth, public privacy passed",
);
const mine = async (c, r) =>
  (await c("center")).records.find((v) => v.id === r);
const act = (c, op, id, extra = {}, status = 200) =>
  c("action", { op, id, ...extra }, status);
const [first] = ids;
await act(admin, "issue", first, {}, 409);
await act(admin, "verify", first, { code: "bad", note: "abc" }, 409);
await act(admin, "pause", id);
await act(admin, "verify", first, {}, 409);
await a("link/" + id, {}, 409);
assert.equal((await mine(guests[0], first)).voucher, null);
await act(admin, "resume", id);
const visit = [];
for (const [i, r] of ids.entries()) {
  const code = (await mine(guests[i], r)).voucher;
  visit.push(code);
  assert.equal((await mine(owner, r)).voucher, null);
  if (i === 1) await act(staff, "verify", r, { code, note: "T-100" }, 409);
  await act(staff, "verify", r, { code, note: "T-10" + i });
}
assert.equal((await other("center")).records.length, 0);
const ctrl = JSON.stringify(await staff(records));
assert(
  !/token|phone|pwd|code|voucher/.test(ctrl) &&
    !visit.some((v) => ctrl.includes(v)),
);
await act(staff, "issue", first, {}, 403);
await act(staff, "revoke", first, { note: "越权" }, 403);
await wait(1500);
async function compete(op, targets, extra = {}) {
  const result = await Promise.all(
    targets.map((r) => act(admin, op, r, extra, [200, 409])),
  );
  assert.equal(result.filter((v) => v.ok).length, 1);
  console.log(op, targets.length + " concurrent, 1 success");
  return targets[result.findIndex((v) => v.ok)];
}
const issued = await compete("issue", ids);
const old = (await mine(owner, issued)).voucher;
assert(old);
await act(admin, "revoke", issued, { note: "小票作废" });
await act(admin, "redeem", issued, { code: old }, 409);
await guests[ids.indexOf(issued)]("join", { token: chosen }, 409);
const used = await compete(
  "issue",
  ids.filter((r) => r !== issued),
);
const code = (await mine(owner, used)).voucher;
assert.equal((await mine(guests[ids.indexOf(used)], used)).voucher, null);
await act(staff, "redeem", used, { code }, 403);
await act(admin, "redeem", used, { code: old }, 409);
await compete("redeem", [used, used, used, used], { code });
await act(admin, "revoke", used, { note: "撤销" }, 409);
const stats = (await admin("records?kind=stats")).rows[0];
assert.deepEqual(
  [
    stats.registrations,
    stats.qualified,
    stats.awarded,
    stats.used_count,
    stats.cancelled,
  ],
  [4, 3, 1, 1, 1],
);
const special = async (title, extra = {}) =>
  (await admin("campaign", { ...config, quota: 10, title, ...extra })).id;
const limit = await special("花艺体验 · 双人同行");
const qualify = async (k, i) => {
  const c = guests[i],
    token = await share(a, k);
  const r = (await c("join", { token })).id;
  await act(admin, "verify", r, {
    note: "FL-" + r,
    code: (await mine(c, r)).voucher,
  });
  return r;
};
await compete(
  "issue",
  await Promise.all([0, 1, 2].map((i) => qualify(limit, i))),
);
const expired = await special("限时午茶", { ends: Date.now() + 5000 });
const ex = await qualify(expired, 0);
await act(admin, "issue", ex);
const expiredCode = (await mine(a, ex)).voucher;
await wait(5200);
await act(admin, "redeem", ex, { code: expiredCode }, 409);
await a("link/" + expired, {}, 409);
assert.equal((await mine(a, ex)).state, "已过期");
assert.equal((await mine(a, ex)).voucher, null);
await admin("directory", {
  ...employee,
  existing: true,
  enabled: false,
  password: "",
});
await staff(records, null, 401);
for (const [i, title] of [
  "手冲咖啡体验",
  "周末读书会",
  "手作烘焙课",
  "花园午后",
].entries()) {
  const k = await special(title, {
    gift: ["挂耳咖啡两包", "布面笔记本", "黄油饼干一盒", "山茶花种子"][i],
    personal: 2,
  });
  await guests[i]("join", { token: await share(b, k) });
}
assert.equal((await admin(records + "&page=2")).rows.length, 2);
assert((await admin("directory/page?kind=audit&keyword=issue")).total >= 3);
console.log(
  "expiry, proof, limits, stats, revoked and disabled session passed. HTTP checks:",
  count,
);
