<!-- 知华科技（上海如静知华信息科技有限公司） · https://www.zhuatech.cn/ · 商业授权微信 zhuatech / zhuatech2 -->
<script setup>
defineProps({ text: { type: String, required: true } });
</script>
<template>
  <span
    class="record-status"
    :class="{
      waiting: ['待核验', '待发放'].includes(text),
      working: ['进行中', '待核销'].includes(text),
      'record-status--success': ['已核销', '成功', '启用', '显示'].includes(
        text,
      ),
      'record-status--error': ['撤销', '已撤销', '失败', '拒绝'].includes(text),
    }"
    ><i class="record-status-dot" aria-hidden="true"></i>{{ text || "—" }}</span
  >
</template>
