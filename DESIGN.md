---
name: Remediation & Restoration Marketing
description: Jobsite photography, reported results and a clear way to request a strategy call.
colors:
  brand: "#00487c"
  logo-gray: "#999"
  primary: "#0b4aa2"
  primary-dark: "#071a42"
  primary-light: "#23c6d5"
  accent: "#efb43f"
  accent-hover: "#ffce69"
  heading: "#091d39"
  body: "#42516a"
  secondary: "#53657d"
  surface: "#fff"
  surface-muted: "#f0f5fa"
  border: "#d3dfe9"
  field-border: "#acbdce"
  error: "#b42318"
typography:
  display:
    fontFamily: 'Onest, "Segoe UI", Arial, sans-serif'
    fontSize: "clamp(3.1rem, 5.64vw, 5.75rem)"
    fontWeight: 840
    lineHeight: 0.99
    letterSpacing: "-0.04em"
  headline:
    fontFamily: 'Onest, "Segoe UI", Arial, sans-serif'
    fontSize: "clamp(2.15rem, 3.7vw, 3.75rem)"
    fontWeight: 770
    lineHeight: 1.08
    letterSpacing: "-0.035em"
  title:
    fontFamily: 'Onest, "Segoe UI", Arial, sans-serif'
    fontSize: "clamp(1.18rem, 1.6vw, 1.55rem)"
    fontWeight: 770
    lineHeight: 1.1
    letterSpacing: "-0.026em"
  body:
    fontFamily: 'Onest, "Segoe UI", Arial, sans-serif'
    fontSize: "clamp(1rem, 1.14vw, 1.125rem)"
    fontWeight: 430
    lineHeight: 1.7
  label:
    fontFamily: 'Onest, "Segoe UI", Arial, sans-serif'
    fontSize: "0.94rem"
    fontWeight: 620
    lineHeight: 1.6
  action:
    fontFamily: 'Onest, "Segoe UI", Arial, sans-serif'
    fontSize: "1rem"
    fontWeight: 710
    lineHeight: 1.35
    letterSpacing: "-0.018em"
rounded:
  control: "0.42rem"
  panel: "0.8rem"
  evidence: "1.2rem"
  paid-control: "0.25rem"
spacing:
  gutter: "clamp(1.25rem, 5.5vw, 6.5rem)"
  mobile-gutter: "clamp(1.1rem, 5vw, 2rem)"
  section: "clamp(3.75rem, 6.8vw, 7.5rem)"
  form-gap: "1.1rem"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface}"
    typography: "{typography.action}"
    rounded: "{rounded.control}"
    padding: "1rem 1.4rem"
  button-primary-hover:
    backgroundColor: "{colors.brand}"
  button-primary-active:
    backgroundColor: "{colors.primary-dark}"
  button-gold:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.primary-dark}"
    typography: "{typography.action}"
    rounded: "{rounded.control}"
    padding: "1rem 1.4rem"
  button-gold-hover:
    backgroundColor: "{colors.accent-hover}"
  button-territory:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.primary-dark}"
    rounded: "{rounded.paid-control}"
    padding: "0.85rem 1rem"
    width: "100%"
  contact-input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.heading}"
    rounded: "{rounded.control}"
    padding: "0.75rem 0.94rem"
  navigation:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.heading}"
  navigation-current:
    textColor: "{colors.primary}"
  result-link:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.heading}"
  evidence-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.body}"
    rounded: "{rounded.panel}"
    padding: "clamp(1.6rem, 2.45vw, 2.7rem)"
  program-details:
    textColor: "{colors.heading}"
    padding: "1.23rem 0"
---

# Design System: Remediation & Restoration Marketing

## Overview

**Creative North Star: "Field photography spread"**

A restoration owner should recognize the work, see what changed for another company and know how to reach Matt. A wide jobsite photograph introduces the trade. White reading areas give the numbers, reporting periods and next steps room to stand out.

The homepage uses the top option from the original concept study, candidate 4, seed `67d97ff1`. The first scene in `src/assets/images/storm-response.webp` is illustrative. The original R&R colors, SVG artwork and current offer take precedence over the study’s orange accents and placeholder copy.

### Key characteristics

- Original blue and gray mark on white.
- Left-aligned offer over a darkened photograph with the subject in view.
- Linked results with a named metric, market and reporting window.
- Gold call requests on navy and blue actions on white.

## Colors

