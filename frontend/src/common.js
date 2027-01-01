// 知华科技 · https://www.zhuatech.cn/ · 微信 zhuatech / zhuatech2
export const date = (n) =>
  new Date(n).toLocaleString("zh-CN", {
    hour12: false,
    timeZone: "Asia/Shanghai",
  });
export async function request(path, data) {
  let r;
  try {
    r = await fetch("/api/" + path, {
      signal: AbortSignal.timeout?.(15000),
      ...(data
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json", "X-Refer": "1" },
            body: JSON.stringify(data),
          }
        : {}),
    });
  } catch {
    throw Error(data ? "未确认提交结果，请先核对记录" : "网络连接失败");
  }
  const v = await r.json().catch(() => null);
  if (!r.ok || !v)
    throw Object.assign(
      Error(
        r.status === 429 ? "请求频繁，请稍后重试" : v?.error || "服务暂不可用",
      ),
      { status: r.status },
    );
  return v;
}
