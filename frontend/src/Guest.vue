<!-- 知华科技 · https://www.zhuatech.cn/ · 微信 zhuatech / zhuatech2 -->
<script setup>
import { ref, onMounted, computed, nextTick } from "vue";
import { request, date } from "./common.js";
import StatusText from "./StatusText.vue";
import QRCode from "qrcode";
const center = ref({}),
  busy = ref(false),
  error = ref(""),
  notice = ref(""),
  form = ref({ register: false, consent: false }),
  canvas = ref(),
  shared = ref(),
  link = ref(""),
  historyTab = ref(false),
  ready = ref(false);
const token = new URLSearchParams(location.hash.slice(1)).get("invite") || "";
window.addEventListener("hashchange", () => location.reload());
const invite = computed(() => center.value.invite);
const participated = computed(
  () => center.value.activities?.find((c) => c.id === invite.value?.id)?.joined,
);
async function load() {
  center.value = await request("center?token=" + encodeURIComponent(token));
  ready.value = true;
}
async function run(fn) {
  if (busy.value) return;
  busy.value = true;
  error.value = "";
  notice.value = "";
  try {
    await fn();
  } catch (e) {
    error.value = e.message;
    if (e.status === 401) {
      center.value = {};
      shared.value = null;
      await load().catch(() => {});
    }
  } finally {
    busy.value = false;
  }
}
function login() {
  run(async () => {
    await request("customer", form.value);
    form.value.password = "";
    await load();
  });
}
function share(c) {
  run(async () => {
    const v = await request("link/" + c.id, {});
    link.value = location.origin + "/#invite=" + v.token;
    shared.value = c;
    await nextTick();
    await QRCode.toCanvas(canvas.value, link.value, {
      width: 224,
      margin: 4,
      errorCorrectionLevel: "M",
      color: { dark: "#132f49" },
    });
    await load();
  });
}
function join() {
  run(async () => {
    await request("join", { token });
    historyTab.value = true;
    await load();
    notice.value = "登记成功，请向店员出示到店码";
  });
}
async function copy() {
  try {
    await navigator.clipboard.writeText(link.value);
    notice.value = "链接已复制";
  } catch {
    error.value = "请长按链接复制";
  }
}
onMounted(() => run(load));
</script>
<template>
  <header class="topbar">
    <a class="brand" href="/">知华科技<span>邀请有礼</span></a
    ><span class="spacer"></span>
    <template v-if="center.tail"
      ><small>尾号 {{ center.tail }}</small
      ><button
        class="link"
        :disabled="busy"
        @click="
          run(async () => {
            await request('logout', {});
            location.reload();
          })
        "
      >
        退出
      </button></template
    ><a v-else href="/admin.html">门店管理</a>
  </header>
  <main class="guest">
    <p v-if="error" role="alert">
      {{ error }}　<button class="link" @click="run(load)">刷新</button>
      <a v-if="token" href="/">返回首页</a>
    </p>
    <p v-if="notice" role="status">{{ notice }}</p>
    <p v-if="busy && !ready">正在加载…</p>
    <template v-if="ready">
      <article v-if="invite && !historyTab" class="ticket">
        <div class="mobile-record-heading">
          <small>好友邀请 · A{{ invite.id }}</small
          ><StatusText :text="invite.state" />
        </div>
        <h1>{{ invite.title }}</h1>
        <p>{{ invite.rule_text }}</p>
        <p>邀请人可获 {{ invite.gift }}</p>
        <small>截至 {{ date(invite.ends) }}（北京）</small>
        <template v-if="center.tail">
          <button
            v-if="participated"
            class="primary wide"
            @click="
              run(load);
              historyTab = true;
            "
          >
            已参与 · 查看记录
          </button>
          <button
            v-else-if="invite.state === '进行中'"
            class="primary wide"
            :disabled="busy"
            @click="join"
          >
            确认接受并登记
          </button>
          <a href="/">返回邀请中心</a>
        </template>
      </article>
      <form v-if="!center.tail" class="guest-form" @submit.prevent="login">
        <h1>
          {{
            form.register ? "注册顾客账号" : invite ? "登录后登记" : "邀请中心"
          }}
        </h1>
        <label
          >手机号<input
            v-model.trim="form.phone"
            required
            pattern="1[3-9][0-9]{9}"
            maxlength="11"
            inputmode="tel"
            autocomplete="username"
        /></label>
        <label
          >密码<input
            v-model="form.password"
            type="password"
            required
            minlength="10"
            placeholder="至少 10 位"
            :autocomplete="form.register ? 'new-password' : 'current-password'"
        /></label>
        <label v-if="form.register" class="consent"
          ><input
            v-model="form.consent"
            type="checkbox"
            required
          />同意门店保存手机号索引、尾四位及参与记录，用于登录、归属核对和到店领取。</label
        >
        <button class="primary wide" :disabled="busy">
          {{ form.register ? "注册并登录" : "登录" }}
        </button>
        <button
          type="button"
          class="link"
          :disabled="busy"
          @click="form.register = !form.register"
        >
          {{ form.register ? "已有账号，去登录" : "注册账号" }}
        </button>
      </form>
      <article v-else-if="shared" class="ticket share">
        <small>专属邀请 · A{{ shared.id }}</small>
        <h1>{{ shared.title }}</h1>
        <p>{{ shared.rule_text }}</p>
        <p>邀请礼 · {{ shared.gift }}</p>
        <canvas ref="canvas" aria-label="邀请二维码"></canvas>
        <small>有效至 {{ date(shared.ends) }}（北京）</small>
        <div class="tear">
          <input
            :value="link"
            aria-label="邀请链接"
            readonly
            @focus="$event.target.select()"
          /><button class="primary" @click="copy">复制链接</button>
        </div>
        <button
          class="link"
          @click="
            shared = null;
            notice = '';
          "
        >
          返回活动
        </button>
      </article>
      <template v-else-if="!invite || historyTab">
        <div class="heading">
          <h1>{{ historyTab ? "参与记录" : "邀请中心" }}</h1>
          <div class="row-actions">
            <button class="link" @click="run(load)">刷新</button
            ><a v-if="token" href="/">邀请中心</a
            ><button
              v-else
              class="link"
              @click="
                run(load);
                historyTab = !historyTab;
                notice = '';
              "
            >
              {{ historyTab ? "返回活动" : "参与记录" }}
            </button>
          </div>
        </div>
        <template v-if="historyTab">
          <p v-if="!center.records.length">暂无参与记录</p>
          <article v-for="r in center.records" :key="r.id" class="ticket">
            <div class="mobile-record-heading">
              <small
                >{{ r.mine ? "我邀请的好友" : "好友邀请我" }} · R{{
                  r.id
                }}</small
              ><StatusText :text="r.state" />
            </div>
            <h2>{{ r.title }}</h2>
            <p>邀请礼 · {{ r.gift }}</p>
            <div v-if="r.voucher" class="voucher">
              {{ r.mine ? "领奖码" : "到店码" }}
              <strong>{{ r.voucher }}</strong>
            </div>
            <small>活动截止 {{ date(r.ends) }}（北京）</small>
          </article>
        </template>
        <template v-else>
          <p v-if="!center.activities.length">暂无可参与的活动</p>
          <article v-for="c in center.activities" :key="c.id" class="ticket">
            <div class="mobile-record-heading">
              <small>活动 A{{ c.id }}</small
              ><StatusText :text="c.state" />
            </div>
            <h2>{{ c.title }}</h2>
            <p>{{ c.rule_text }}</p>
            <p>邀请礼 · {{ c.gift }}</p>
            <p>共 {{ c.quota }} 份，每人最多 {{ c.personal }} 份，发完即止</p>
            <small>截至 {{ date(c.ends) }}（北京）</small>
            <button
              v-if="c.joined && !c.token"
              class="wide"
              @click="
                run(load);
                historyTab = true;
              "
            >
              已登记 · 查看记录
            </button>
            <button
              v-else-if="c.state === '进行中'"
              class="primary wide"
              :disabled="busy"
              @click="share(c)"
            >
              {{ c.token ? "查看邀请二维码" : "生成邀请链接" }}
            </button>
          </article>
        </template></template
      ></template
    >
    <footer class="app-footer">
      上海如静知华信息科技有限公司 ·
      <a href="https://www.zhuatech.cn/">知华科技</a>
    </footer>
  </main>
</template>
