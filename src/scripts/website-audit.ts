/** Public audit UI. Job credentials live in this tab's memory only. */
type Evidence = { url: string; text: string };
type Category = { id: string; label: string; score: number | null; summary: string };
type Check = { id: string; category: string; label: string; status: "pass" | "fail" | "unknown"; evidence: Evidence[]; recommendation: string };
type Fix = { title: string; why: string; action: string; doneWhen: string; evidence: Evidence[] };
export type AuditReport = { version: 1; url: string; service: string; area: string; generatedAt: string; score: number | null; categories: Category[]; checks: Check[]; fixes: Fix[]; pages: { url: string; status: "checked" | "unavailable"; reason?: string }[]; limitations: string[] };
type Job = { jobId: string; accessToken: string };
type JobResponse = Partial<Job> & { status?: "queued" | "running" | "complete" | "failed"; cached?: boolean; report?: unknown; message?: string; error?: string };
type Fixture = { url: string; label: string; service: string; area: string };
type Config = { enabled: boolean; reportEnabled: boolean; botSiteKey?: string; mode: "disabled" | "live" | "local" | "homepage"; localPreview?: boolean; fixtures?: Fixture[]; csrfToken?: string; message?: string };
type BotOptions = { sitekey: string; action: string; size: string; callback: (token: string) => void; "expired-callback": () => void; "timeout-callback": () => void; "error-callback": () => void };
type BotAPI = { render: (container: HTMLElement, options: BotOptions) => string; reset: (id: string) => void; remove?: (id: string) => void };
type AuditWindow = Window & { turnstile?: BotAPI; rrAuditBotReady?: () => void; rrAuditReportLink?: { jobId: string; accessToken: string } };

const AUDIT_ENDPOINT = "/.netlify/functions/website-audit";
const REPORT_ENDPOINT = "/.netlify/functions/audit-report";
const MAX_POLL_ATTEMPTS = 24;
const POLL_DEADLINE_MS = 120_000;
const LOCAL_BOT_TOKEN = "local-preview";
const PUBLIC_PREVIEW_NOTICE = "The scanner is temporarily unavailable. Try again shortly, see a sample or request a personal review below.";

/** A server flag alone must never enable the local bypass on a public hostname. */
export function isTrustedLocalPreview(hostname: string, value: unknown): boolean {
  const config = objectValue(value);
  return ["localhost", "127.0.0.1", "[::1]"].includes(hostname) && config.mode === "local" && config.localPreview === true && config.enabled === true;
}

export function localReportHref(value: unknown, origin: string): string | null {
  if (typeof value !== "string" || value.length > 2048 || !value.trim()) return null;
  try {
    const url = new URL(value, origin);
    return url.origin === origin && !url.username && !url.password && /^\/__audit-preview\/outbox\/[a-zA-Z0-9_-]+\/?$/.test(url.pathname) && !url.search && !url.hash ? url.pathname : null;
  } catch { return null; }
}

function previewFixtures(value: unknown): Fixture[] {
  return arrayValue(value, 20).flatMap(item => {
    const fixture = objectValue(item);
    try {
      const url = new URL(stringValue(fixture.url, 2048));
      const label = stringValue(fixture.label, 160), service = stringValue(fixture.service, 160), area = stringValue(fixture.area, 120);
      if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || !label || !service || area.length < 2) return [];
      return [{ url: url.href, label, service, area }];
    } catch { return []; }
  });
}

