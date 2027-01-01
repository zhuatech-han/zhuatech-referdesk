<!-- 知华科技 · https://www.zhuatech.cn/ · 微信 zhuatech / zhuatech2 -->
<script setup>
import { ref, onMounted, onBeforeUnmount } from "vue";
import { date } from "./common.js";
import StatusText from "./StatusText.vue";
import RecordDrawer from "./RecordDrawer.vue";
const props = defineProps({
  api: { type: Function, required: true },
  kind: { type: String, required: true },
  user: { type: Object, required: true },
});
const rel = props.kind === "relations",
  stats = props.kind === "stats";
const labels = {
  owner_id: "邀请人",
  guest_id: "受邀人",
  created: "登记时间",
  gift: "邀请礼",
  starts: "开始时间",
  ends: "结束时间",
  quota: "总名额",
  personal: "每人上限",
  rule_text: "达标条件",
  sharers: "邀请人数",
  registrations: "登记",
  qualified: "达标",
  awarded: "发放",
  used_count: "核销",
  cancelled: "撤销",
  rate: "达标率",
  proof: "消费凭证",
  verified: "核验时间",
  issued: "发放时间",
  redeemed: "核销时间",
  revoked: "撤销时间",
  reason: "撤销原因",
  balance: "剩余名额",
};
const columns = rel
  ? ["owner_id", "guest_id", "gift", "created"]
  : stats
    ? [
        "sharers",
        "registrations",
        "qualified",
        "awarded",
        "used_count",
        "cancelled",
        "rate",
      ]
    : ["gift", "quota", "personal", "balance", "ends"];
const extras = rel
  ? [
      "rule_text",
      "ends",
      "proof",
      "verified",
      "issued",
      "redeemed",
      "revoked",
      "reason",
    ]
  : ["rule_text", "starts"];
const options = rel
  ? ["待核验", "待发放", "待核销", "已核销", "已撤销", "已过期"]
  : ["进行中", "已暂停", "未开始", "已结束"];
const verbs = {
  create: "新建活动",
  pause: "暂停活动",
  resume: "恢复活动",
  verify: "核验达标",
  issue: "发放奖励",
  redeem: "核销奖励",
  revoke: "撤销登记",
};
const detail = ref(),
  dialog = ref(),
  draft = ref({}),
  keyword = ref(""),
  status = ref(""),
  data = ref({ rows: [], page: 1 }),
  busy = ref(false),
  sending = ref(false),
  problem = ref(""),
  error = ref(""),
  message = ref(""),
  table = ref();
let applied = {},
  sequence = 0;
