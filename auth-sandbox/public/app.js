const $ = id => document.getElementById(id);
let providers;
let resendAt = 0;
let countdown;
let busy = false;

async function request(path, body) {
  const response = await fetch(
    path,
    body && {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }
  );
  if (response.status === 429) throw new Error("请求过于频繁，请稍后再试。");
  if (!response.ok) {
    if (path.endsWith("/sign-in/email-otp")) {
      throw new Error("验证码错误或已过期。连续错误 3 次后需重新获取。");
    }
    throw new Error("请求失败，请检查登录配置后重试。");
  }
  return response.json();
}

function buttons() {
  const seconds = Math.ceil((resendAt - Date.now()) / 1000);
  if (seconds <= 0) clearInterval(countdown);
  $("resend").textContent = seconds > 0 ? `${seconds} 秒后重发` : "重新发送";
  for (const button of document.querySelectorAll("button")) {
    button.disabled = busy || (button === $("resend") && seconds > 0);
  }
}

async function run(action) {
  if (busy) return;
  busy = true;
  buttons();
  $("error").textContent = "";
  try {
    await action();
  } catch (error) {
    $("error").textContent =
      error instanceof TypeError
        ? "无法连接认证服务，请刷新后重试。"
        : error.message;
  } finally {
    busy = false;
    buttons();
  }
}

function show(panel, title) {
  for (const id of ["login", "verify", "session"]) $(id).hidden = panel !== id;
  document.querySelector("h1").textContent = title;
  $("state").textContent = panel === "session" ? "会话有效" : "尚未登录";
  $("code").value = "";
  $("error").textContent = "";
  if (panel === "session") {
    $("inbox").hidden = true;
    $("inbox").textContent = "";
    $("inbox").onclick = null;
  }
}

async function refresh() {
  const data = await request("/api/auth/get-session");
  if (!data) {
    show("login", "登录测试");
    return;
  }
  $("account").textContent = data.user.isAnonymous
    ? "测试访客"
    : data.user.email;
  $("uid").textContent = data.user.id;
  $("expiry").textContent = new Date(data.session.expiresAt).toLocaleString(
    "zh-CN"
  );
  show("session", "登录成功");
}

async function sendCode() {
  const email = $("email").value.trim();
  await request("/api/auth/email-otp/send-verification-otp", {
    email,
    type: "sign-in",
  });
  resendAt = Date.now() + 60_000;
  clearInterval(countdown);
  countdown = setInterval(buttons, 1000);
  $("recipient").textContent = email;
  show("verify", "输入验证码");
  $("code").focus();
  if (providers.demoEmail) {
    const { otp } = await request("/api/dev-inbox");
    $("inbox").textContent = `测试收件箱 · ${otp} · 点击填入`;
    $("inbox").hidden = false;
    $("inbox").onclick = () => {
      $("code").value = otp;
      $("code").focus();
    };
  }
}

$("send").onsubmit = event => {
  event.preventDefault();
  if (
    Date.now() < resendAt &&
    $("email").value.trim() === $("recipient").textContent
  ) {
    show("verify", "输入验证码");
    $("code").focus();
    return;
  }
  run(sendCode);
};
$("resend").onclick = () => run(sendCode);
$("back").onclick = () => show("login", "登录测试");
$("verify").onsubmit = event => {
  event.preventDefault();
  run(async () => {
    await request("/api/auth/sign-in/email-otp", {
      email: $("recipient").textContent,
      otp: $("code").value,
    });
    await refresh();
  });
};
$("google").onclick = () =>
  run(async () => {
    const { url } = await request("/api/auth/sign-in/social", {
      provider: "google",
      callbackURL: location.origin,
      errorCallbackURL: `${location.origin}/?error=google`,
    });
    location.assign(url);
  });
$("guest").onclick = () =>
  run(async () => {
    await request("/api/auth/sign-in/anonymous", {});
    await refresh();
  });
$("logout").onclick = () =>
  run(async () => {
    await request("/api/auth/sign-out", {});
    location.replace("/");
  });

run(async () => {
  providers = await request("/api/providers");
  $("send").hidden = !providers.email;
  $("google").hidden = !providers.google;
  $("guest").hidden = !providers.guest;
  if (providers.demoEmail) {
    $("email").value = providers.demoEmail;
    $("email").readOnly = true;
    $("hint").textContent =
      "验证码会出现在本页的测试收件箱，不会发送真实邮件。";
  } else {
    $("hint").textContent =
      providers.email || providers.google
        ? "首次登录会自动创建测试账号。"
        : "使用临时身份测试会话，无需邮箱或密码。";
  }
  await refresh();
  if (new URLSearchParams(location.search).has("error")) {
    history.replaceState(null, "", "/");
    $("error").textContent = "Google 登录未完成，请重试。";
  }
});