export function normalizeAuditUrl(value: string): string {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 2048) throw new Error("Enter your public website homepage.");
  const input = /^[a-z][a-z\d+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const authority = input.match(/^https?:\/\/([^/?#]+)/i)?.[1];
  if (!authority || /[@%:\[\]\\\s]/.test(authority)) throw new Error("Enter a public website domain without a password, port or IP address.");
  let url: URL;
  try { url = new URL(input); }
  catch { throw new Error("Enter a valid website address, such as https://yourcompany.com."); }
  if (!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(url.hostname) || url.hostname.length > 253) {
    throw new Error("Enter a public website domain, such as yourcompany.com.");
  }
  // Never send pasted query strings, page paths or fragments to the server.
  return `${url.origin}/`;
}

/** Retry-After can be an HTTP date or seconds. Never poll before the server asks. */
export function auditRetryDelay(value: string | null, now = Date.now()): number {
  if (!value) return 2500;
  if (/^\d+(?:\.\d+)?$/.test(value.trim())) return Math.max(1000, Number(value) * 1000);
  const date = Date.parse(value);
  return Number.isFinite(date) ? Math.max(1000, date - now) : 2500;
}

function stringValue(value: unknown, max = 4000): string { return typeof value === "string" ? value.slice(0, max) : ""; }
function objectValue(value: unknown): Record<string, unknown> { return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {}; }
function scoreValue(value: unknown): number | null { return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 100 ? Math.round(value) : null; }
function arrayValue(value: unknown, max: number): unknown[] { return Array.isArray(value) ? value.slice(0, max) : []; }
function evidenceValue(value: unknown): Evidence[] { return arrayValue(value, 8).map(item => { const entry = objectValue(item); return { url: stringValue(entry.url, 2048), text: stringValue(entry.text, 1800) }; }); }

export function parseAuditReport(value: unknown): AuditReport {
  const report = objectValue(value);
  if (report.version !== 1 || typeof report.url !== "string" || !report.url.trim() ||
      !Array.isArray(report.checks) || !report.checks.length || !Array.isArray(report.categories) || !report.categories.length ||
      !Array.isArray(report.fixes) || report.fixes.length < 3 || !Array.isArray(report.pages) || !report.pages.length) {
    throw new Error("The scanner returned an incomplete report. Please try checking its status again.");
  }
  return {
    version: 1, url: stringValue(report.url, 2048), service: stringValue(report.service, 160), area: stringValue(report.area, 160), generatedAt: stringValue(report.generatedAt, 80), score: scoreValue(report.score),
    categories: arrayValue(report.categories, 12).map(item => { const category = objectValue(item); return { id: stringValue(category.id, 100), label: stringValue(category.label, 180), score: scoreValue(category.score), summary: stringValue(category.summary) }; }),
    checks: arrayValue(report.checks, 80).map(item => { const check = objectValue(item); return { id: stringValue(check.id, 100), category: stringValue(check.category, 100), label: stringValue(check.label, 250), status: check.status === "pass" || check.status === "fail" ? check.status : "unknown", evidence: evidenceValue(check.evidence), recommendation: stringValue(check.recommendation) }; }),
    fixes: arrayValue(report.fixes, 3).map(item => { const fix = objectValue(item); return { title: stringValue(fix.title, 250), why: stringValue(fix.why), action: stringValue(fix.action), doneWhen: stringValue(fix.doneWhen, 250), evidence: evidenceValue(fix.evidence) }; }),
    pages: arrayValue(report.pages, 15).map(item => { const page = objectValue(item); return { url: stringValue(page.url, 2048), status: page.status === "checked" ? "checked" : "unavailable", reason: stringValue(page.reason, 1200) }; }),
    limitations: arrayValue(report.limitations, 20).map(item => stringValue(item, 1600)),
  };
}

class AuditRequestError extends Error {
  constructor(message: string, public retryAfter = 0, public status = 0, public code = "") { super(message); }
}

function waitMessage(ms: number) {
  if (ms >= 3_600_000) return `Try again after ${new Date(Date.now() + ms).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}.`;
  const minutes = Math.ceil(ms / 60_000);
  if (ms > 60_000) return `Please wait ${minutes} minutes before trying again.`;
  const seconds = Math.ceil(ms / 1000);
  return `Please wait ${seconds} second${seconds === 1 ? "" : "s"} before trying again.`;
}

export function setupWebsiteAudit(root: ParentNode = document) {
  const app = root.querySelector<HTMLElement>("[data-website-audit]");
  if (!app || app.dataset.auditManaged === "true") return;
  app.dataset.auditManaged = "true";
  const get = <T extends HTMLElement>(selector: string) => {
    const element = app.querySelector<T>(selector);
    if (!element) throw new Error(`Missing audit element: ${selector}`);
    return element;
  };
  const form = get<HTMLFormElement>("[data-audit-form]");
  const scanButton = get<HTMLButtonElement>("[data-audit-submit]");
  const sampleButton = get<HTMLButtonElement>("[data-audit-sample]");
  const stopButton = get<HTMLButtonElement>("[data-audit-stop]");
  const printButton = get<HTMLButtonElement>("[data-audit-print]");
  const download = get<HTMLButtonElement>("[data-plan-download]");
  const downloadLabel = get("[data-plan-label]");
  const downloadStatus = get("[data-plan-status]");
  const reviewPanel = get("#personal-review");
  const reviewHome = get("[data-review-home]");
  const reviewSlot = get("[data-review-slot]");
  const expandButton = get<HTMLButtonElement>("[data-audit-expand]");
  const scope = get<HTMLDetailsElement>(".wa-scope-details");
  const availability = get("[data-audit-availability]");
  const error = get("[data-audit-error]");
  const urlInput = get<HTMLInputElement>("#audit-url");
  const serviceInput = get<HTMLSelectElement>("#audit-service");
  const areaInput = get<HTMLInputElement>("#audit-area");
  const fixtureInput = get<HTMLSelectElement>("[data-audit-fixture]");
  const progress = get("[data-audit-progress]");
  const progressTitle = get("#audit-progress-title");
  const progressText = get("[data-audit-progress-text]");
  const resume = get("[data-audit-resume]");
  const resumeText = get("[data-audit-resume-text]");
  const resumeButton = get<HTMLButtonElement>("[data-audit-check-again]");
  const reportPanel = get("[data-audit-report]");
  const reportHeading = get("#audit-report-title");
  const emailForm = get<HTMLFormElement>("[data-audit-email-form]");
  const emailButton = get<HTMLButtonElement>("[data-audit-email-submit]");
  const emailInput = get<HTMLInputElement>("#audit-email");
  const consentInput = get<HTMLInputElement>("#audit-marketing");
  const emailStatus = get("[data-audit-email-status]");
  const emailError = get("[data-audit-email-error]");
  const scanBot = get("[data-audit-bot='scan']");
  const reportBot = get("[data-audit-bot='report']");
  const retryScan = get<HTMLButtonElement>("[data-audit-retry-scan]");
  const retryReport = get<HTMLButtonElement>("[data-audit-retry-report]");
  const browser = window as AuditWindow;
  let initialReportLink = browser.rrAuditReportLink;
  let configurationReady = false;
  delete browser.rrAuditReportLink;
  let config: Config = { enabled: false, reportEnabled: false, mode: "disabled" };
  let job: Job | null = null;
  let scanBusy = false;
  let emailBusy = false;
  let showingSample = false;
  let emailDelivered = false;
  let emailUnconfirmed = false;
  let emailReadyAt = 0;
  let emailCooldownTimer: number | undefined;
  let checksToRestore: HTMLDetailsElement[] | null = null;
  let checkDetails: HTMLDetailsElement[] = [];
  let stepDetails: HTMLDetailsElement[] = [];
  let sequence = 0;
  let requestController: AbortController | null = null;
  let pollingTimer: number | undefined;
  let retryTimer: number | undefined;
  let cooldownTimer: number | undefined;
  let scanReadyAt = 0;
  let resumeAt = 0;
  let nextPollAt = 0;
  let scanToken = "";
  let reportToken = "";
  let scanWidget: string | undefined;
  let reportWidget: string | undefined;
  let botLoading: Promise<void> | undefined;

  const node = <K extends keyof HTMLElementTagNameMap>(tag: K, text = "", className = "") => {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (className) element.className = className;
    return element;
  };
  const showError = (element: HTMLElement, message = "") => { element.textContent = message; element.hidden = !message; };
  const localMode = () => config.mode === "local";
  const homepageMode = () => config.mode === "homepage";
  // Keep one result for repeat clicks in this tab. No browser storage or analytics.
  let lastScan: { url: string; report: AuditReport; expires: number } | undefined;
  let plan: { report: AuditReport; sample: boolean } | null = null;
  const closeReport = () => {
    plan = null;
    reportPanel.hidden = true;
    if (reviewPanel.parentElement === reviewSlot) reviewHome.append(reviewPanel);
  };
  const reviewWebsite = app.querySelector<HTMLInputElement>("#wa-website");
  let prefilledWebsite = "";
  const offerReview = (url: string) => {
    if (!reviewWebsite || (reviewWebsite.value && reviewWebsite.value !== prefilledWebsite)) return;
    prefilledWebsite = new URL(url).origin;
    reviewWebsite.value = prefilledWebsite;
  };
  const postHeaders = (): Record<string, string> => ({ "Content-Type": "application/json", ...(localMode() && config.csrfToken ? { "X-Audit-Preview-CSRF": config.csrfToken } : {}) });
  const selectedFixture = () => config.fixtures?.[Number(fixtureInput.value)];
  const updateButtons = () => {
    sampleButton.disabled = emailBusy;
    if (homepageMode()) {
      scanButton.setAttribute("aria-busy", String(scanBusy));
      scanButton.firstElementChild!.textContent = scanBusy ? "Scanning your homepage…" : "Scan my website";
      urlInput.readOnly = scanBusy;
    }
    scanButton.disabled = !config.enabled || (!homepageMode() && !scanToken) || scanBusy || emailBusy || Date.now() < scanReadyAt || (localMode() && !selectedFixture());
    emailButton.disabled = showingSample || !job || !config.reportEnabled || !reportToken || emailBusy || emailDelivered || emailUnconfirmed || Date.now() < emailReadyAt;
    emailInput.disabled = emailBusy || emailUnconfirmed;
    consentInput.disabled = localMode() || emailBusy || emailUnconfirmed;
  };
  const clearDelivery = () => {
    emailInput.value = "";
    consentInput.checked = false;
    emailDelivered = false;
    emailUnconfirmed = false;
    emailStatus.textContent = "";
    showError(emailError);
  };
  const syncExpandLabel = () => {
    expandButton.textContent = checkDetails.every(detail => detail.open) ? "Collapse all checks" : "Expand all checks";
  };
  expandButton.addEventListener("click", () => {
    const open = !checkDetails.every(detail => detail.open);
    for (const detail of checkDetails) detail.open = open;
    syncExpandLabel();
  });
  // Include every check, page and limitation in the print copy, then restore
  // the reader’s disclosure state even when the print dialog is cancelled.
  window.addEventListener("beforeprint", () => {
    if (reportPanel.hidden || checksToRestore) return;
    checksToRestore = [...checkDetails, ...stepDetails, scope].filter(detail => !detail.open);
    for (const detail of checksToRestore) detail.open = true;
  });
  window.addEventListener("afterprint", () => {
    if (!checksToRestore) return;
    for (const detail of checksToRestore) detail.open = false;
    checksToRestore = null;
    syncExpandLabel();
  });
  printButton.addEventListener("click", () => { if (!reportPanel.hidden) browser.print(); });
  // Generate the file locally, loading the PDF engine only on an explicit
  // download. A different report or a changed URL invalidates a pending file.
  download.addEventListener("click", async () => {
    const current = plan;
    if (!current || reportPanel.hidden || download.disabled) return;
    download.disabled = true;
    downloadLabel.textContent = "Preparing PDF…";
    downloadStatus.textContent = "";
    try {
      const { createActionPlan } = await import("../libs/audit-action-plan");
      if (plan !== current) return;
      // Reuse the original, same-origin print logo at print resolution.
      const logo = get<HTMLImageElement>("[data-plan-logo]");
      await logo.decode();
      const canvas = node("canvas");
      canvas.width = logo.width || 600;
      canvas.height = logo.height || 200;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Missing report artwork");
      context.drawImage(logo, 0, 0, canvas.width, canvas.height);
      const file = await createActionPlan(current.report, current.sample, canvas.toDataURL("image/png"));
      if (plan !== current || reportPanel.hidden) return;
      const link = node("a");
      link.download = file.filename;
      const href = URL.createObjectURL(new Blob([file.bytes], { type: "application/pdf" }));
      link.href = href;
      try { link.click(); } finally { window.setTimeout(() => URL.revokeObjectURL(href), 60_000); }
    } catch {
      if (plan === current) downloadStatus.textContent = "Couldn’t create the PDF. Choose Print, then Save as PDF.";
    } finally {
      if (plan === current) {
        download.disabled = false;
        downloadLabel.textContent = current.sample ? "Download sample (PDF)" : "Download my plan (PDF)";
      }
    }
  });
  const resetBot = (kind: "scan" | "report") => {
    const id = kind === "scan" ? scanWidget : reportWidget;
    const token = localMode() ? LOCAL_BOT_TOKEN : "";
    if (kind === "scan") scanToken = token; else reportToken = token;
    if (id !== undefined) { try { browser.turnstile?.reset(id); } catch { /* Expired widgets remain disabled. */ } }
    updateButtons();
  };
  const stopPolling = () => {
    sequence += 1;
    requestController?.abort();
    requestController = null;
    if (pollingTimer !== undefined) window.clearTimeout(pollingTimer);
    pollingTimer = undefined;
    nextPollAt = 0;
    scanBusy = false;
    progress.hidden = true;
    progress.setAttribute("aria-busy", "false");
    updateButtons();
  };
  const focusReport = () => { reportPanel.scrollIntoView({ behavior: "auto", block: "start" }); reportHeading.focus({ preventScroll: true }); };
  let evidenceOrigin = "";
  const safeLink = (url: string) => {
    try {
      const parsed = new URL(url);
      return ["http:", "https:"].includes(parsed.protocol) && !parsed.username && !parsed.password && parsed.origin === evidenceOrigin ? parsed.href : null;
    } catch { return null; }
  };
  const evidenceList = (items: Evidence[]) => {
    const list = node("ul", "", "wa-evidence");
    for (const item of items) {
      const li = node("li", item.text);
      const source = node("span", "", "wa-evidence-source");
      const href = safeLink(item.url);
      if (href && !showingSample && !localMode()) {
        const link = node("a", item.url);
        link.href = href; link.target = "_blank"; link.rel = "noopener noreferrer";
        source.append(link);
      } else source.textContent = item.url;
      li.append(source); list.append(li);
    }
    return list;
  };

  const loadBot = (): Promise<void> => {
    if (browser.turnstile) return Promise.resolve();
    if (botLoading) return botLoading;
    botLoading = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      const timeout = window.setTimeout(() => { script.remove(); reject(new Error("Verification took too long. Check your connection and try again.")); }, 15_000);
      browser.rrAuditBotReady = () => { window.clearTimeout(timeout); resolve(); };
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?onload=rrAuditBotReady&render=explicit";
      script.async = true; script.defer = true;
      script.onerror = () => { window.clearTimeout(timeout); script.remove(); reject(new Error("Verification could not load. Allow the security check and try again.")); };
      document.head.append(script);
    });
    return botLoading;
  };
  const mountBot = async (kind: "scan" | "report") => {
    if (localMode()) { resetBot(kind); return; }
    if (!config.enabled || !config.botSiteKey || (kind === "report" && (!config.reportEnabled || showingSample))) return;
    const container = kind === "scan" ? scanBot : reportBot;
    const retry = kind === "scan" ? retryScan : retryReport;
    const notice = kind === "scan" ? error : emailError;
    const failed = (message: string) => {
      if (kind === "scan") scanToken = ""; else reportToken = "";
      retry.hidden = false;
      showError(notice, message);
      updateButtons();
    };
    if ((kind === "scan" ? scanWidget : reportWidget) !== undefined) return;
    container.hidden = false;
    try {
      await loadBot();
      if (!config.enabled || (kind === "report" && (showingSample || emailForm.hidden))) return;
      if (!browser.turnstile) throw new Error("Verification could not start. Try again.");
      const widget = browser.turnstile.render(container, {
        sitekey: config.botSiteKey, action: kind === "scan" ? "website_audit" : "audit_report", size: container.clientWidth > 0 && container.clientWidth < 300 ? "compact" : "flexible",
        callback(token) {
          if (kind === "scan") scanToken = token; else reportToken = token;
          if (!retry.hidden) showError(notice);
          retry.hidden = true;
          updateButtons();
        },
        "expired-callback"() { failed("Verification expired. Complete a new check to continue."); resetBot(kind); },
        "timeout-callback"() { failed("Verification timed out. Complete a new check to continue."); },
        "error-callback"() { failed("Verification could not finish. Check your connection and try again."); },
      });
      if (typeof widget !== "string" || !widget) throw new Error("Verification could not start. Try again.");
      if (kind === "scan") scanWidget = widget; else reportWidget = widget;
    } catch {
      botLoading = undefined;
      failed("Verification is unavailable. Check your connection, allow the verification script and try again.");
    }
  };
  const retryVerification = (kind: "scan" | "report") => {
    const retry = kind === "scan" ? retryScan : retryReport;
    if (retry.hidden || localMode() || !config.enabled) return;
    retry.hidden = true;
    showError(kind === "scan" ? error : emailError);
    const id = kind === "scan" ? scanWidget : reportWidget;
    if (id !== undefined) {
      try { browser.turnstile?.remove?.(id); } catch { /* Rebuild the unavailable widget below. */ }
    }
    if (kind === "scan") scanWidget = undefined; else reportWidget = undefined;
    void mountBot(kind);
  };
  retryScan.addEventListener("click", () => retryVerification("scan"));
  retryReport.addEventListener("click", () => retryVerification("report"));

  const renderReport = (report: AuditReport, sample: boolean) => {
    showingSample = sample;
    clearDelivery();
    retryReport.hidden = true;
    app.dataset.hasEmail = String(!sample && config.reportEnabled);
    try { evidenceOrigin = new URL(report.url).origin; } catch { evidenceOrigin = ""; }
    reportPanel.hidden = false;
    plan = (sample || homepageMode()) && !localMode() ? { report, sample } : null;
    download.hidden = !plan;
    download.disabled = false;
    downloadStatus.textContent = "";
    downloadLabel.textContent = sample ? "Download sample (PDF)" : "Download my plan (PDF)";
    // Reuse the same opt-in form and its receipt. The URL-only scan never
    // submits it. Outside the results it remains reachable from the hero.
    const reviewTarget = !sample && homepageMode() ? reviewSlot : reviewHome;
    if (reviewPanel.parentElement !== reviewTarget) reviewTarget.append(reviewPanel);
    get("[data-plan-invite]").hidden = !sample || !homepageMode();
    reportHeading.textContent = sample ? "Sample website snapshot." : homepageMode() ? "Your homepage audit." : localMode() ? "Local fixture website snapshot." : "Your website snapshot.";
    get("#audit-email-title").textContent = sample || !config.reportEnabled ? "About report delivery." : localMode() ? "Keep a local report copy." : "Send the report to your inbox.";
    get("[data-report-kind]").textContent = sample ? "Sample report / fictional website" : homepageMode() ? "" : localMode() ? "Local fixture scan / actual HTML" : "Website audit / public HTML";
    get("[data-report-demo]").hidden = !sample;
    get("[data-report-local]").hidden = sample || !localMode();
    const date = report.generatedAt ? new Date(report.generatedAt) : null;
    const site = homepageMode() && !sample ? new URL(report.url).hostname : report.url;
    const checkedOn = date && !Number.isNaN(date.valueOf()) ? date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "";
    get("[data-report-context]").textContent = [site, plan ? "" : [report.service,report.area].filter(Boolean).join(" · "), checkedOn && `Checked ${checkedOn}`].filter(Boolean).join(" · ");
    get("[data-report-score]").textContent = report.score === null ? "—" : String(report.score);
    const checked = report.checks.filter(check => check.status !== "unknown").length;
    const unknown = report.checks.length - checked;
    const gaps = report.checks.filter(check => check.status === "fail").length;
    get("[data-plan-intro]").textContent = sample ? "Try the fillable PDF. Assign each step to someone on your team and check it off when it works." :
      !plan ? "Review these priorities with the person who manages your website." :
      gaps === 0 && !unknown ? "All 12 checks passed. Try these three tests to see what happens when a homeowner needs help." :
      gaps === 1 ? "Start with the gap we found. Then check what a homeowner sees when they need help." :
      gaps === 2 ? "Start with the two changes below. Then try the last check with your team." :
      "Start here to help homeowners see what you do, where you work and how to reach you.";
    get("[data-report-score-caption]").textContent = report.score === null ? "Not enough evidence to score." : unknown ? `${checked} checks assessed · ${unknown} unknown` : `${checked} checks assessed`;
    const categories = get("[data-report-categories]"); categories.replaceChildren();
    for (const category of report.categories) {
      const article = node("article", "", "wa-category");
      const heading = node("div", "", "wa-category-heading");
      heading.append(node("h3", category.label));
      heading.append(node("span", category.score === null ? "Unknown" : String(category.score), "wa-category-score"));
      const bar = node("div", "", "wa-category-bar"); bar.setAttribute("aria-hidden", "true");
      const fill = node("span"); fill.style.width = `${category.score ?? 0}%`; bar.append(fill);
      article.append(heading, node("p", category.summary), bar); categories.append(article);
    }
    const fixes = get("[data-report-fixes]"); fixes.replaceChildren();
    stepDetails = [];
    report.fixes.forEach((fix, index) => {
      const item = node("li", "", "wa-fix");
      const number = node("span", String(index + 1).padStart(2, "0"), "wa-fix-number");
      number.setAttribute("aria-hidden", "true");
      const step = node("div");
      step.append(node("h4", fix.title), node("p", fix.action, "wa-fix-action"));
      if (fix.doneWhen) {
        const test = node("p", "", "wa-done");
        test.append(node("strong", "You’re done when "), node("span", fix.doneWhen.charAt(0).toLowerCase() + fix.doneWhen.slice(1)));
        step.append(test);
      }
      const reason = node("details", "", "wa-reason");
      stepDetails.push(reason);
      const summary = node("summary", "Why this matters");
      summary.setAttribute("aria-label", `Why this matters for step ${index + 1}`);
      reason.append(summary, node("p", fix.why), evidenceList(fix.evidence));
      step.append(reason);
      item.append(number, step);
      fixes.append(item);
    });
    const checks = get("[data-report-checks]"); checks.replaceChildren();
    checkDetails = [];
    scope.open = false;
    for (const check of report.checks) {
      const detail = node("details", "", "wa-check");
      checkDetails.push(detail);
      detail.addEventListener("toggle", syncExpandLabel);
      const summary = node("summary");
      const state = check.status === "pass" ? "Present" : check.status === "fail" ? "Opportunity" : "Unknown";
      summary.append(node("span", state, `wa-check-state wa-state-${check.status}`), node("span", check.label));
      const body = node("div", "", "wa-check-body");
      body.append(node("p", check.recommendation), evidenceList(check.evidence)); detail.append(summary, body); checks.append(detail);
    }
    syncExpandLabel();
    const pages = get("[data-report-pages]"); pages.replaceChildren();
    for (const page of report.pages) pages.append(node("li", `${page.status === "checked" ? "Checked" : "Unavailable"} — ${page.url}${page.reason ? `: ${page.reason}` : ""}`));
    const limitations = get("[data-report-limitations]"); limitations.replaceChildren();
    for (const limitation of report.limitations) limitations.append(node("li", limitation));
    emailForm.hidden = sample || !config.reportEnabled;
    get("[data-report-delivery-note]").textContent = sample ? "Report delivery is unavailable for the sample. No email address is needed to explore it." : localMode() ? config.reportEnabled ? "Save this report to the local outbox to test the complete workflow. No email is sent and no HubSpot contact is created." : "Local report saving is not available in this setup. Your report is still available above." : config.reportEnabled ? "Get a copy of this report by email. Marketing updates are a separate, optional choice." : "Email delivery is not available in this setup. Your report is still available above.";
    if (!emailForm.hidden) resetBot("report");
    updateButtons();
    if (!emailForm.hidden) void mountBot("report");
    focusReport();
  };

  const request = async <T>(url: string, options: RequestInit = {}, ownController?: AbortController, timeoutMs = 20_000): Promise<{ data: T; retryAfter: number }> => {
    const controller = ownController ?? new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, { ...options, credentials: "same-origin", redirect: "error", referrerPolicy: "no-referrer", cache: "no-store", signal: controller.signal });
      let data: unknown;
      try { data = await response.json(); } catch { throw new AuditRequestError("The audit service did not return a usable response. Please try again."); }
      const delay = auditRetryDelay(response.headers.get("Retry-After"));
      if (!response.ok) {
        const body = objectValue(data);
        const message = stringValue(body.message, 600) || stringValue(body.error, 600) || "The audit service is unavailable. Please try again later.";
        throw new AuditRequestError(message, response.headers.has("Retry-After") ? delay : 0, response.status, stringValue(body.code, 80));
      }
      return { data: data as T, retryAfter: delay };
    } catch (cause) {
      if (cause instanceof AuditRequestError || controller.signal.aborted) throw cause;
      throw new AuditRequestError("We lost the connection. Check your internet access and try again.");
    } finally { window.clearTimeout(timeout); }
  };
  const requestHomepage = async (url: string, controller: AbortController, current: number) => {
    for (let attempt = 0; attempt < 2; attempt++) {
      const ticket = await request<{ token: string }>(AUDIT_ENDPOINT,
        { method: "POST", headers: { "X-Audit-Action": "homepage" } }, controller, 8000);
      if (current !== sequence || controller.signal.aborted) return;
      if (!ticket.data?.token || typeof ticket.data.token !== "string") throw new AuditRequestError(PUBLIC_PREVIEW_NOTICE);
      try {
        const result = await request<JobResponse>(AUDIT_ENDPOINT, {
          method: "POST", headers: { ...postHeaders(), "X-Audit-Token": ticket.data.token },
          body: JSON.stringify({ url }),
        }, controller);
        return result.data;
      } catch (cause) {
        // NEW_CONNECTION is issued before quota reservation or any homepage
        // fetch. Only that explicit rejection can safely restart the handshake.
        if (current !== sequence || controller.signal.aborted) return;
        if (attempt || !(cause instanceof AuditRequestError) || cause.status !== 401 ||
            cause.code !== "NEW_CONNECTION" || cause.retryAfter) throw cause;
      }
    }
  };
  const pauseWithJob = (message: string, delay = 0) => {
    delay = Math.max(delay, nextPollAt - Date.now());
    stopPolling();
    resume.hidden = false;
    resumeButton.hidden = !job;
    resumeAt = Date.now() + delay;
    resumeText.textContent = message;
    resumeButton.disabled = delay > 0;
    resume.focus({ preventScroll: true });
    if (retryTimer !== undefined) window.clearTimeout(retryTimer);
    if (delay > 0) retryTimer = window.setTimeout(() => { resumeButton.disabled = false; }, Math.min(delay, 2_147_483_647));
  };
  const setPhase = (status: "queued" | "running", delay: number) => {
    progressTitle.textContent = status === "queued" ? "Your scan is queued." : localMode() ? "Checking the fixture website." : "Checking your public pages.";
    const message = status === "queued" ? "Waiting for an available scanner." : localMode() ? "Reading included fixture HTML and collecting evidence on this machine." : "Reading public HTML and collecting evidence. Some pages may be unavailable.";
    const wait = delay > 3000 ? ` Next status check in ${Math.ceil(delay / 1000)} seconds.` : "";
    if (progressText.textContent !== message + wait) progressText.textContent = message + wait;
  };
  const pollJob = async (currentSequence: number, started: number, attempt = 0) => {
    if (!job || currentSequence !== sequence) return;
    if (attempt >= MAX_POLL_ATTEMPTS || Date.now() - started >= POLL_DEADLINE_MS) {
      pauseWithJob("This scan is taking longer than expected. Automatic checks have stopped. You can check its status again."); return;
    }
    requestController = new AbortController();
    try {
      const { data, retryAfter } = await request<JobResponse>(`${AUDIT_ENDPOINT}?jobId=${encodeURIComponent(job.jobId)}`, { headers: { Authorization: `Bearer ${job.accessToken}` } }, requestController);
      if (currentSequence !== sequence) return;
      if (data.status === "complete" && data.report) { const report = parseAuditReport(data.report); stopPolling(); resume.hidden = true; renderReport(report, false); return; }
      if (data.status === "failed") { stopPolling(); job = null; showError(error, data.message || data.error || "The scanner could not complete this website check. Try again or review the sample."); error.focus(); return; }
      if (data.status !== "queued" && data.status !== "running") throw new AuditRequestError("The scanner returned an unexpected status. You can check again.");
      setPhase(data.status, retryAfter);
      if (Date.now() - started + retryAfter >= POLL_DEADLINE_MS) { pauseWithJob(`The scanner asked us to wait ${Math.ceil(retryAfter / 1000)} seconds. Automatic checks have paused.`, retryAfter); return; }
      nextPollAt = Date.now() + retryAfter;
      pollingTimer = window.setTimeout(() => { void pollJob(currentSequence, started, attempt + 1); }, retryAfter);
    } catch (cause) {
      if (currentSequence !== sequence) return;
      if (cause instanceof AuditRequestError && [401, 403, 404, 410].includes(cause.status)) {
        stopPolling();
        job = null;
        resume.hidden = true;
        showError(error, "This private report link is invalid or has expired. Start a new audit or explore the sample.");
        error.focus();
        return;
      }
      const message = cause instanceof Error && cause.name === "AbortError" ? "The status check timed out. Your scan may still be processing." : cause instanceof Error ? cause.message : "We could not check this scan's status.";
      const delay = cause instanceof AuditRequestError ? cause.retryAfter : 0;
      pauseWithJob(message + (delay ? ` ${waitMessage(delay)}` : " You can check its status again."), delay);
    }
  };
  const beginPolling = (delay = 0) => {
    stopPolling();
    resume.hidden = true; progress.hidden = false; progress.setAttribute("aria-busy", "true"); scanBusy = true; updateButtons();
    stopButton.hidden = false;
    progress.focus();
    const currentSequence = sequence;
    const started = Date.now();
    if (delay >= POLL_DEADLINE_MS) { pauseWithJob(`The scanner asked us to wait ${Math.ceil(delay / 1000)} seconds before checking again.`, delay); return; }
    nextPollAt = Date.now() + delay;
    pollingTimer = window.setTimeout(() => { void pollJob(currentSequence, started); }, delay);
  };

  sampleButton.addEventListener("click", () => {
    if (emailBusy) return;
    initialReportLink = undefined;
    if (job && (scanBusy || !resume.hidden)) {
      pauseWithJob("Your scan may still be running. Check its status to return to your own report.", Math.max(0, resumeAt - Date.now()));
    } else { stopPolling(); job = null; resume.hidden = true; }
    showError(error);
    const example = get("[data-audit-example]").textContent;
    try { renderReport(parseAuditReport(JSON.parse(example || "")), true); }
    catch { showError(error, "The example couldn’t load. Please refresh this page."); }
  });
  stopButton.addEventListener("click", () => {
    pauseWithJob("Automatic status checks are paused. Your scan may continue on the server. Check again when you are ready.");
    if (job) resumeButton.focus();
  });
  resumeButton.addEventListener("click", () => {
    if (job && Date.now() >= resumeAt) {
      closeReport();
      showingSample = false;
      beginPolling();
    }
  });
  const applyFixture = () => {
    const fixture = selectedFixture();
    if (!fixture) return;
    urlInput.value = fixture.url;
    if (![...serviceInput.options].some(option => option.value === fixture.service)) {
      const option = node("option", fixture.service); option.value = fixture.service; serviceInput.append(option);
    }
    serviceInput.value = fixture.service; areaInput.value = fixture.area;
    showError(error); urlInput.removeAttribute("aria-invalid"); urlInput.removeAttribute("aria-errormessage"); updateButtons();
  };
  fixtureInput.addEventListener("change", applyFixture);
  urlInput.addEventListener("input", () => {
    urlInput.removeAttribute("aria-invalid");
    urlInput.removeAttribute("aria-errormessage");
    showError(error);
    if (!homepageMode()) return;
    closeReport();
    if (reviewWebsite && reviewWebsite.value === prefilledWebsite) reviewWebsite.value = prefilledWebsite = "";
    delete app.dataset.offerReview;
  });
  areaInput.addEventListener("input", () => { areaInput.removeAttribute("aria-invalid"); areaInput.removeAttribute("aria-errormessage"); showError(error); });
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (scanBusy || emailBusy || !config.enabled || (!homepageMode() && !scanToken) || Date.now() < scanReadyAt || !form.reportValidity()) return;
    let url: string;
    try {
      if (localMode()) {
        const fixture = selectedFixture();
        if (!fixture || urlInput.value !== fixture.url) throw new Error("Choose an included preview website. Other addresses cannot be scanned in local preview.");
        url = fixture.url;
      } else url = normalizeAuditUrl(urlInput.value);
    }
    catch (cause) { showError(error, cause instanceof Error ? cause.message : "Enter a valid website URL."); urlInput.setAttribute("aria-invalid", "true"); urlInput.setAttribute("aria-errormessage", "audit-client-error"); error.id = "audit-client-error"; urlInput.focus(); return; }
    const values = new FormData(form);
    const area = String(values.get("area") || "").trim();
    if (!homepageMode() && (area.length < 2 || /@|https?:\/\//i.test(area))) {
      showError(error, "Enter your service city and state, such as Tampa, FL. Leave out email addresses and links.");
      areaInput.setAttribute("aria-invalid", "true");
      areaInput.setAttribute("aria-errormessage", "audit-client-error");
      areaInput.focus();
      return;
    }
    if (homepageMode()) {
      const address = new URL(url);
      urlInput.value = address.protocol === "https:" ? address.hostname : address.origin;
      offerReview(url);
      app.dataset.offerReview = "true";
      if (lastScan?.url === url && lastScan.expires > Date.now()) {
        showError(error);
        renderReport(lastScan.report, false);
        return;
      }
    }
    stopPolling(); job = null; scanBusy = true; showingSample = false; closeReport(); resume.hidden = true; resumeAt = 0; showError(error); clearDelivery(); emailForm.hidden = true;
    stopButton.hidden = true;
    const token = scanToken;
    updateButtons(); scanButton.firstElementChild!.textContent = "Starting website check…";
    progress.hidden = false; progress.setAttribute("aria-busy", "true"); progressTitle.textContent = localMode() ? "Starting the local fixture scan." : "Starting your website check."; progressText.textContent = localMode() ? "Sending the selected fixture and service details to the local scanner." : "Sending your website and service details to the scanner.";
    const currentSequence = sequence;
    requestController = new AbortController();
    try {
      if (homepageMode()) {
        updateButtons();
        progressTitle.textContent = "Checking your homepage";
        progressText.textContent = "Looking for ways to call, service areas, customer proof and search details.";
        const data = await requestHomepage(url, requestController, currentSequence);
        if (currentSequence !== sequence) return;
        if (data?.status !== "complete") throw new AuditRequestError(PUBLIC_PREVIEW_NOTICE);
        const report = parseAuditReport(data.report);
        const siteKey = (value: string) => new URL(value).hostname.replace(/^www\./, "");
        if (siteKey(report.url) !== siteKey(url) || report.pages.length !== 1 ||
            report.pages[0].status !== "checked" || report.score === null) {
          throw new AuditRequestError("We couldn’t confirm a report for this homepage. Please check the address.");
        }
        lastScan = { url, report, expires: Date.now() + 300_000 };
        stopPolling();
        renderReport(report, false);
        return;
      }
      const { data, retryAfter } = await request<JobResponse>(AUDIT_ENDPOINT, { method: "POST", headers: postHeaders(), body: JSON.stringify({ url, service: String(values.get("service") || ""), area, botToken: token }) }, requestController);
      if (currentSequence !== sequence) return;
      if (typeof data?.jobId !== "string" || !/^[a-zA-Z0-9_-]{1,160}$/.test(data.jobId) || typeof data.accessToken !== "string" || !/^[a-zA-Z0-9._-]{1,1200}$/.test(data.accessToken)) throw new AuditRequestError("The scanner did not provide a job receipt. Please try again.");
      job = { jobId: data.jobId, accessToken: data.accessToken };
      if (data.status === "complete" && data.report) { const report = parseAuditReport(data.report); stopPolling(); renderReport(report, false); }
      else if (data.status === "queued" || data.status === "running") { setPhase(data.status, retryAfter); beginPolling(retryAfter); }
      else throw new AuditRequestError(data.message || data.error || "The website check could not start. Please try again later.");
    } catch (cause) {
      if (currentSequence !== sequence) return;
      stopPolling();
      const message = cause instanceof Error && cause.name === "AbortError" ? "The request timed out. No report is available in this tab. Try again later or explore the sample." : cause instanceof Error ? cause.message : "The scanner is unavailable. Please try again later.";
      const delay = cause instanceof AuditRequestError ? cause.retryAfter : 0;
      showError(error, message + (delay ? ` ${waitMessage(delay)}` : ""));
      error.focus();
      if (delay > 0) { scanReadyAt = Date.now() + delay; if (cooldownTimer !== undefined) window.clearTimeout(cooldownTimer); cooldownTimer = window.setTimeout(updateButtons, Math.min(delay, 2_147_483_647)); }
      if (job) pauseWithJob("A scan receipt was received, but its report could not be displayed. You can check the status again.", delay);
    } finally {
      if (homepageMode()) updateButtons();
      else {
        scanButton.firstElementChild!.textContent = localMode() ? "Scan fixture website" : config.enabled ? "Check my website" : "Live scanning unavailable";
        resetBot("scan");
      }
    }
  });
  emailForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (emailBusy || emailDelivered || emailUnconfirmed || Date.now() < emailReadyAt || showingSample || !job || !config.reportEnabled || !reportToken || !emailForm.reportValidity()) return;
    // Capture the optional preference before disabling controls. Disabled
    // controls are intentionally omitted from native FormData.
    const values = new FormData(emailForm);
    emailBusy = true; updateButtons(); showError(emailError); emailStatus.textContent = localMode() ? "Saving your report locally…" : "Sending your report…";
    const sentJob = job;
    const currentSequence = sequence;
    try {
      const { data } = await request<{ delivered?: boolean; previewSaved?: boolean; previewReportUrl?: string; message?: string }>(REPORT_ENDPOINT, { method: "POST", headers: postHeaders(), body: JSON.stringify({ ...sentJob, email: String(values.get("email") || "").trim(), marketingConsent: !localMode() && values.get("marketingConsent") === "on", botToken: reportToken }) }, undefined, 45_000);
      if (currentSequence !== sequence || showingSample || job !== sentJob) return;
      if (localMode()) {
        const href = localReportHref(data.previewReportUrl, browser.location.origin);
        if (data.previewSaved !== true || !href) throw new AuditRequestError("A local report save was not confirmed. No email was sent. Please try again later.");
        emailStatus.textContent = "Saved locally; no email sent. ";
        const link = node("a", "Open local report"); link.href = href; emailStatus.append(link);
      } else {
        if (data.delivered !== true || data.previewSaved === true) throw new AuditRequestError(data.previewSaved === true ? "The service returned a local preview receipt. Email delivery was not confirmed." : data.message || "Report delivery was not confirmed. Please try again later.");
        emailStatus.textContent = "Your report was accepted for delivery. Check your inbox, including spam or promotions.";
      }
      emailDelivered = true; emailForm.hidden = true; emailInput.value = ""; consentInput.checked = false;
    } catch (cause) {
      if (currentSequence !== sequence || showingSample || job !== sentJob) return;
      emailStatus.textContent = "";
      const retryAfter = cause instanceof AuditRequestError ? cause.retryAfter : 0;
      const ambiguous = cause instanceof Error && cause.name === "AbortError" || cause instanceof AuditRequestError && cause.code === "REPORT_PENDING";
      emailUnconfirmed = ambiguous && !localMode();
      if (retryAfter > 0) {
        emailReadyAt = Date.now() + retryAfter;
        if (emailCooldownTimer !== undefined) window.clearTimeout(emailCooldownTimer);
        emailCooldownTimer = window.setTimeout(updateButtons, Math.min(retryAfter, 2_147_483_647));
      }
      const message = ambiguous ? localMode() ? "We couldn’t verify the save. Check the local outbox. No email was sent." : "Delivery is unconfirmed. Check your inbox and spam folder before contacting us. You can still print or save this report." : cause instanceof Error ? cause.message : "We couldn’t confirm the request. You can still print or save this report.";
      showError(emailError, message + (retryAfter ? ` ${waitMessage(retryAfter)}` : ""));
      emailError.focus();
    } finally {
      emailBusy = false;
      if (emailUnconfirmed || emailDelivered) { emailForm.hidden = true; retryReport.hidden = true; updateButtons(); }
      else resetBot("report");
    }
  });

  const openPrivateReport = (reportLink: Job) => {
    if (!config.enabled || homepageMode()) { showError(error, "This report link cannot be opened while live scanning is unavailable. Try again when the service is available."); return; }
    if (emailBusy) { showError(error, "A report request is in progress. Reopen your private link after it finishes."); return; }
    job = reportLink;
    showingSample = false;
    closeReport();
    showError(error);
    clearDelivery();
    setPhase("running", 0);
    progressText.textContent = "Opening the report from your private link.";
    beginPolling();
  };
  // The inline scrubber runs first, including when a link reuses this tab.
  window.addEventListener("hashchange", () => {
    const link = browser.rrAuditReportLink;
    delete browser.rrAuditReportLink;
    if (!link) return;
    if (!configurationReady) initialReportLink = link;
    else openPrivateReport(link);
  });
  const loadConfiguration = async () => {
    get("[data-audit-form-title]").textContent = "Scan your homepage.";
    get("[data-audit-form-copy]").textContent = "Get 12 checks and a free PDF that shows your team what to tackle first.";
    get("[data-audit-intro-note]").textContent = "See your results here. No email required.";
    availability.textContent = "Connecting to the scanner…";
    scanButton.firstElementChild!.textContent = "Scan my website";
    urlInput.disabled = true; serviceInput.disabled = true; areaInput.disabled = true;
    updateButtons();
    try {
      const { data } = await request<Config>(AUDIT_ENDPOINT);
      if (data?.enabled === true && data.mode === "homepage" && data.reportEnabled === false) {
        config = { enabled: true, mode: "homepage", reportEnabled: false };
        availability.textContent = "";
        availability.hidden = true;
        scanBot.hidden = true; reportBot.hidden = true;
      } else if (isTrustedLocalPreview(browser.location.hostname, data)) {
        config = { enabled: true, reportEnabled: data.reportEnabled === true, mode: "local", localPreview: true, fixtures: previewFixtures(data.fixtures), csrfToken: stringValue(data.csrfToken, 500) };
        get("[data-audit-local-banner]").hidden = false;
        get("[data-audit-fixture-field]").hidden = false;
        get("[data-audit-form-title]").textContent = "Try a local fixture website.";
        get("[data-audit-form-copy]").textContent = "Choose an included website, then run the real HTML scanner on this machine.";
        get("[data-audit-lede]").textContent = "Run the HTML scanner on an included restoration website, then review its evidence and practical next steps locally.";
        get("[data-audit-panel-eyebrow]").textContent = "Fixture website / local preview";
        get("[data-audit-intro-note]").textContent = "Local fixture scans. Optional local report saving. No external delivery.";
        get("[data-audit-url-label]").textContent = "Included fixture homepage";
        get("#audit-url-help").textContent = "Only the included fixture websites are available. This address is set by your selection.";
        urlInput.readOnly = true; urlInput.autocomplete = "off";
        fixtureInput.replaceChildren();
        config.fixtures!.forEach((fixture, index) => { const option = node("option", fixture.label); option.value = String(index); fixtureInput.append(option); });
        fixtureInput.value = "0"; applyFixture();
        get("#audit-email-title").textContent = "Keep a local report copy.";
        get("[data-audit-email-label]").textContent = "Test email address (local record only)";
        get<HTMLInputElement>("#audit-email").placeholder = "owner@example.test";
        get("[data-audit-marketing-field]").hidden = true;
        get<HTMLInputElement>("#audit-marketing").disabled = true;
        get("[data-audit-email-privacy]").hidden = true;
        get("[data-audit-local-delivery-help]").hidden = false;
        get("[data-audit-email-button-label]").textContent = "Save report locally";
        scanButton.firstElementChild!.textContent = "Scan fixture website";
        scanBot.hidden = true; reportBot.hidden = true;
        availability.textContent = config.fixtures!.length ? "Ready to scan an included fixture locally. No security widget or external provider is used." : "No preview fixtures are available. You can still explore the fictional sample.";
      } else {
        config = { enabled: data.enabled === true && data.mode === "live" && typeof data.botSiteKey === "string" && !!data.botSiteKey.trim(), reportEnabled: data.mode === "live" && data.reportEnabled === true, mode: data.mode === "live" ? "live" : "disabled", botSiteKey: data.mode === "live" && typeof data.botSiteKey === "string" ? data.botSiteKey : undefined };
        availability.textContent = data.mode === "local" ? `Local preview is unavailable on this address. Use the local preview server on localhost. ${PUBLIC_PREVIEW_NOTICE}` : config.enabled ? "Complete the security check, then start your audit. No email required." : PUBLIC_PREVIEW_NOTICE;
        if (config.enabled) {
          get("[data-audit-form-title]").textContent = "Start with your homepage.";
          get("[data-audit-form-copy]").textContent = "Add one core service and the area you want to reach.";
          get("[data-audit-lede]").textContent = "Is your website giving a property owner a clear next step? Check the signals that help people find your restoration company and get in touch.";
          get("[data-audit-panel-eyebrow]").textContent = "Your website / first look";
          get("[data-audit-intro-note]").textContent = config.reportEnabled ? "See your results first. Email is optional." : "See your results here. Email delivery is not available in this setup.";
          get("#audit-url-help").textContent = "Use a public website you own or have permission to check. We start at the homepage and ignore extra links and parameters.";
          scanButton.firstElementChild!.textContent = "Check my website";
        }
      }
      if (config.enabled) {
        app.dataset.auditMode = config.mode;
        form.hidden = false;
        urlInput.disabled = false;
        if (!homepageMode()) {
          availability.hidden = false;
          const coverage = app.querySelector<HTMLElement>("[data-coverage-note]");
          if (coverage) coverage.textContent = "The scanner reads the homepage and up to four linked pages. Each finding shows the page and the evidence behind it.";
          for (const field of [serviceInput, areaInput]) {
            const wrapper = field.closest?.<HTMLElement>("[data-audit-detail]");
            if (wrapper) wrapper.hidden = false;
            field.disabled = false;
          }
          void mountBot("scan");
        }
      }
    } catch {
      config = { enabled: false, mode: "disabled", reportEnabled: false };
      availability.textContent = PUBLIC_PREVIEW_NOTICE;
    }
    if (!config.enabled) {
      app.dataset.auditMode = "disabled";
      get("[data-audit-form-title]").textContent = "See a sample report.";
      get("[data-audit-form-copy]").textContent = "See the checks and next steps for an example restoration company.";
      form.hidden = true;
      availability.hidden = false;
      urlInput.disabled = serviceInput.disabled = areaInput.disabled = true;
    }
    updateButtons();
    configurationReady = true;
    const reportLink = initialReportLink;
    initialReportLink = undefined;
    if (reportLink) openPrivateReport(reportLink);
  };
  window.addEventListener("pagehide", () => {
    if (scanBusy && job) pauseWithJob("Automatic checks paused when you left this page. Check the status to resume.");
    else stopPolling();
    if (retryTimer !== undefined) window.clearTimeout(retryTimer);
    if (cooldownTimer !== undefined) window.clearTimeout(cooldownTimer);
    if (emailCooldownTimer !== undefined) window.clearTimeout(emailCooldownTimer);
  });
  window.addEventListener("pageshow", event => {
    if (!event.persisted) return;
    if (resumeAt > Date.now()) retryTimer = window.setTimeout(() => { resumeButton.disabled = false; }, resumeAt - Date.now());
    else resumeButton.disabled = false;
    if (scanReadyAt > Date.now()) cooldownTimer = window.setTimeout(updateButtons, scanReadyAt - Date.now());
    if (emailReadyAt > Date.now()) emailCooldownTimer = window.setTimeout(updateButtons, emailReadyAt - Date.now());
    updateButtons();
  });
  void loadConfiguration();
}
