<!-- 知华科技（上海如静知华信息科技有限公司） · https://www.zhuatech.cn/ · 商业授权微信 zhuatech / zhuatech2 -->
<script setup>
import { ref, computed, onMounted } from "vue";
import Referral from "./Referral.vue";
import { request } from "./common.js";
import RecordList from "./RecordList.vue";
const me = ref(),
  dir = ref({}),
  page = ref(""),
  msg = ref(""),
  err = ref(""),
  pending = ref(false),
  draft = ref({}),
  dialog = ref(null),
  records = ref(),
  menuOpen = ref(false),
  loadError = ref(false);
const labels = {
  relations: "邀请记录",
  campaigns: "活动管理",
  issue: "发放奖励",
  redeem: "核销奖励",
  stats: "转化统计",
  audit: "审计日志",
  accounts: "员工账号",
  roles: "角色权限",
  orgs: "部门管理",
  menus: "菜单管理",
};
const operations = {
  login: "员工登录",
  logout: "退出登录",
  denied: "拒绝访问",
  create: "创建活动",
  pause: "暂停活动",
  resume: "恢复活动",
  link: "生成邀请",
  join: "登记",
  verify: "核验达标",
  issue: "发放奖励",
  redeem: "核销",
  revoke: "撤销",
};
const cols = {
  accounts: {
    login: "账号",
    title: "姓名",
    department: "部门",
    job: "角色",

    enabled: "状态",
  },
  orgs: { id: "编号", title: "部门名称" },
  roles: { id: "编号", title: "角色名称", grants_csv: "可用权限" },
  menus: {
    code: "标识",
    title: "菜单名称",
    ordinal: "顺序",
    visible: "员工可见",
  },
  audit: {
    event_ms: "操作时间（北京时间）",
    actor: "操作人",
    action_name: "操作",
    subject: "对象",
    result: "结果",
  },
};
const caption = computed(
  () => me.value?.menus.find((m) => m.code === page.value)?.title || "运营管理",
);
const yes = (v) => v === true || Number(v) === 1;
function display(row, key) {
  const v = row[key];
  if (key === "event_ms")
    return new Date(v).toLocaleString("zh-CN", {
      hour12: false,
      timeZone: "Asia/Shanghai",
    });
  if (key === "enabled") return yes(v) ? "启用" : "停用";
  if (key === "visible") return yes(v) ? "显示" : "隐藏";
  if (key === "grants_csv")
    return v
      .split(",")
      .map((k) => labels[k] || k)
      .join("、");
  if (key === "action_name") {
    const [op, k] = v.split(".");
    return (
      operations[v] ||
      (labels[k] ? (op === "save" ? "保存" : "删除") + labels[k] : v)
    );
  }
  return v;
}
async function api(path, data) {
  try {
    return await request(path, data);
  } catch (e) {
    if (e.status === 401 || e.status === 403) {
      me.value = null;
      dir.value = {};
      dialog.value?.close();
      page.value = "";
      draft.value = {};
    }
    throw e;
  }
}
async function run(fn) {
  if (pending.value) return;
  pending.value = true;
  err.value = "";
  msg.value = "";
  try {
    await fn();
  } catch (e) {
    err.value = e.message;
  } finally {
    pending.value = false;
  }
}
async function load(target) {
  menuOpen.value = false;
  loadError.value = false;
  const user = await api("me");
  if (user.login === "guest") {
    me.value = null;
    return;
  }
  if (
    user.login === me.value?.login &&
    records.value &&
    target === page.value &&
    user.menus.some((m) => m.code === target)
  ) {
    me.value = user;
    await records.value.refresh();
    return;
  }
  me.value = user;
  page.value = user.menus.some((x) => x.code === target)
    ? target
    : user.menus[0]?.code || "";
  dir.value = {};
}
const go = (k) =>
  run(async () => {
    try {
      await load(k);
    } catch (e) {
      loadError.value = true;
      throw e;
    }
  });
