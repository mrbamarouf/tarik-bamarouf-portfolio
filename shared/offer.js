import { publicLink } from "./link.js";
import template from "../social.html?raw";
import signature from "../base27/src/assets/signature.webp";
window.tbOffer = function offer({ app, ios, sample, seen, resume: run }) {
  const android = /Android/i.test(navigator.userAgent);
  const markup = template
    .split('<template id="tb-intro-template">')[1]
    .split("</template>")[0]
    .replace(/@font-face[^}]+}/g, "")
    .replaceAll("TbHand", "'Noto Naskh Arabic'")
    .replaceAll("TbRoman", "'Cormorant Garamond'");
  function show() {
    let panel,
      style,
      closed = false;
    const resume = () => {
      if (closed) return;
      closed = true;
      try {
        if (sample)
          history.replaceState(
            history.state,
            "",
            location.pathname + location.search,
          );
        else
          try {
            sessionStorage.setItem(seen, "stay");
          } catch {}
        if (panel?.open && panel.close) panel.close();
      } finally {
        panel?.remove();
        style?.remove();
        document.documentElement.removeAttribute("data-browser-choice");
        window.__tbWelcome = null;
        run();
      }
    };
    try {
      const temp = document.createElement("template");
      temp.innerHTML = markup;
      const part = temp.content,
        item = (id) => part.querySelector("#tb-" + id);
      style = part.querySelector("style");
      style.textContent +=
        " #tb-offer *{box-sizing:border-box}#tb-offer #tb-help{margin:7px auto 0}#tb-offer #tb-stay{margin-top:0}#tb-offer #tb-copy{font-size:16px}#tb-offer .tb-frame{padding-bottom:max(56px,env(safe-area-inset-bottom))}#tb-offer #tb-manual{-webkit-user-select:all;user-select:all}#tb-offer .tb-foot{pointer-events:none}";
      panel = item("offer");
      const exit = item("exit"),
        stay = item("stay"),
        open = item("open"),
        help = item("help"),
        copy = item("copy"),
        input = item("manual"),
        tip = item("tip");
      const lang = new URLSearchParams(location.search).get("lang");
      let saved = "";
      try {
        saved = localStorage.getItem("tarik-bamarouf-language") || "";
      } catch {}
      const ar = /^(ar|en)$/.test(lang)
        ? lang === "ar"
        : saved === "ar" ||
          (saved !== "en" && /^ar\b/i.test(navigator.language));
      const label = {
        instagram: ["إنستغرام", "Instagram"],
        linkedin: ["لينكدإن", "LinkedIn"],
        facebook: ["فيسبوك", "Facebook"],
        messenger: ["ماسنجر", "Messenger"],
        tiktok: ["تيك توك", "TikTok"],
        snapchat: ["سناب شات", "Snapchat"],
        whatsapp: ["واتساب", "WhatsApp"],
        telegram: ["تيليجرام", "Telegram"],
        x: ["إكس", "X"],
        webview: ["التطبيق", "the app"],
      };
      const name = label[app][ar ? 0 : 1];
      const dest = publicLink();
      panel.lang = ar ? "ar" : "en";
      panel.dir = ar ? "rtl" : "ltr";
      panel.dataset.app = app;
      exit.setAttribute(
        "aria-label",
        ar ? "إغلاق ومتابعة" : "Close and continue",
      );
      item("title").textContent = ar
        ? "تجربة تستحق أن تعيشها"
        : "An experience worth exploring";
      item("text").textContent = ar
        ? ios
          ? "لتصفّح المدينة بسلاسة، افتح الموقع في Safari أو انسخ الرابط والصقه هناك."
          : "لتصفّح المدينة بسلاسة، افتح الموقع في متصفحك أو انسخ الرابط والصقه هناك."
        : ios
          ? "For a smoother walk, open this site in Safari or copy the link and paste it there."
          : "For a smoother walk, open this site in your browser or copy the link and paste it there.";
      open.querySelector("span").textContent = ios
        ? ar
          ? "فتح في Safari"
          : "Open in Safari"
        : ar
          ? "فتح في المتصفح"
          : "Open in browser";
      stay.querySelector("span").textContent =
        (ar ? "المتابعة داخل " : "Continue in ") + name;
      tip.textContent = ar
        ? "إذا ما فتح، اضغط على ⋯ في " + name + " واختر «فتح في المتصفح»."
        : "Still here? Tap ⋯ in " + name + " and choose “Open in browser”.";
      const copyLabel = copy.querySelector("span");
      copyLabel.textContent = ar ? "نسخ الرابط" : "Copy link";
      help.hidden = false;
      tip.hidden = true;
      const sign = panel.querySelector(".tb-sign");
      sign.src = signature;
      sign.alt = ar ? "طارق بامعروف" : "Tarik Bamarouf";
      const scheme = ios
        ? dest.replace(/^https:/, "x-safari-https:")
        : android
          ? dest.replace(/^https:/, "intent:") +
            "#Intent;scheme=https;action=android.intent.action.VIEW;end"
          : "";
      open.href = scheme || "#tb-tip";
      open.setAttribute("aria-controls", "tb-tip");
      open.setAttribute("aria-expanded", "false");
      open.addEventListener("click", (e) => {
        if (!scheme) e.preventDefault();
        panel.dataset.help = "";
        tip.hidden = false;
        open.setAttribute("aria-expanded", "true");
        requestAnimationFrame(() => {
          if (stay.getBoundingClientRect().bottom > innerHeight)
            stay.scrollIntoView({ block: "nearest" });
        });
      });
      copy.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(dest);
          copyLabel.textContent = ar ? "تم نسخ الرابط" : "Link copied";
        } catch {
          input.hidden = false;
          input.value = dest;
          input.focus();
          input.select();
          input.setSelectionRange(0, dest.length);
          copyLabel.textContent = ar
            ? "اضغط مطوّلًا لنسخ الرابط"
            : "Press and hold to copy";
        }
      });
      exit.onclick = stay.onclick = resume;
      panel.addEventListener("cancel", (e) => {
        e.preventDefault();
        resume();
      });
      document.body.append(part);
      try {
        panel.showModal();
      } catch {
        panel.setAttribute("open", "");
        panel.setAttribute("role", "dialog");
        panel.setAttribute("aria-modal", "true");
        panel.style.zIndex = 2147483646;
        open.focus();
      }
    } catch {
      resume();
    }
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", show, { once: true });
  else show();
};
