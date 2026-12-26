import { getBaseUrl, PRODUCTION_SITE_URL } from "@/lib/seo/config";

export const SUPPORT_EMAIL = "krunalc806@gmail.com";

export function getSiteUrl(): string {
  return getBaseUrl();
}

export const SITE = {
  name: "OutreachAI",
  tagline: "Autonomous AI Agent for Consumer Dispute Resolution",
  description:
    "OutreachAI investigates disputes, coordinates across logistics & payment rails, and autonomously secures verified resolutions for Indian consumers.",
  url: PRODUCTION_SITE_URL,
  email: SUPPORT_EMAIL,
  supportEmail: SUPPORT_EMAIL,
  logo: "/logo.svg",
};

export const NAV_LINKS = [
  {
    label: "Features",
    href: "/features",
  },
  {
    label: "Use Cases",
    href: "/use-cases",
  },
  {
    label: "3-Min Demo",
    href: "/demo",
  },
  {
    label: "Evidence",
    href: "/evidence",
  },
  {
    label: "Guides",
    href: "/blog",
  },
  {
    label: "Contact",
    href: "/contact",
  },
];

export const SOCIAL_LINKS = {
  github: "https://github.com/krunalc806-maker/outreach-ai",
  linkedin: "https://www.linkedin.com/in/krunal-chavda-54274138a",
};

export const PRICING = [
  {
    id: "free",
    name: "Consumer Free",
    price: "₹0",
    description: "Full dispute resolution & NDR tracking for individual consumers.",
    features: [
      "Autonomous problem investigation",
      "Delhivery Logistics AWB tracking & NDR overrides",
      "Pine Labs refund audit & authorization",
      "Statutory CPA (2019) legal notices",
      "Standard email & helpline support",
    ],
    highlighted: false,
  },
  {
    id: "pro",
    name: "Bharat Pro",
    price: "₹49",
    description: "Priority Nodal desk filing with instant bank settlement rail.",
    features: [
      "All Consumer Free features",
      "Gnani Voice AI regional call dispatcher",
      "Instant Pine Labs bank settlement tokens",
      "Direct NCDRC & NCH statutory dockets",
      "Priority resolution within 4 hours",
    ],
    highlighted: true,
  },
  {
    id: "enterprise",
    name: "Merchant Desk",
    price: "Custom",
    description: "For brands wanting automated NDR resolution and dispute settlement.",
    features: [
      "Automated NDR resolution suite",
      "Direct ERP & CRM integration",
      "Nodal grievance workflow automation",
      "Dedicated account manager",
      "SLA compliance dashboard",
    ],
    highlighted: false,
  },
];

export const LANDING_FAQS = [
  {
    question: "Why is OutreachAI an autonomous AI agent and not just a chatbot?",
    answer:
      "A chatbot only outputs text advice that the consumer still has to execute manually. OutreachAI autonomously researches the issue, queries logistics & payment rails, formulates legal notices under the Consumer Protection Act (2019), secures your 1-tap consent, and directly triggers courier re-attempts or banking reversals.",
  },
  {
    question: "Which infrastructure rails are connected?",
    answer:
      "The agent connects to three core rails: Delhivery Logistics Rail (for waybill tracking, false NDR overrides, and reverse pickups), Pine Labs Payment Switch (for gateway settlement audits, authorization tokens, and instant banking credits), and Gnani Voice AI (for multilingual Hindi/Indic speech processing and autonomous support calls).",
  },
  {
    question: "How does the agent ensure human safety on financial actions?",
    answer:
      "Every action is risk-scored. Low-risk steps (like querying tracking) execute autonomously. High-risk actions (such as authorizing a bank refund settlement or filing a legal dispute) strictly require explicit 1-tap consumer authorization before proceeding.",
  },
  {
    question: "Which AI models power the reasoning engine?",
    answer:
      "The agent uses an enterprise multi-provider architecture with NVIDIA NIM (Llama-3.1-8B-Instruct) as the primary engine, with built-in fallbacks to OpenRouter and Google Gemini.",
  },
  {
    question: "Is this compliant under Indian Consumer Law?",
    answer:
      "Yes. All generated notices strictly follow the Consumer Protection Act (2019) and Consumer Protection (E-Commerce) Rules (2020), referencing statutory 48-hour SLAs and formal NCDRC escalation dockets.",
  },
];
