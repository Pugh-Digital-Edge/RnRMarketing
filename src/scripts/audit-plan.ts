import type { AuditReport } from "./website-audit";

export type Assignment = { owner: string; due: string; done: boolean };
type Plan = { report: AuditReport; sample: boolean; tasks: Assignment[]; revision: number };

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className = "", text = "") {
  const el = document.createElement(tag);
  el.className = className;
  el.textContent = text;
  return el;
}

export function setupActionPlan(app: HTMLElement) {
  const get = <T extends HTMLElement = HTMLElement>(key: string) => app.querySelector<T>("[data-plan-" + key + "]")!;
  const top = get<HTMLButtonElement>("download");
  const bottom = get<HTMLButtonElement>("save");
  const image = get<HTMLButtonElement>("image");
  const progress = get("progress");
  const segments = get("segments");
  const panel = app.querySelector<HTMLElement>("[data-audit-report]")!;
  const fixes = app.querySelector<HTMLElement>("[data-report-fixes]")!;

  // Reports never acquire assignment data. A cached response can restore its
  // work, but a different scan (even of the same domain) gets a new plan.
  const drafts = new WeakMap<AuditReport, Assignment[]>();
  let current: Plan | null = null;
  const dates: HTMLInputElement[] = [];

  function buttons(busy?: "pdf" | "image") {
    top.disabled = bottom.disabled = image.disabled = Boolean(busy);
    get("label").textContent = busy === "pdf" ? "Preparing PDF…" : current?.sample ? "Download sample (PDF)" : "Download my plan (PDF)";
    get("save-label").textContent = busy === "pdf" ? "Preparing PDF…" : "Save plan (PDF)";
    get("image-label").textContent = busy === "image" ? "Preparing image…" : "Save summary image";
  }

  function clearMessages() {
    get("status").textContent = "";
    get("export-status").textContent = "";
  }

  function close() {
    current = null;
    dates.length = 0;
    get("jumps").hidden = get("review").hidden = true;
    top.hidden = progress.hidden = get("export").hidden = true;
    fixes.replaceChildren();
    segments.replaceChildren();
    clearMessages();
    buttons();
  }

  function updateCount(plan: Plan) {
    const count = plan.tasks.filter(item => item.done).length;
    get("count").textContent = count + " of " + plan.tasks.length + " complete";
  }

  function open(report: AuditReport, sample: boolean) {
    close();
    const tasks = drafts.get(report) ?? report.fixes.map(() => ({ owner: "", due: "", done: false }));
    drafts.set(report, tasks);
    current = { report, sample, tasks, revision: 0 };
    get("jumps").hidden = false;
    get("review").hidden = sample;
    top.hidden = progress.hidden = get("export").hidden = false;
    buttons();
    updateCount(current);
  }

  function addFields(item: HTMLElement, body: HTMLElement, index: number) {
    const plan = current;
    if (!plan) return;
    const task = plan.tasks[index];
    const number = String(index + 1);
    const group = element("div", "wa-assign");
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", "Step " + number + " assignment");
    const field = (type: string, label: string) => {
      const wrapper = element("label", "wa-task-" + type);
      const input = element("input");
      input.type = type;
      input.autocomplete = "off";
      input.setAttribute("aria-label", "Step " + number + " " + label);
      if (type === "checkbox") wrapper.append(input, element("span", "", label));
      else wrapper.append(element("span", "", label), input);
      group.append(wrapper);
      return input;
    };
    const owner = field("text", "Assigned to");
    owner.placeholder = "Name or team";
    owner.maxLength = 30;
    owner.spellcheck = false;
    owner.value = task.owner;
    const due = field("date", "Due date");
    due.max = "9999-12-31";
    due.value = task.due;
    dates.push(due);
    const done = field("checkbox", "Done");
    done.checked = task.done;
    const print = element("p", "wa-task-print");
    print.setAttribute("aria-hidden", "true");
    const segment = element("span");
    segments.append(segment);
    const sync = () => {
      item.dataset.done = segment.dataset.done = String(task.done);
      print.textContent = [task.owner.trim() && "Assigned to " + task.owner.trim(), task.due && "Due " + task.due, task.done && "Complete"].filter(Boolean).join(" · ");
    };
    const edit = () => {
      if (plan !== current) return;
      const wasDone = task.done;
      task.owner = owner.value.slice(0, 30);
      task.due = /^\d{4}-\d{2}-\d{2}$/.test(due.value) ? due.value : "";
      task.done = done.checked;
      plan.revision++;
      clearMessages();
      sync();
      if (wasDone !== task.done) updateCount(plan);
    };
    owner.addEventListener("input", edit);
    due.addEventListener("input", edit);
    done.addEventListener("change", edit);
    body.append(group, print);
    sync();
  }

  async function artwork() {
    const logo = get<HTMLImageElement>("logo");
    await logo.decode();
    const canvas = element("canvas");
    canvas.width = 600;
    canvas.height = 200;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Missing report artwork");
    context.drawImage(logo, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/png");
  }

  // Export an immutable snapshot of this report. Never download a stale file
  // after a URL change, a switch to the sample, or a mid-export edit.
  async function save(format: "pdf" | "image", atTop = false) {
    const plan = current;
    if (!plan || panel.hidden || top.disabled) return;
    const { report, sample, revision } = plan;
    const message = get(atTop ? "status" : "export-status");
    clearMessages();
    if (format === "pdf" && dates.some(input => !input.reportValidity())) {
      message.textContent = "Finish entering the due date or clear it, then try again.";
      return;
    }
    buttons(format);
    try {
      let blob: Blob, filename: string;
      if (format === "pdf") {
        const snapshot = plan.tasks.map(task => ({ ...task }));
        const { createActionPlan } = await import("../libs/audit-action-plan");
        if (plan !== current) return;
        const file = await createActionPlan(report, sample, await artwork(), snapshot);
        blob = new Blob([file.bytes], { type: "application/pdf" });
        filename = file.filename;
      } else {
        // Only these public fields can appear in the image. No DOM snapshot
        // of the page, email form, assignments, due dates or URL parameters.
        const { createPlanImage } = await import("../libs/audit-plan-image");
        if (plan !== current) return;
        const file = await createPlanImage({
          host: sample ? "example.test" : new URL(report.url).hostname,
          sample, score: report.score,
          steps: report.fixes.map(({ title, action }) => ({ title, action })),
        }, await artwork());
        blob = file.blob;
        filename = file.filename;
      }
      if (plan !== current || panel.hidden) return;
      if (format === "pdf" && revision !== plan.revision) {
        message.textContent = "You edited this plan. Download again to include your changes.";
        return;
      }
      const link = element("a");
      link.download = filename;
      const href = URL.createObjectURL(blob);
      link.href = href;
      try { link.click(); } finally { window.setTimeout(() => URL.revokeObjectURL(href), 60_000); }
    } catch {
      if (plan === current) message.textContent = format === "pdf"
        ? "Couldn’t create the PDF. Choose Print, then Save as PDF."
        : "Couldn’t create the image. Try again or save the PDF.";
    } finally {
      if (plan === current) buttons();
    }
  }

  top.addEventListener("click", () => save("pdf", true));
  bottom.addEventListener("click", () => save("pdf"));
  image.addEventListener("click", () => save("image"));
  return { open, close, addFields };
}
