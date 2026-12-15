import { snapdom } from "@zumer/snapdom";
import { renderSVG } from "uqr";
import { reviewPhone, reviewUrl } from "../data/audit-contact";
import css from "../styles/plan-image.module.css";

type Summary = {
  host: string;
  sample: boolean;
  score: number | null;
  steps: { title: string; action: string }[];
};

// Capture a dedicated sheet, never the live results, controls or request form.
// The only images are our own wordmark and an offline QR for the public review.
export async function createPlanImage(summary: Summary, logo: string) {
  const { host, sample, score, steps } = summary;
  if (score === null || steps.length !== 3) throw new Error("Use the print layout");
  const block = (name: string, value = "") => {
    const node = document.createElement("div");
    node.className = css[name];
    node.textContent = value;
    return node;
  };
  const holder = block("stage");
  holder.setAttribute("aria-hidden", "true");
  holder.setAttribute("data-matomo-mask", "");
  holder.inert = true;
  const sheet = block("sheet");
  const mast = block("mast");
  const logoImage = new Image();
  logoImage.src = logo;
  mast.append(logoImage, block("host", host));
  const banner = block("banner");
  const heading = block("title", sample ? "Sample homepage action plan" : "Your homepage action plan");
  const rating = block("rating", String(score));
  rating.append(block("scale", "Score / 100"));
  banner.append(heading, rating);
  sheet.append(mast, banner);
  steps.forEach(({ title, action }, index) => {
    const row = block("step");
    const copy = block("text", title);
    copy.append(block("action", action));
    row.append(block("index", String(index + 1).padStart(2, "0")), copy);
    sheet.append(row);
  });
  const footer = block("review");
  const invite = block("invite", "Want Matt’s take on your site?");
  invite.append(block("details", "Scan for a free review or call " + reviewPhone));
  const qr = new Image();
  qr.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(renderSVG(reviewUrl, { ecc: "M", border: 4 }));
  footer.append(invite, qr);
  sheet.append(footer);
  holder.append(sheet);
  document.body.append(holder);
  try {
    await Promise.all([document.fonts.ready, logoImage.decode(), qr.decode()]);
    const capture = await snapdom(sheet, { cache: false, embedFonts: true, dpr: 1, scale: 2 });
    const blob = await capture.toBlob({ format: "png" });
    if (blob.type !== "image/png" || !blob.size) throw new Error("Image was not rendered");
    const name = sample ? "sample" : host.replace(/[^a-z0-9.-]/gi, "-").slice(0, 100);
    return { blob, filename: "RR-homepage-summary-" + name + ".png" };
  } finally {
    holder.remove();
  }
}
