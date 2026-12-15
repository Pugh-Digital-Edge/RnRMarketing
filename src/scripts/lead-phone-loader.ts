// Country metadata is only needed by lead forms. Keep it out of the initial
// bundle on articles, case studies and pages with a closed chat or distant form.
const forms = Array.from(document.querySelectorAll<HTMLFormElement>("[data-lead-phone-form]"));
if (forms.length) {
  const events = new AbortController();
  const options = { signal: events.signal };
  let observer: IntersectionObserver | undefined;
  let pending: Promise<boolean> | undefined;

  // The module sets up every form synchronously when it runs. Use a single
  // import even when scrolling, opening chat and focusing all happen together.
  const load = () => pending ??= import("./lead-phone-form").then(() => {
    observer?.disconnect();
    events.abort();
    return true;
  }, () => {
    pending = undefined;
    return false;
  });
  const prepare = () => { void load(); };

  if ("IntersectionObserver" in window) {
    observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) prepare();
    }, { rootMargin: "350px 0px" });
  }

  for (const form of forms) {
    // Do not allow an autofill/Enter submission to bypass validation or the
    // receipt handler while the module is still on its way.
    let queued = false;
    form.addEventListener("submit", async event => {
      if (event.defaultPrevented) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (queued) return;
      queued = true;
      const ready = await load();
      queued = false;
      if (ready) {
        if (form.isConnected) form.requestSubmit(event.submitter);
      } else {
        const status = form.querySelector<HTMLElement>("[data-form-status]");
        if (status) status.textContent = "Your message hasn’t been sent. Check your connection and reload the page to try again.";
      }
    }, { ...options, capture: true });

    form.addEventListener("focusin", prepare, options);
    form.addEventListener("pointerdown", prepare, options);
    form.addEventListener("input", prepare, options);
    const chat = form.closest<HTMLDetailsElement>("[data-custom-chat]");
    if (chat) {
      chat.addEventListener("toggle", () => { if (chat.open) prepare(); }, options);
    } else {
      observer?.observe(form);
    }
    if (!observer || chat?.open || form.contains(document.activeElement) || form.hasAttribute("data-request-receipt")) prepare();
  }
}
