interface ServiceNote {
  title: string;
  detail: string;
  check: string;
  quote: string;
  source: string;
  url: string;
  reading: string;
  guide: string;
}

export const serviceNotes: Record<string, ServiceNote> = {
  seo: {
    title: "Which towns belong on your Google Business Profile?",
    detail: "Google lets a Business Profile list up to 20 service areas and recommends an overall boundary within about two hours’ drive of the business. Your crew may need a much smaller area for emergency work.",
    check: "Compare the towns on your profile with the last ten calls dispatch accepted or turned down. Check local results from the customer’s side of town before adding another location.",
    quote: "Ask which locations, Business Profiles and existing pages the SEO fee covers. Have each agency show a sample monthly report that connects a search to an answered call.",
    source: "Google’s service area guidelines",
    url: "https://support.google.com/business/answer/9157481?hl=en",
    reading: "Choose which local pages to improve first",
    guide: "restoration-company-content-marketing-plan",
  },
  ppc: {
    title: "What exactly did you pay for?",
    detail: "With cost-per-click bidding on Google Search, you pay for a click. Local Services Ads charge for valid leads. Google can reassess those charges and issue credits. Your dispatcher still has to confirm which calls became work.",
    check: "Use the final charge status when you compare costs. Link each lead to a job or a reason it stopped. Keep Search and Local Services Ads in separate rows.",
    quote: "Separate the management fee, tracking numbers and ad spend. Check who owns the Google Ads account, how Local Services credits appear and who can pause ads when crews are full.",
    source: "How Google bills Local Services leads",
    url: "https://support.google.com/localservices/answer/7195435?hl=en",
    reading: "Match Local Services Ads calls to dispatch",
    guide: "local-services-ads-call-reconciliation-restoration-companies",
  },
  "web-design": {
    title: "Can a customer tap the right number while the page loads?",
    detail: "Google’s recommended mobile thresholds include a Largest Contentful Paint of 2.5 seconds or less and a layout shift score of 0.1 or less. A shifting phone button is worth investigating even on a fast page.",
    check: "Load your busiest service page on a phone. Watch the call button as the photo, banner and fonts appear. Confirm the dialer opens with the correct local number.",
    quote: "You own the website R&R builds from day one. Compare the build cost, hosting, edits, redirects and handoff terms. Ask who controls the domain and what it would cost to move.",
    source: "Google’s Core Web Vitals thresholds",
    url: "https://web.dev/articles/vitals",
    reading: "Test the mobile call path and page speed",
    guide: "high-performance-restoration-websites-boost-your-google-page-speed",
  },
  "lead-tracking": {
    title: "A phone tap can end before the call starts",
    detail: "Google Business Profile counts taps on its call button. A customer can close the dialer, reach voicemail or call again about the same loss. Dispatch records tell you which conversations led to work.",
    check: "Compare call taps, connected calls, unique inquiries and signed work for the same period. Mark missing sources as unknown. Keep the original lead number on every related job.",
    quote: "Count the numbers, minutes and reporting users included. Check overage rates, whether you can move the numbers and how you’ll export the call history if you change providers.",
    source: "Google Business Profile performance definitions",
    url: "https://support.google.com/business/answer/9918094?hl=en",
    reading: "Calculate return using job-level gross profit",
    guide: "restoration-marketing-roi",
  },
  "reputation-management": {
    title: "Who gets a review invitation?",
    detail: "Google prohibits incentives for reviews and selecting only happy customers to ask for positive feedback. A satisfaction survey that sends only high scorers to Google can create that problem.",
    check: "Choose the same closeout step for everyone. Try a short invitation. “Would you share an honest review of your experience with our crew? Here’s the link.” Offer private support to everyone too.",
    quote: "Confirm which locations the fee covers. Ask who approves replies, handles private complaints and checks that each eligible customer gets the same opportunity to leave a review.",
    source: "Google Maps review policy",
    url: "https://support.google.com/contributionpolicy/answer/7400114?hl=en",
    reading: "Build a consistent review process",
    guide: "reputation-management-for-restoration-companies",
  },
  "social-media-marketing": {
    title: "Which post started the conversation?",
    detail: "Google Analytics uses campaign tags to distinguish the source, medium and campaign behind a visit. Two posts linking to the same service page can use different content tags.",
    check: "Give each approved post a short label, such as crew_demo or office_qa. Keep names and loss details out of links. Ask dispatch whether a customer mentioned the post.",
    quote: "Separate the cost of writing posts from on-site photography, editing and inbox coverage. Agree on who gets permission to use each project and who responds after hours.",
    source: "Google Analytics campaign URL guide",
    url: "https://support.google.com/analytics/answer/10917952?hl=en",
    reading: "Turn crew questions into a content plan",
    guide: "restoration-company-content-marketing-plan",
  },
  "social-media-advertising": {
    title: "How do you compare a form with a phone call?",
    detail: "A social ad can bring in a request that needs several calls to qualify. A search visitor may call dispatch directly. Comparing form submissions with answered calls gives each campaign a different finish line.",
    check: "Choose one outcome for both, such as an attended estimate. Use separate campaign tags on website links, allow the same follow-up time and calculate cost per attended estimate.",
    quote: "Compare the ad budget, creative production and follow-up costs separately. Confirm the hours someone is responsible for responding to messages and the handoff to dispatch.",
    source: "Google Analytics campaign tracking",
    url: "https://support.google.com/analytics/answer/10917952?hl=en",
    reading: "Compare paid social with Google Search for fire work",
    guide: "google-ads-vs-facebook-ads-for-fire-damage-restoration",
  },
  retargeting: {
    title: "Check the audience before buying reminders",
    detail: "Google restricts personalized targeting around sensitive interests, including abuse and trauma. Site access alone is a poor reason to put a person into an advertising audience.",
    check: "Review the service, page, consent and platform rules first. Keep sensitive forms and incident details out. If a suitable comparison audience is too small, put the budget toward the original inquiry path.",
    quote: "Ask what it costs to check eligibility, make new ads and measure extra inquiries. Agree in advance where the money will go if the eligible audience is too small.",
    source: "Google’s personalized advertising restrictions",
    url: "https://support.google.com/adspolicy/answer/143465?hl=en",
    reading: "Compare reminders against a group left out",
    guide: "retargeting-holdout-test-restoration-companies",
  },
};