- **Brand blue and logo gray** belong to the original artwork in `src/assets/images/svg/rr-marketing-logo.svg`. Brand blue also darkens the primary button on hover.
- **Cobalt and navy** distinguish links, active navigation and result figures from large photographic backgrounds and case study sections.
- **Cyan** marks keyboard focus, carousel progress and the last chart bar. The homepage uses a brighter cyan (#4adae7) for “more jobs.”
- **Gold** carries navy text on the main call request and territory controls.
- **White and pale blue** separate sections. Dark ink anchors headings, slate carries body copy and muted blue identifies dates and sources. Thin rules separate rows.

**The Logo Rule.** Use the original SVG with its proportions and colors intact.

## Typography

Onest uses four locally served Latin font files, with Segoe UI, Arial and sans-serif fallbacks. The CSS weight ranges map body copy to 400, navigation to 600, emphasis to 700 and display headings to 800. The body and display files preload. Use the heavy display cut for the short homepage promise. Its mobile size is `clamp(2.3rem, 11.1vw, 4.3rem)` with 1.02 line height. Section headlines balance across lines. Service titles sit above short explanations.

Keep introductory copy within 69ch. Article text uses a 70ch measure and 1.77 line height. Form labels stay visible as people type.

**The Metric Rule.** Keep the reporting window and metric name legible wherever a large number appears.

## Layout

Center the main content within 85rem and carry its gutters through full-width sections. The sticky white header changes to a menu below 68rem. Below 48rem the homepage photograph sits above the copy and fades into navy. Its controls move from the lower right to the left above the heading. The three results retain their columns and share one date line.

Service pages place a white evidence panel beside the introduction and stack it below at 57rem or less. The resource library moves from three columns to two below 65rem and one below 42.5rem. The article sidebar follows the story at 60rem or less.

## Elevation & Depth

A navy gradient protects the text while leaving the jobsite visible. Service rows and article listings sit flat. Light shadows separate the booking calendar from its background. A stronger shadow lifts open menus and hovered related studies. The paid form has its own deeper shadow over the photograph.

## Shapes

Use small rounded corners on buttons and inputs, medium corners on images and chart panels, and the largest radius on service evidence sections. Circular photo controls measure 46px on desktop and 44px on mobile. Keep fine dividers between linked rows.

## Components

### Navigation and actions

Use the white masthead with grouped disclosures, phone access and a blue strategy call link to `/schedule/`. Active links turn cobalt. Arrow keys move through the dropdown links. Home and End jump to the first and last items. Escape closes the menu. The gold homepage action sits beside an underlined results link. Lucide arrows shift slightly on hover. General keyboard focus pairs a cyan outline with a navy ring.

### Photography and results

Embla Carousel with Fade switches photos on drag, arrow buttons or arrow keys while the offer stays still. Announce the selected scene and position. Preload the first image and lazy-load the others. Link each result to its case study in `src/data/caseStudies.js`. Keep chart values available in a table. Lead with the customer win and put the date, market and metric next to each figure. Give each homepage scene its own image. Use the storm, drying and fire scenes once each and reserve the team and founder photos for their own sections.

The 1200 × 630 link previews in `public/assets/images/share/` use the original wordmark. Match each case study preview and its `shareAlt` to the current chart if the reporting period or figures change. Resource articles use their own cover image for link previews.

The R&R mark's horizontal stripes inform a short opening sweep. The three headline lines settle within 820 ms and the active photograph settles over 1.4 seconds. Visitors control every photo change. The caption, progress line and Lucide scene icon identify the selection. Each small homepage chart plots the same monthly counts as its linked report, normalized to its own maximum.

Use Morphicons for the scene and mobile menu icons. Keep the native SVG paths usable without that module. The reveal and calculator's rolling digits adapt SmoothUI with CSS and browser animation APIs. The case studies use a masked Pattern Craft grid. With reduced motion, CSS transitions, animations and smooth scrolling stop, Embla switches immediately and charts display their final values. Credits and licenses are in `public/third-party-notices.txt`.

The Chicago comparison adapts the UI Layouts slider and clipping approach. Align the original June and August maps and keep the drag handle above the first ranking row. The native range supports touch, keyboard and mouse input. Keep the individual June, July and August reports accessible without JavaScript.

### Disclosures and forms

Program details expand in place. Starwind FAQ controls support Tab, arrow keys, Home and End. Shared contact fields have a 3.15rem minimum height, a blue focus outline and written phone errors. Disabled controls dim or use the muted surface.

### Paid inquiry and booking

The November 2026 decision keeps `/restoration-marketing/` and `/thank-you/` conversion-only and noindex. The paid page pairs “One Team Running Every Part of Your Restoration Marketing.” with a single light form at 64rem and wider. Below that width, the form follows the offer. One mobile territory action links to the form and hides when the form, final action or footer is visible.

Require name, email, phone, company, service territory, program scope and monthly marketing budget. From 42rem, country and phone share a row. Company and territory each span both columns. Keep the privacy disclosure and “Check my territory” submit button.

The form validates a typed `request_accepted` receipt with a matching submission ID and `netlify_http` source before redirecting. The thank-you page consumes that receipt once for inquiry tracking and offers Google Calendar booking. Keep the single Netlify registration for this form on `/schedule/`.

## Do's and Don'ts

- **Do** describe the free 30-minute strategy call with Matt and use the terms in `src/data/offer.js`.
- **Do** qualify territory availability and follow each client’s agreed channel plan.
- **Do** preserve client anonymity, source context and accessible controls.
- **Don't** present illustrative scenes as client work or imply guaranteed results.
- **Don't** claim the agency serves only restoration companies.
- **Don't** count a request or calendar view as a confirmed booking.
