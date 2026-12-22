interface ServiceIntro {
  title: string;
  heading: string;
  description: string;
  answer: string;
  proofTitle: string;
  proofText: string;
  metrics?: { value: string; label: string }[];
  proofPoints?: string[];
}

// Each service page shares its description with its Service structured data.
export const serviceIntros: Record<string, ServiceIntro> = {
  seo: {
    title: "SEO for Restoration Companies | Local Search & Maps",
    heading: "Local SEO for restoration companies",
    description: "Help property owners find your restoration business in Google Search and Maps. R&R connects service pages and your Google Business Profile to local calls.",
    answer: "When a homeowner searches for water removal, they need a crew nearby. We make your services, coverage, and phone number easy to find on Google and Maps.",
    proofTitle: "Michigan restoration company",
    proofText: "From May to July 2026, visits from unpaid search doubled and monthly calls rose from 12 to 19.",
    metrics: [
      {
        value: "62 → 124",
        label: "organic sessions"
      },
      {
        value: "23 → 46",
        label: "website clicks from Google Business Profile"
      }
    ]
  },
  ppc: {
    title: "Restoration PPC Management | Google Ads & Local Services Ads",
    heading: "Restoration PPC for more local calls",
    description: "Reach local customers with Google Ads and Local Services Ads. Compare cost per lead with cost per booked restoration job using your own campaign numbers.",
    answer: "Put your budget behind the jobs your crews can take. We manage Google Ads and Local Services Ads by service, ZIP code, and the quality of the calls you get.",
    proofTitle: "Chicago-area restoration company",
    proofText: "From May to July 2026, Local Services Ads delivered more than three times as many monthly leads at a lower cost per lead.",
    metrics: [
      {
        value: "5 → 18",
        label: "monthly ad leads"
      },
      {
        value: "17%",
        label: "lower cost per lead"
      }
    ]
  },
  "web-design": {
    title: "Restoration Website Design for More Local Calls",
    heading: "Restoration websites built for the first call",
    description: "Get a mobile-friendly restoration website that shows your services, coverage, and recent work. Make it easy for customers to call or request an estimate.",
    answer: "A homeowner with a wet basement should be able to see that you handle the job, cover their town, and can take their call. We put those answers on the first screen.",
    proofTitle: "What customers need to see",
    proofText: "We design the mobile experience around what someone needs to know before they call.",
    proofPoints: [
      "The services you handle nearby",
      "Recent projects and credentials",
      "A phone number they can tap"
    ]
  },
  "lead-tracking": {
    title: "Restoration Lead Tracking | From Calls to Booked Jobs",
    heading: "Track restoration leads from call to job",
    description: "Find out which ads, search results, and service pages produce booked work. R&R connects calls and forms to the jobs your restoration team wins.",
    answer: "Your ad report says a lead came in. Your dispatcher knows what happened next. We connect the two so you can see which marketing brought in work.",
    proofTitle: "Questions your report should answer",
    proofText: "With job outcomes from your team, you can compare the cost of winning work across your campaigns.",
    proofPoints: [
      "Where did this call come from?",
      "Was it a job we could take?",
      "What did we book and earn?"
    ]
  },
  "reputation-management": {
    title: "Reputation Management for Restoration Companies",
    heading: "Reputation management for restoration companies",
    description: "Build local trust with a review process your crews can use after every job. R&R helps with review requests, replies, and accurate business listings.",
    answer: "Homeowners compare reviews before they call. We help you request honest feedback after a job, respond to customers, and keep your local listings accurate.",
    proofTitle: "After the crew packs up",
    proofText: "Give the next customer a clear picture of what it’s like to work with your team.",
    proofPoints: [
      "A simple way to request feedback",
      "Personal responses to reviews",
      "Consistent business details"
    ]
  },
  "social-media-marketing": {
    title: "Social Media Management for Restoration Companies",
    heading: "Social media for restoration companies",
    description: "Turn approved job photos and crew updates into local social posts. Show property owners and referral partners how your restoration team works.",
    answer: "A drying setup tells a better story when people understand the work behind it. We turn crew notes and approved photos into posts your customers and referral partners can use.",
    proofTitle: "From the jobsite to the next referral",
    proofText: "Your team supplies the details. We handle the writing, approval process, and publishing.",
    proofPoints: [
      "Before-and-after project stories",
      "Answers to homeowner questions",
      "Local crew and service updates"
    ]
  },
  "social-media-advertising": {
    title: "Facebook & Instagram Ads for Restoration Companies",
    heading: "Facebook and Instagram ads for restoration companies",
    description: "Reach local property owners with Facebook and Instagram ads. Test restoration offers, connect each ad to a service page, and track qualified inquiries.",
    answer: "Reach people in the towns you serve before they choose a contractor. We pair local Facebook and Instagram ads with a page that makes the next step clear.",
    proofTitle: "A campaign with one clear goal",
    proofText: "Your team’s feedback on the calls helps us decide which ads deserve more budget.",
    proofPoints: [
      "A specific service and audience",
      "A project or offer worth sharing",
      "A way to track calls and estimates"
    ]
  },
  retargeting: {
    title: "Retargeting for Restoration Companies | Bring Visitors Back",
    heading: "Retargeting for restoration companies",
    description: "Reconnect with property managers and owners who are comparing restoration contractors. Control ad frequency and measure return visits, calls, and estimates.",
    answer: "Some customers need time to compare bids or get approval. We help them find you again with ads that bring them back to the service or project they were considering.",
    proofTitle: "Give visitors a reason to return",
    proofText: "A property manager reviewing contractors may want a similar project, a service area, or an easy way to request a site visit.",
    proofPoints: [
      "Check audience eligibility and consent",
      "Limit how often ads appear",
      "Track return calls and inquiries"
    ]
  }
};
