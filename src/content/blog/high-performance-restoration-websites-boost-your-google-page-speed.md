---
title: "How to Speed Up a Restoration Website"
description: "Test your mobile dispatch number, interpret PageSpeed Insights and fix slow images, delayed taps and shifting layouts on your busiest service pages."
author: Matt Pugh
date: 2024-11-18T23:43:00.000Z
updated: 2026-12-15T20:00:00.000Z
image: src/assets/images/blog/web-design-and-development.webp
imageAlt: Restoration web design.
tags:
  - post
  - website
  - mobile
  - SEO
  - speed
  - featured
faqs:
  - question: "What if PageSpeed Insights has no field data for my service page?"
    answer: "Check whether the report is showing the whole site. Use a mobile lab test and try the page on a phone. Keep those findings separate from measured visitor experience on the individual page."
  - question: "Should I delay every photo on my restoration website?"
    answer: "Load the main visible image promptly if it is the largest element. Defer photos farther down the page and reserve their space so the phone link stays in place."
  - question: "Does a faster site guarantee more restoration jobs?"
    answer: "No. Compare answered calls and authorized jobs from the same service pages before and after a change. Weather, ad spend and crew availability can all affect the result."
---

**Start on the page where a customer actually lands.** Open your busiest water, fire or mold page on a phone using mobile data. Before the main photo finishes loading, try to find your town and tap the dispatch number. Check the number in the dialer, then cancel without placing the call.

If the button jumps, the number changes to the wrong office or the menu covers it, you have a specific problem to fix. A homepage score alone can miss all three.

## Check the route from search to dispatch

Pick one high-traffic service page and one paid landing page. Use the exact destination a visitor sees, including any redirects. Try the same tasks on both.

| Task | What to look for | What to send the web team |
| --- | --- | --- |
| Confirm coverage | A town, service and staffed hours are easy to find. | The page address and any conflicting hours. |
| Tap the number | The button stays put as the photo, fonts and banners load. | A short screen recording using a test device. |
| Open the menu | The first tap works and closing it returns to the same place. | The device, browser and control that was slow. |
| Request a visit | Field labels remain visible and an error explains what to fix. | A screenshot with fictional details from a test form. |

Use an approved test destination to confirm routing with the office. Keep test calls and form submissions out of your lead report. For a first pass at the homepage, try [R&R’s website check](/website-audit/). Check the individual service pages separately.

## Read the mobile report first

Enter the service page in [PageSpeed Insights](https://pagespeed.web.dev/). Choose mobile and check whether the real-user report covers that URL or the broader site.

**Field data** describes visits over the previous 28 days. A low-traffic page may have too few observations for its own report. The site-wide figure can include fast articles and slower quote forms.

**Lab data** comes from a simulated visit. Use it to reproduce a delay and check a fix today. Record the test conditions and run it a few times under the same settings. A better lab result today can coexist with older visits in the field report.

[Google explains the two data sources and reporting window](https://developers.google.com/speed/docs/insights/v5/about).

## Match the symptom to a measurement

Google evaluates the [Core Web Vitals](https://web.dev/articles/vitals) at the 75th percentile, separately for mobile and desktop. For example, a good loading result means at least three quarters of measured visits meet the loading threshold.

| What the customer notices | Metric | Good range |
| --- | --- | --- |
| The main photo or headline takes too long to appear. | Largest Contentful Paint (LCP) | 2.5 seconds or less |
| A tap or keystroke takes too long to produce a visible response. | Interaction to Next Paint (INP) | 200 milliseconds or less |
| The call button moves as the page fills in. | Cumulative Layout Shift (CLS) | 0.1 or less |

A tap that opens the wrong phone number can still be fast. Keep the call test on your checklist even when every metric is green. [Google’s page experience guidance](https://developers.google.com/search/docs/appearance/page-experience) also explains why strong scores alone cannot guarantee top rankings.

## Fix the delay you can reproduce

### The first image is late

Find the largest element in the report. If it is a project photograph, ask the developer which version a phone downloads. A phone may be receiving the original desktop image.

Supply smaller sizes and let the browser choose. Make the first visible image easy to discover in the HTML. Avoid putting it behind a script or delaying it until someone scrolls. Save lazy loading for photos lower on the page. See [Google’s LCP troubleshooting guide](https://web.dev/articles/optimize-lcp).

### The menu or form reacts slowly

Try the page while chat, a booking calendar and tracking scripts are starting. In a test environment, have the developer delay one optional component at a time. Retest the interaction after each change.

Keep the phone link available from the initial page. If a tracking provider replaces the number, verify both the default number and the replacement. Check that the number displayed matches the one the phone will dial.

### A banner moves the call button

Reserve space for images and embedded forms before they load. Repeat the test with the consent banner present, larger text and a narrow screen. Check whether a sticky contact bar covers the last form field or the submit button.

## Verify the change with your office

Record the release date, affected URLs, original report and a short description of the fix. Repeat the same phone tasks immediately. Then compare complete field-data windows before and after the release. Allow a full 28 days after the change for a wholly post-release window.

Check the business result separately. Use the same pages and traffic sources for each period.

- **Visits to inquiries.** Compare unique new inquiries with visits to the service page.
- **Calls answered.** Ask dispatch how many calls connected and which were repeat updates on existing jobs.
- **Work accepted.** Match those inquiries to approved jobs after the same follow-up period.

If visits rose during a storm, note the change in demand and available crews. If phone taps rose while answered calls fell, check the routing and staffed hours before buying more traffic.

Use the [lead tracking guide](/services/lead-tracking/) to reconcile the records or see [how we design restoration websites](/services/web-design/) around the first call.
