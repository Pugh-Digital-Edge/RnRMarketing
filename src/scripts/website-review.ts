import { reviewFields } from "../libs/website-review";

export function setupWebsiteReview() {
  const app = document.querySelector<HTMLElement>("[data-website-audit]");
  const review = app?.querySelector<HTMLFormElement>("[data-website-review]");
  const receipt = app?.querySelector<HTMLElement>("[data-review-status]");
  if (!review || !receipt || review.dataset.managed) return;
  review.dataset.managed = "true";

  // A separate, deliberate request. No report, page contents, tokens, or
  // attribution parameters are attached to the contact information.
  let sending = false;
  review.addEventListener("submit", async event => {
    event.preventDefault();
    if (sending || review.hidden) return;
    const body = new URLSearchParams();
    for (const [name,value] of new FormData(review)) body.set(name, String(value));
    const values = reviewFields(body);
    if (values.ignored) return;
    if (values.error || !values.website || !values.email) {
      receipt.textContent = values.error || "Enter your website and email.";
      receipt.focus();
      return;
    }
    body.set("website", values.website);
    body.set("email", values.email);
    sending = true;
    const button = review.querySelector("button")!;
    button.disabled = true;
    receipt.textContent = "Sending your request…";
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 16000);
    try {
      const response = await fetch(review.action, { method: "POST", body, credentials: "same-origin",
        redirect: "error", headers: { Accept: "application/json" }, signal: controller.signal });
      const payload = await response.json();
      if (!response.ok || payload.accepted !== true || payload.receiptSource !== "netlify_http") throw Error();
      receipt.textContent = "Your request is with R&R. Matt will email you the first change he’d make to your website.";
      review.reset();
      review.hidden = true;
    } catch {
      receipt.textContent = "We couldn’t confirm your request. Your report is still available. You can also book a call.";
    } finally {
      window.clearTimeout(timeout);
      sending = button.disabled = false;
      receipt.focus();
    }
  });
}