onMounted(() => go("relations"));
function edit(r = {}, remove = false) {
  err.value = "";
  msg.value = "";
  const key = String(r.login || r.code || r.id || "");
  draft.value = {
    existing: !!key,
    kind: page.value,
    key,
    title: r.title || "",
    password: "",
    role: r.role || 2,
    org: r.org || 1,

    enabled: r.enabled == null || yes(r.enabled),
    visible: yes(r.visible),
    ordinal: r.ordinal || 0,
    grants: r.grants_csv?.split(",") || ["relations"],
    remove,
  };
  dialog.value.showModal();
}
function save() {
  return run(async () => {
    const d = draft.value;
    if (
      d.kind === "roles" &&
      !d.remove &&
      (!d.grants.length ||
        ((d.grants.includes("issue") || d.grants.includes("redeem")) &&
          !d.grants.includes("relations")))
    )
      throw Error("至少选择一项权限，发放或核销需同时勾选邀请记录");
    await api("directory", d);
    dialog.value.close();
    draft.value = {};
    if (d.key === me.value?.login && d.kind === "accounts") {
      location.reload();
      return;
    }
    await records.value?.refresh();
    msg.value = d.remove ? "已删除" : "已保存";
  });
}
const credentials = ref({ login: "", password: "" });
function login() {
  return run(async () => {
    await api("login", credentials.value);
    credentials.value.password = "";
    await load("relations");
  });
}
function logout() {
  return run(async () => {
    await api("logout", {});
    location.replace("/admin.html");
  });
}
</script>
<template>
  <template v-if="!me">
    <header class="topbar">
      <a class="brand" href="/">知华科技<span>邀请有礼</span></a
      ><span class="spacer"></span><a href="/">顾客入口</a>
    </header>
    <main class="login">
      <form @submit.prevent="login">
        <h1>运营管理登录</h1>
        <label
          >员工账号<input
            required
            autocomplete="username"
            v-model.trim="credentials.login" /></label
        ><label
          >密码<input
            type="password"
            required
            autocomplete="current-password"
            v-model="credentials.password"
        /></label>
        <p v-if="err" role="alert">{{ err }}</p>
        <button class="primary" :disabled="pending">
          {{ pending ? "正在加载…" : "登录" }}
        </button>
      </form>
    </main> </template
  ><template v-else>
    <header class="topbar">
      <button
        class="menu-toggle"
        aria-label="导航菜单"
        :aria-expanded="menuOpen"
        aria-controls="sidebar"
        @click="menuOpen = !menuOpen"
        @keydown.esc="menuOpen = false"
      >
        <i class="next-icon next-icon-menu next-medium" aria-hidden="true"></i>
      </button>
      <a href="/" class="brand">知华科技<span>邀请有礼</span></a
      ><span class="spacer"></span><a href="/">顾客入口</a
      ><small>{{ me?.login }}</small
      ><button class="link" @click="logout">退出</button>
    </header>
    <div class="layout">
      <div v-if="menuOpen" class="shade" @click="menuOpen = false"></div>
      <nav
        id="sidebar"
        class="sidebar"
        :class="{ open: menuOpen }"
        @keydown.esc="menuOpen = false"
      >
        <h2>运营管理</h2>
        <button
          v-for="m in me?.menus"
          :key="m.code"
          :class="{ active: m.code === page }"
          :data-menu="m.code"
          :disabled="pending"
          :aria-current="page === m.code ? 'page' : undefined"
          @click="go(m.code)"
        >
          {{ m.title }}
        </button>
      </nav>
      <main class="workspace">
        <div class="breadcrumb">
          <a href="/">邀请有礼</a><span>/</span><span>{{ caption }}</span>
        </div>
        <div class="heading page-heading">
          <h1>{{ caption }}</h1>
          <button
            v-if="['accounts', 'roles', 'orgs'].includes(page)"
            class="primary"
            :disabled="pending || (page === 'accounts' && !dir.orgs)"
            @click="edit()"
          >
            新增{{ { accounts: "员工", roles: "角色", orgs: "部门" }[page] }}
          </button>
          <button
            v-if="page === 'campaigns'"
            class="primary"
            @click="records?.edit()"
          >
            新建活动</button
          ><button
            v-else-if="!['accounts', 'roles', 'orgs'].includes(page)"
            :disabled="pending"
            @click="records ? records.refresh() : go(page)"
          >
            刷新
          </button>
        </div>
        <p v-if="msg" role="status">{{ msg }}</p>
        <p v-if="err && !draft.kind" role="alert">
          {{ err }}
          <button
            v-if="loadError"
            class="link"
            @click="go(page || 'relations')"
          >
            重试</button
          ><a v-if="!me" href="/">返回邀请有礼</a>
        </p>
        <p v-if="pending && !draft.kind" role="status">正在加载…</p>
        <template v-if="!loadError">
          <Referral
            v-if="['campaigns', 'relations', 'stats'].includes(page)"
            ref="records"
            :key="page"
            :kind="page"
            :api="api"
            :user="me"
          />
          <RecordList
            v-else-if="cols[page]"
            :key="page"
            ref="records"
            :kind="page"
            :columns="cols[page]"
            :caption="caption"
            :api="api"
            :display="display"
            @edit="edit"
            @loaded="dir = $event"
            @clear="msg = ''"
          />
          <p v-else-if="me && !page">
            该账号没有管理菜单，请返回<a href="/">顾客入口</a>。
          </p>
        </template>
        <footer class="app-footer">
          上海如静知华信息科技有限公司 · 知华科技 · 公开源码学习版 1.0.0　<a
            href="https://www.zhuatech.cn/"
            target="_blank"
            rel="noopener"
            >商业授权与定制</a
          >
        </footer>
      </main>
    </div>
    <dialog
      class="editor"
      aria-labelledby="editor-title"
      ref="dialog"
      @cancel="pending && $event.preventDefault()"
      @close="
        draft = {};
        err = '';
      "
    >
      <form @submit.prevent="save">
        <h2 id="editor-title">
          {{ draft.remove ? "确认删除" : draft.existing ? "编辑" : "新增" }} ·
          {{ caption }}
        </h2>
        <div class="editor-body">
          <p v-if="draft.remove">删除「{{ draft.title }}」？删除后无法恢复。</p>
          <template v-else>
            <label v-if="page === 'accounts'"
              ><span>员工账号</span
              ><input
                v-model.trim="draft.key"
                :readonly="draft.existing"
                required
                placeholder="小写字母开头，3–40 位"
                pattern="[a-z][a-z0-9._\-]{2,39}"
                autocomplete="off"
            /></label>
            <label
              ><span>名称</span
              ><input
                v-model.trim="draft.title"
                autofocus
                required
                maxlength="32"
            /></label>
            <template v-if="page === 'accounts'">
              <label
                ><span>部门</span
                ><select required v-model="draft.org">
                  <option v-for="o in dir.orgs" :key="o.id" :value="o.id">
                    {{ o.title }}
                  </option>
                </select></label
              >
              <label
                ><span>角色</span
                ><select
                  required
                  v-model="draft.role"
                  :disabled="draft.key === 'admin'"
                >
                  <option
                    v-for="o in dir.roles?.filter(
                      (v) => v.id !== 1 || draft.key === 'admin',
                    )"
                    :key="o.id"
                    :value="o.id"
                  >
                    {{ o.title }}
                  </option>
                </select></label
              >
              <label
                ><span>密码</span
                ><input
                  v-model="draft.password"
                  type="password"
                  minlength="12"
                  autocomplete="new-password"
                  :placeholder="
                    draft.existing ? '留空保留原密码' : '至少 12 位'
                  "
                  :required="!draft.existing"
              /></label>
              <label
                ><input
                  v-model="draft.enabled"
                  type="checkbox"
                  :disabled="draft.key === 'admin'"
                />启用</label
              ></template
            >
            <fieldset v-if="page === 'roles'">
              <legend>业务权限</legend>
              <label
                v-for="k in [
                  'relations',
                  'campaigns',
                  'issue',
                  'redeem',
                  'stats',
                  'audit',
                ]"
                :key="k"
                ><input v-model="draft.grants" type="checkbox" :value="k" />{{
                  labels[k]
                }}</label
              >
            </fieldset>
            <template v-if="page === 'menus'"
              ><label
                ><span>菜单顺序</span
                ><input
                  v-model.number="draft.ordinal"
                  type="number"
                  required
                  min="0"
                  max="999" /></label
              ><label
                ><input
                  v-model="draft.visible"
                  type="checkbox"
                />员工可见</label
              ></template
            >
          </template>
          <p v-if="err" role="alert">{{ err }}</p>
        </div>
        <div class="bar">
          <button type="button" :disabled="pending" @click="dialog.close()">
            取消</button
          ><button :disabled="pending" class="primary">
            {{ draft.remove ? "确认删除" : "保存" }}
          </button>
        </div>
      </form>
    </dialog></template
  >
</template>
