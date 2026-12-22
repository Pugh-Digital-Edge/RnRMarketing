---
title: "Match Local Services Ads Calls to Restoration Dispatch Records"
description: "Use a weekly worksheet to match Local Services Ads calls with restoration intake and dispatch records, then assign each exception to an owner."
author: Matt Pugh
date: 2026-11-17T12:00:00.000-05:00
updated: 2026-12-15T20:00:00.000Z
image: src/assets/images/blog/local-services-ads-call-reconciliation-restoration-companies.webp
imageAlt: A desk phone, headset, and paper call log on a clipboard
tags:
  - post
  - LSA
  - dispatch
  - reporting
  - lead tracking
---

**Match each Local Services Ads call to a dispatch record before you count it as a new lead.** Start with the source, time, job type and reference number. Check whether an answering service logged it later or a caller tried twice.

Keep two columns. Use Google’s [charge status](https://support.google.com/localservices/answer/7195435?hl=en) for billing and the dispatcher’s outcome for the job. A charged call can end without a booking. A credit can arrive after the review. Leave an unresolved match open until someone can verify it.

## Set the review window and gather three records

Pick a complete week. Write down the dates, account time zone, reviewer and review date. Open [Local Services reports](https://support.google.com/localservices/answer/6226265) and select that period.

Start with individual calls in the lead list. Check your totals against the reported charges and spend for calls, keeping messages and bookings separate. A credit can fall in a later period.

Gather the Google lead list and report, the phone or answering-service log, and the dispatch or CRM results for that window. Google’s [API reference](https://developers.google.com/google-ads/api/fields/v26/local_services_lead) specifies that its lead creation timestamp uses the Google Ads account time zone. Convert the other systems’ timestamps to that same zone and agree on day boundaries before matching, including any daylight-saving change.

Keep names, phone numbers and recordings in your authorized systems. Use a reference number in the worksheet so a reviewer can find the original call without copying the customer’s details.

## Match calls to handling and dispatch

Give each original lead one row. Google’s [lead API](https://developers.google.com/google-ads/api/fields/v26/local_services_lead) provides a lead ID. Match that ID first. If the phone and dispatch systems use different numbers, compare contact details and times privately. Mark the match confirmed, probable or open. Leave uncertain matches for a second check.

Google says [same-number or same-email follow-ups](https://support.google.com/localservices/answer/7195435) after a charged lead are not billed again while interaction continues within 15 days. Link a callback to the original lead where the records support it, while retaining its own handling time. If the link is uncertain, flag it rather than assuming a duplicate or a second charge.

## Copy the weekly exception worksheet

Copy these four columns into a private sheet. Include the time zone, the date you checked the bill and the person responsible for the next step. The examples below are fictional.

| Lead and first contact | Phone and dispatch | Charge when checked | Follow-up |
| --- | --- | --- | --- |
| L-101, Mon 9:12 a.m. ET | Missed during business hours. No matching dispatch yet. | Charged Monday | Intake checks the answering service Tuesday. |
| L-102, Tue 10:04 a.m. ET | Callback at 10:30. Visit booked under D-202. | Charged Tuesday | Intake confirms the visit Wednesday. |
| L-103, Wed 2:20 p.m. ET | Answered. D-203 shows no booking. | Charged Wednesday, later credited | Account owner checks the credit at the next review. |
| L-104, Thu 11:15 a.m. ET | Ad account says booked. D-204 says no. | Charged Thursday | Intake checks the outcome. Account owner reviews the marker Friday. |

L-101 may still have received a callback. Look for an alternate entry or a note just outside your date range before labeling it missed. Keep the platform’s booking marker separate from the outcome in dispatch.

## Interpret billing without confusing it with intake

Google lists a conversation with a potential customer on an answered call or callback as a situation that can produce a valid lead in its [lead rules](https://support.google.com/localservices/answer/7195435). A conversation is not the same as a booked job, so check dispatch separately.

**Check how long a missed call rang.** Under Google’s [lead rules](https://support.google.com/localservices/answer/7195435), a missed call during business hours can count as a valid lead when the caller stays on the line for more than 20 seconds.

Does your phone menu require a keypress to route a call? Google starts that timer at the first routing keypress. If the caller hangs up without pressing a routing key, Google says that menu call is free.

For an answered call, Google evaluates the conversation rather than treating a ring longer than 20 seconds as a standalone reason to charge, according to its [lead rules](https://support.google.com/localservices/answer/7195435). If timing or call handling cannot be established from existing logs, mark the case unresolved and assign it to the account owner for review.

Record the date beside each status. Google’s [lead credit guide](https://support.google.com/localservices/answer/15100654?hl=en) distinguishes **Not charged**, **Charged**, **In review** and **Credited**. A credited lead had an earlier charge.

Google says most credits reach the account balance within 30 days. The original charge stays on the invoice. Match the two entries before marking the issue resolved.

Google’s [credit rules](https://support.google.com/localservices/answer/15100654?hl=en) exclude requests for job types or locations you don’t serve. You can still [rate a lead](https://support.google.com/localservices/answer/15100654?hl=en) in the account. Feedback does not guarantee a credit.

## Resolve the booking mismatch and repeat

Google’s [reporting guide](https://support.google.com/localservices/answer/6226265) says its Mark Booked feature is available in the U.S. and Canada and can include job details for later filtering. A platform marker is useful context, but the dispatch owner should confirm the actual appointment or job record when the two disagree. The account owner can then investigate the platform marker using the established workflow.

At the weekly review, match the call rows to the report and assign each open question to one person.

- **Intake manager** checks missed handoffs, callbacks and dispatch outcomes.
- **Account owner** checks charges, credits and questions for Google.

Record the finding and the next review date. Carry open items into the following week and check again for late credits.

For recurring mismatches, [check the job types and service areas on the ad](/resources/local-services-ads-for-restoration-companies/). If a call disappears after it reaches the office, review how you [track leads](/services/lead-tracking/). Match several weeks of calls before changing vendors or budgets.
