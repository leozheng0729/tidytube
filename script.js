(() => {
  "use strict";
  const settings = JSON.parse(
    document.querySelector("#site-settings").textContent,
  );
  const locale = document.documentElement.dataset.siteLocale;
  const urls = new Map(
    Array.from(document.querySelectorAll("#site-languages a"), (a) => [
      a.dataset.locale,
      a,
    ]),
  );
  const query = new URLSearchParams(location.search);

  function resolve(value) {
    const tag = String(value || "")
      .replaceAll("_", "-")
      .toLowerCase();
    if (tag === "zh" || tag.startsWith("zh-"))
      return /hant|tw|hk|mo/.test(tag) ? "zh_TW" : "zh_CN";
    return tag.split("-")[0];
  }
  // Keep old shared ?lang= links working. The canonical URL is always stable.
  // Browser language only suggests a menu choice; it never forces a redirect.
  function target(a) {
    const url = new URL(a.href);
    if (query.has("policy"))
      url.searchParams.set("policy", query.get("policy"));
    url.hash = location.hash;
    return url;
  }
  const legacy = resolve(query.get("lang"));
  if (legacy && urls.has(legacy) && legacy !== locale) {
    location.replace(target(urls.get(legacy)).href);
    return;
  }
  if (query.has("lang")) {
    const url = new URL(location.href);
    url.searchParams.delete("lang");
    history.replaceState(null, "", url);
  }
  let saved;
  try {
    saved = localStorage.getItem("tidytube-website-language");
  } catch {
    /* Optional preference. */
  }
  const suggested = [saved, ...(navigator.languages || [navigator.language])]
    .map(resolve)
    .find((value) => urls.has(value));

  const language = document.querySelector(".lp-language");
  const trigger = document.querySelector("#language-trigger");
  const menu = document.querySelector("#language-menu");
  const current = document.querySelector("#language-current");
  current.textContent = urls.get(locale).textContent;
  trigger.setAttribute(
    "aria-label",
    `${settings.language}: ${current.textContent}`,
  );
  menu.setAttribute("aria-label", settings.language);

  // Keep real hyperlinks in the menu and in the static language navigation.
  const options = Array.from(urls, ([id, source]) => {
    const option = source.cloneNode(true);
    option.setAttribute("role", "option");
    option.tabIndex = -1;
    option.setAttribute("aria-selected", String(id === locale));
    option.addEventListener("click", () => {
      option.href = target(source).href;
      try {
        localStorage.setItem("tidytube-website-language", id);
      } catch {
        /* Links remain usable without storage. */
      }
    });
    menu.append(option);
    return option;
  });
  function closeLanguages(restoreFocus = false) {
    menu.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
    if (restoreFocus) trigger.focus({ preventScroll: true });
  }
  function openLanguages() {
    menu.hidden = false;
    trigger.setAttribute("aria-expanded", "true");
    const option = options.find(
      (a) => a.dataset.locale === (suggested || locale),
    );
    option.focus({ preventScroll: true });
    option.scrollIntoView?.({ block: "nearest" });
  }
  trigger.addEventListener("click", () =>
    menu.hidden ? openLanguages() : closeLanguages(),
  );
  trigger.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      openLanguages();
    }
  });
  menu.addEventListener("keydown", (event) => {
    const index = options.indexOf(document.activeElement);
    let next;
    if (event.key === "ArrowDown") next = (index + 1) % options.length;
    if (event.key === "ArrowUp")
      next = (index - 1 + options.length) % options.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = options.length - 1;
    if (next !== undefined) {
      event.preventDefault();
      options[next].focus();
    }
    if (event.key === " " && index >= 0) {
      event.preventDefault();
      options[index].click();
    }
    if (event.key === "Escape") {
      event.preventDefault();
      closeLanguages(true);
    }
    if (event.key === "Tab") closeLanguages(true);
  });
  document.addEventListener("pointerdown", (event) => {
    if (!language.contains(event.target)) closeLanguages();
  });
  language.addEventListener("focusout", (event) => {
    if (!language.contains(event.relatedTarget)) closeLanguages();
  });
  trigger.hidden = false;

  const pro = document.querySelector("#pro-modal");
  const policy = document.querySelector("#policy-dialog");
  function openDialog(dialog) {
    dialog.showModal();
    dialog.querySelector("h2").focus({ preventScroll: true });
    document.documentElement.classList.add("dialog-open");
  }
  function openPolicy(kind) {
    if (!Object.hasOwn(settings.policies, kind)) return;
    const [title, copy] = settings.policies[kind];
    document.querySelector("#policy-title").textContent = title;
    document.querySelector("#policy-copy").textContent = copy;
    openDialog(policy);
  }
  document
    .querySelectorAll("[data-open-pro]")
    .forEach((button) =>
      button.addEventListener("click", () => openDialog(pro)),
    );
  document
    .querySelectorAll("[data-policy]")
    .forEach((button) =>
      button.addEventListener("click", () => openPolicy(button.dataset.policy)),
    );
  document.querySelectorAll("dialog").forEach((dialog) => {
    const close = dialog.querySelector("[data-close-modal]");
    close.setAttribute("aria-label", settings.close);
    close.addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (event) => {
      const rect = dialog.getBoundingClientRect();
      if (
        event.target === dialog &&
        (event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom)
      )
        dialog.close();
    });
    dialog.addEventListener("close", () =>
      document.documentElement.classList.remove("dialog-open"),
    );
  });
  if (query.has("policy")) openPolicy(query.get("policy"));
})();
