// Runs synchronously before preload workers and the hydration entry.
(() => {
  const ua = navigator.userAgent;
  if (
    /bot\b|facebookexternalhit|meta-externalagent|crawler|spider|previewbot/i.test(
      ua,
    )
  )
    return;
  const ios =
    /iPhone|iPad|iPod/i.test(ua) ||
    (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
  const tokens = {
    instagram: /Instagram|com\.instagram/i,
    linkedin: /LinkedIn|com\.linkedin/i,
    tiktok: /TikTok|BytedanceWebview|musical_ly|musical\.ly|trill\//i,
    snapchat: /Snapchat/i,
    messenger: /Messenger|FB_IAB\/MESSENGER|FBAN\/Messenger/i,
    facebook: /FBAN|FBAV|FB_IAB|FBIOS|FB4A|Facebook/i,
    x: /Twitter(?:Android| for |\/)|\bTwitter\b|com\.twitter\.android|XWebView/i,
    whatsapp: /WhatsApp/i,
    telegram: /Telegram|TgWebView/i,
  };
  const preview = /^(?:localhost|127\.0\.0\.1)$|\.vercel\.app$/.test(
    location.hostname,
  );
  const sample =
    preview &&
    /^#try-(instagram|linkedin|tiktok|snapchat|messenger|facebook|x|whatsapp|telegram|webview)$/.test(
      location.hash,
    )
      ? location.hash.slice(5)
      : "";
  const embedded =
    /\bwv\b|WebView|Line\/|MicroMessenger|GSA\/|Pinterest\//i.test(ua) ||
    (ios &&
      /AppleWebKit/i.test(ua) &&
      !/Safari\/|Version\/|CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo|Brave/i.test(
        ua,
      )) ||
    !!window.ReactNativeWebView?.postMessage ||
    !!window.TelegramWebviewProxy;
  const names = Object.keys(tokens);
  let app = sample || names.find((name) => tokens[name].test(ua));
  if (!app && embedded) {
    let host = "";
    try {
      host = new URL(document.referrer).hostname;
    } catch {}
    app = names.find((name) => tokens[name].test(host)) || "webview";
  }
  if (!app) return;
  const seen = "tb:browser-choice:3";
  try {
    if (!sample && sessionStorage.getItem(seen) === "stay") return;
  } catch {}
  document.documentElement.setAttribute("data-browser-choice", "");
  let resume;
  window.__tbWelcome = new Promise((resolve) => {
    resume = resolve;
  });
  const show = () => {
    const script = document.createElement("script");
    const context = { app, ios, sample, seen, resume };
    script.src = "@@CHOICE@@";
    const recover = () => {
      document.documentElement.removeAttribute("data-browser-choice");
      window.__tbWelcome = null;
      resume();
    };
    const timer = setTimeout(recover, 8000);
    script.onload = () => {
      clearTimeout(timer);
      if (!window.__tbWelcome) return;
      try {
        window.tbOffer(context);
      } catch {
        recover();
      }
    };
    script.onerror = () => {
      clearTimeout(timer);
      recover();
    };
    document.head.append(script);
  };
  if (document.body) show();
  else document.addEventListener("DOMContentLoaded", show, { once: true });
})();