const no = (r) => (rel ? "R" : "A") + r.id;
function value(r, k) {
  if (k === "rate")
    return r.registrations
      ? ((100 * r.qualified) / r.registrations).toFixed(1) + "%"
      : "—";
  if (k === "balance") return r.quota - r.awarded;
  if (!r[k] && r[k] !== 0) return "—";
  return [
    "created",
    "starts",
    "ends",
    "verified",
    "issued",
    "redeemed",
    "revoked",
  ].includes(k)
    ? date(r[k])
    : r[k];
}
const can = (p) => props.user.admin || props.user.permissions.includes(p);
function actions(r) {
  if (stats) return [];
  if (!rel) return r.state === "已结束" ? [] : [r.enabled ? "pause" : "resume"];
  const op = { 待核验: "verify", 待发放: "issue", 待核销: "redeem" }[r.state];
  if (!op) return [];
  return [
    ...(r.enabled && (op === "verify" || can(op)) ? [op] : []),
    ...(props.user.admin ? ["revoke"] : []),
  ];
}
async function load(page = data.value.page, reset = false) {
  const stamp = ++sequence;
  busy.value = true;
  problem.value = "";
  try {
    const response = await props.api(
      "records?" + new URLSearchParams({ kind: props.kind, page, ...applied }),
    );
    if (stamp !== sequence) return;
    data.value = response;
    if (reset) {
      if (table.value) table.value.scrollTop = 0;
      window.scrollTo(0, 0);
    }
  } catch (e) {
    if (stamp === sequence) problem.value = e.message;
  } finally {
    if (stamp === sequence) busy.value = false;
  }
}
function search(clear = false) {
  if (clear) keyword.value = status.value = "";
  message.value = "";
  applied = { keyword: keyword.value.trim(), status: status.value };
  load(1, true);
}
function edit(op = "create", r = {}) {
  const local = (n) =>
    new Date(Date.now() + n * 86400000 + 28800000).toISOString().slice(0, 16);
  draft.value = {
    op,
    id: r.id,
    title: r.title,
    gift: r.gift,
    rule: r.rule_text,
    quota: 50,
    personal: 2,
    start: local(0),
    end: local(30),
    code: "",
    note: "",
  };
  error.value = "";
  message.value = "";
  dialog.value.showModal();
}
async function submit() {
  if (sending.value) return;
  sending.value = true;
  error.value = "";
  const d = draft.value;
  try {
    if (d.op === "create") {
      const starts = Date.parse(d.start + "+08:00"),
        ends = Date.parse(d.end + "+08:00");
      if (ends <= starts) throw Error("结束时间须晚于开始时间");
      if (d.personal > d.quota) throw Error("每人上限不能超过总名额");
      await props.api("campaign", {
        title: d.title,
        rule: d.rule,
        gift: d.gift,
        quota: d.quota,
        personal: d.personal,
        starts,
        ends,
      });
    } else
      await props.api("action", {
        op: d.op,
        id: d.id,
        code: d.code.toUpperCase(),
        note: d.note,
      });
    dialog.value.close();
    detail.value = null;
    message.value = verbs[d.op] + "成功";
    await load(d.op === "create" ? 1 : data.value.page);
  } catch (e) {
    error.value = e.message;
  } finally {
    sending.value = false;
  }
}
onMounted(() => load());
onBeforeUnmount(() => sequence++);
defineExpose({ edit, refresh: () => load() });
</script>
<template>
  <form class="filters" @submit.prevent="search()">
    <input
      v-model="keyword"
      aria-label="关键词"
      type="search"
      maxlength="100"
      :placeholder="
        rel ? '活动、登记号、顾客编号或凭证' : '活动名称、编号或邀请礼'
      "
    />
    <select v-model="status" aria-label="状态">
      <option value="">全部状态</option>
      <option v-for="o in options" :key="o">{{ o }}</option>
    </select>
    <button :disabled="busy" class="primary">查询</button
    ><button type="button" @click="search(true)">重置</button>
  </form>
  <p v-if="message" role="status">{{ message }}</p>
  <div class="results" :aria-busy="busy">
    <p v-if="problem" role="alert">
      {{ problem }} <button class="link" @click="load()">重试</button>
    </p>
    <template v-else>
      <div ref="table" class="desktop-record-table">
        <table class="referrals">
          <thead>
            <tr>
              <th>活动名称</th>
              <th>状态</th>
              <th
                v-for="k in columns"
                :key="k"
                :class="{
                  figure: stats || ['quota', 'personal', 'balance'].includes(k),
                }"
              >
                {{ labels[k] }}
              </th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in data.rows" :key="r.id">
              <td>
                <button class="link name" @click="detail = r">
                  {{ r.title }}</button
                ><small class="code-line">{{ no(r) }}</small>
              </td>
              <td><StatusText :text="r.state" /></td>
              <td
                v-for="k in columns"
                :key="k"
                :class="{
                  figure: stats || ['quota', 'personal', 'balance'].includes(k),
                }"
              >
                {{ value(r, k) }}
              </td>
              <td>
                <div class="row-actions">
                  <button class="link" @click="detail = r">查看</button
                  ><button
                    v-for="op in actions(r).slice(0, 1)"
                    :key="op"
                    class="link"
                    @click="edit(op, r)"
                  >
                    {{ verbs[op] }}
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="mobile-record-list">
        <article v-for="r in data.rows" :key="r.id">
          <div class="mobile-record-heading">
            <button class="link name" @click="detail = r">{{ r.title }}</button
            ><StatusText :text="r.state" />
          </div>
          <small class="code-line">{{ no(r) }}</small>
          <p class="facts">
            <span v-for="k in columns" :key="k"
              >{{ labels[k] }} {{ value(r, k) }}</span
            >
          </p>
          <div class="row-actions">
            <button class="link" @click="detail = r">查看</button
            ><button
              v-for="op in actions(r).slice(0, 1)"
              :key="op"
              class="link"
              @click="edit(op, r)"
            >
              {{ verbs[op] }}
            </button>
          </div>
        </article>
      </div>
      <p v-if="busy" class="loading" role="status">正在加载…</p>
      <p v-else-if="!data.total" class="empty">
        <template v-if="applied.keyword || applied.status"
          >无匹配记录
          <button class="link" @click="search(true)">重置条件</button></template
        ><template v-else>暂无记录</template>
      </p>
      <div v-if="data.total" class="pager">
        共 {{ data.total }} 条<button
          :disabled="busy || data.page === 1"
          @click="load(data.page - 1, true)"
        >
          上一页</button
        ><span>{{ data.page }} / {{ Math.ceil(data.total / 10) }}</span
        ><button
          :disabled="busy || data.page * 10 >= data.total"
          @click="load(data.page + 1, true)"
        >
          下一页
        </button>
      </div>
    </template>
  </div>
  <RecordDrawer v-if="detail" :title="detail.title" @close="detail = null">
    <div class="detail-context">
      {{ rel ? "邀请记录" : stats ? "转化统计" : "活动管理" }} ·
      {{ no(detail) }} <StatusText :text="detail.state" />
    </div>
    <div class="detail-meta">
      北京时间 · {{ detail.gift }}
      {{ rel && !detail.enabled ? " · 活动暂停中" : "" }}
    </div>
    <div class="action-bar">
      <button
        v-for="(op, i) in actions(detail)"
        :key="op"
        :class="{ primary: !i && op !== 'revoke' }"
        @click="edit(op, detail)"
      >
        {{ verbs[op] }}
      </button>
    </div>
    <div class="details-grid">
      <template v-for="k in [...columns, ...extras]" :key="k"
        ><div class="muted">{{ labels[k] }}</div>
        <div>{{ value(detail, k) }}</div></template
      >
    </div>
  </RecordDrawer>
  <dialog
    ref="dialog"
    class="editor"
    @cancel="sending && $event.preventDefault()"
  >
    <form @submit.prevent="submit" @input="error = ''">
      <h2>
        {{ verbs[draft.op] }} {{ draft.id ? (rel ? "R" : "A") + draft.id : "" }}
      </h2>
      <div class="editor-body">
        <template v-if="draft.op === 'create'">
          <label
            ><span>活动名称</span
            ><input
              v-model.trim="draft.title"
              maxlength="60"
              required
              autofocus
          /></label>
          <label
            ><span>达标条件</span
            ><input
              v-model.trim="draft.rule"
              maxlength="120"
              placeholder="好友到店单笔消费满 88 元"
              required
          /></label>
          <label
            ><span>邀请礼</span
            ><input v-model.trim="draft.gift" maxlength="60" required
          /></label>
          <label
            ><span>总名额</span
            ><input
              v-model.number="draft.quota"
              type="number"
              min="1"
              max="100000"
              required
          /></label>
          <label
            ><span>每人上限</span
            ><input
              v-model.number="draft.personal"
              type="number"
              min="1"
              required
          /></label>
          <label
            ><span>开始时间（北京）</span
            ><input v-model="draft.start" type="datetime-local" required
          /></label>
          <label
            ><span>结束时间（北京）</span
            ><input v-model="draft.end" type="datetime-local" required
          /></label>
        </template>
        <template v-else
          ><p>{{ draft.title }} · {{ draft.gift }}</p>
          <p>
            {{
              {
                pause: "暂停期间不能登记、核验、发放和核销。",
                resume: "恢复后，有效期内的邀请和凭证可继续使用。",
                verify: "请核对消费凭证。",
                issue: "将为邀请人发放一份奖励并占用名额。",
                redeem: "确认后凭证将失效，核销无法撤销。",
                revoke: "登记及未用凭证将失效，归属保留，已占名额释放。",
              }[draft.op]
            }}
          </p>
          <p v-if="draft.op === 'verify'">{{ draft.rule }}</p>
          <label v-if="['verify', 'redeem'].includes(draft.op)"
            ><span>{{ draft.op === "verify" ? "到店码" : "领奖码" }}</span
            ><input
              v-model.trim="draft.code"
              pattern="[A-Fa-f0-9]{10}"
              required
              placeholder="10 位凭证码"
          /></label>
          <label v-if="draft.op === 'verify'"
            ><span>消费凭证</span
            ><input
              v-model.trim="draft.note"
              pattern="[A-Za-z0-9_\-]{3,40}"
              required
              placeholder="小票号，3–40 位字母、数字、横线或下划线"
          /></label>
          <label v-if="draft.op === 'revoke'"
            ><span>撤销原因</span
            ><input v-model.trim="draft.note" required maxlength="96"
          /></label>
        </template>
        <p v-if="error" role="alert">{{ error }}</p>
      </div>
      <div class="bar">
        <button type="button" :disabled="sending" @click="dialog.close()">
          取消</button
        ><button class="primary" :disabled="sending">
          {{ draft.op === "create" ? "保存" : "确认" }}
        </button>
      </div>
    </form>
  </dialog>
</template>
