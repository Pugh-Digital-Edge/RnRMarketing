// Shared by the main site, paid landing page and their visible FAQs.
export const offer = {
  name: 'R&R Restoration Growth System',
  session: 'Lead Flow Acceleration Session',
  checklist: 'AI Visibility Checklist for Restoration Companies',
  checklistPath: '/resources/ai-visibility-checklist/',
  checklistDownload: '/downloads/restoration-ai-visibility-checklist.pdf',
  summary: 'We build your website, manage local search and ads, and track where calls come from. Your team tells us which jobs you booked. Together, we use that information to decide where to spend next.',
  territory: 'We work with one restoration company per agreed service territory. We’ll check availability for the cities and ZIP codes you serve.',
  investment: 'Your price depends on the area you cover, the services you want to grow, and the campaigns you choose. On your free call, we’ll discuss your budget. Your proposal spells out the work and costs before you commit.',
  commitment: 'We start with a three-month commitment that includes website development. After that, the program runs month to month. To cancel, give 30 days’ written notice. Service ends at the end of the applicable billing period, with no prorating for partial months. Your signed agreement covers any exceptions.',
  ownership: 'You own your website from day one. Your agreement spells out what we build, how hosting works, and how we hand the site over.',
  timing: 'Paid campaigns can start bringing in qualified leads within 72 hours of launch, depending on your market, budget, eligibility, and campaign readiness. Local SEO and visibility in AI answers build over time.',
  takeaway: 'You’ll leave with a short list of priorities and our AI visibility checklist.',
};

export const programServices = [
  { title: 'Your website', text: 'We build and maintain pages that tell property owners what you handle, where you work, and how to reach your crew from a phone.' },
  { title: 'Google Ads and Local Services Ads', text: 'We match ad spend to the jobs and ZIP codes you want. Some clients start with Local Services Ads and add Google Search ads once they approve the next phase.' },
  { title: 'Local SEO and Google Business Profile', text: 'We update your listing and service pages so people searching Google and Maps can find the right crew for a burst pipe, smoke damage, or mold cleanup.' },
  { title: 'AI visibility and answer engines', text: 'We make your services and coverage clear on your site. Then we check when AI answers name your business and when they link to your pages.' },
  { title: 'Lead tracking', text: 'We connect calls and forms to the pages and ads that brought them in. Your team handles follow-up and shares the jobs you won so we can compare the cost of booked work.' },
];

export const offerFaqs = [
  { question: 'How much does the program cost?', answer: offer.investment },
  { question: 'What is the minimum commitment?', answer: offer.commitment },
  { question: 'What does an exclusive territory mean?', answer: `${offer.territory} Once we agree on your territory, we reserve it for your company. We run your campaigns and send inquiries directly to you.` },
  { question: 'How soon could we start getting calls?', answer: offer.timing },
  { question: 'Can we keep our website if we leave?', answer: offer.ownership },
  { question: 'What happens after I submit the form?', answer: `Choose a time on the next page for a free 30-minute strategy call with Matt. He’ll review your service area and where customers find you. ${offer.takeaway}` },
];
