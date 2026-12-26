import type { Metadata } from "next";

export const PRODUCTION_SITE_URL = "https://outreach-ai-xi-one.vercel.app";

export function getBaseUrl(): string {
  const customSiteUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.SITE_URL;
  if (
    customSiteUrl &&
    !customSiteUrl.includes("localhost") &&
    !customSiteUrl.includes(".projects.vercel.app") &&
    !customSiteUrl.includes("-git-")
  ) {
    return customSiteUrl.replace(/\/$/, "");
  }

  return PRODUCTION_SITE_URL;
}

export const SEO_DEFAULTS = {
  siteName: "OutreachAI",
  title: "OutreachAI — AI Agent for Consumer Dispute Resolution",
  description:
    "Autonomous AI agent for Indian consumer disputes, Delhivery NDR overrides, Pine Labs refund recovery, and CPA 2019 statutory resolutions.",
  keywords: [
    "AI consumer grievance automation",
    "consumer complaint automation",
    "consumer dispute resolution AI",
    "e-commerce refund dispute",
    "Delhivery NDR tracking and override",
    "Pine Labs refund dispute automation",
    "Consumer Protection Act 2019 complaint agent",
    "autonomous customer grievance agent",
    "India consumer protection AI",
    "AI agent for complaint resolution",
  ],
  locale: "en_IN",
  googleVerification: "PSzHgsTOpFGz9UGZd2wB9P6LWCLkiWu-Z_vHjYwuV3Q",
};

function normalizePath(path: string): string {
  if (!path || path === "/") return "/";
  return `/${path.replace(/^\/+|\/+$/g, "")}`;
}

function formatTitle(title?: string): string {
  if (!title) return SEO_DEFAULTS.title;
  return title.includes(SEO_DEFAULTS.siteName)
    ? title
    : `${title} | ${SEO_DEFAULTS.siteName}`;
}

export function constructMetadata({
  title,
  description,
  path = "",
  noIndex = false,
  keywords,
  type = "website",
}: {
  title?: string;
  description?: string;
  path?: string;
  noIndex?: boolean;
  keywords?: string[];
  type?: "website" | "article";
} = {}): Metadata {
  const baseUrl = getBaseUrl();
  const normalizedPath = normalizePath(path);
  const canonicalUrl = `${baseUrl}${normalizedPath}`;
  const fullTitle = formatTitle(title);
  const metaDesc = description || SEO_DEFAULTS.description;
  const metaKeywords = keywords || SEO_DEFAULTS.keywords;

  return {
    metadataBase: new URL(baseUrl),
    applicationName: SEO_DEFAULTS.siteName,
    title: fullTitle,
    description: metaDesc,
    keywords: metaKeywords,
    authors: [{ name: "Krunal Chavda", url: "https://www.linkedin.com/in/krunal-chavda-54274138a" }],
    creator: "Krunal Chavda",
    publisher: SEO_DEFAULTS.siteName,
    category: "Technology",
    alternates: {
      canonical: canonicalUrl,
    },
    verification: {
      google: SEO_DEFAULTS.googleVerification,
    },
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "16x16 32x32 48x48", type: "image/x-icon" },
        { url: "/favicon.svg", type: "image/svg+xml" },
        { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
        { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
        { url: "/favicon-48x48.png", sizes: "48x48", type: "image/png" },
      ],
      shortcut: "/favicon.ico",
      apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    },
    robots: {
      index: !noIndex,
      follow: !noIndex,
      googleBot: {
        index: !noIndex,
        follow: !noIndex,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
    openGraph: {
      title: fullTitle,
      description: metaDesc,
      url: canonicalUrl,
      siteName: SEO_DEFAULTS.siteName,
      locale: SEO_DEFAULTS.locale,
      type,
      images: [
        {
          url: `${baseUrl}/opengraph-image`,
          width: 1200,
          height: 630,
          alt: fullTitle,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description: metaDesc,
      images: [`${baseUrl}/twitter-image`],
    },
  };
}

export function generateOrganizationSchema() {
  const baseUrl = getBaseUrl();
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "OutreachAI",
    alternateName: "Outreach AI",
    url: `${baseUrl}/`,
    logo: {
      "@type": "ImageObject",
      url: `${baseUrl}/logo.png`,
      width: 512,
      height: 512,
    },
    description: SEO_DEFAULTS.description,
    contactPoint: {
      "@type": "ContactPoint",
      email: "krunalc806@gmail.com",
      contactType: "customer support",
      areaServed: "IN",
      availableLanguage: ["en", "hi"],
    },
    founder: {
      "@type": "Person",
      name: "Krunal Chavda",
      sameAs: [
        "https://github.com/krunalc806-maker/outreach-ai",
        "https://www.linkedin.com/in/krunal-chavda-54274138a",
      ],
    },
    sameAs: [
      "https://github.com/krunalc806-maker/outreach-ai",
      "https://www.linkedin.com/in/krunal-chavda-54274138a",
    ],
  };
}

export function generateWebsiteSchema() {
  const baseUrl = getBaseUrl();
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "OutreachAI",
    alternateName: "Outreach AI",
    url: `${baseUrl}/`,
    inLanguage: "en-IN",
    description: SEO_DEFAULTS.description,
  };
}

export function generateSoftwareApplicationSchema() {
  const baseUrl = getBaseUrl();
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "OutreachAI",
    url: `${baseUrl}/`,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    inLanguage: "en-IN",
    description: SEO_DEFAULTS.description,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "INR",
      description: "Free autonomous dispute resolution for individual consumers.",
    },
    featureList: [
      "Delhivery Logistics NDR audit and priority re-attempt",
      "Pine Labs payment switch refund audit and settlement authorization",
      "Gnani Indic voice grievance intake",
      "Consumer Protection Act (2019) statutory notice generation",
      "Human-in-the-loop 1-tap consent safeguards",
    ],
  };
}

export function generateFaqSchema(faqs: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}

export function generateBreadcrumbSchema(items: { name: string; url: string }[]) {
  const baseUrl = getBaseUrl();
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url.startsWith("http")
        ? item.url
        : `${baseUrl}${normalizePath(item.url)}`,
    })),
  };
}

export function generateArticleSchema({
  headline,
  description,
  path,
  datePublished = "2026-02-01",
  dateModified = "2026-02-01",
}: {
  headline: string;
  description: string;
  path: string;
  datePublished?: string;
  dateModified?: string;
}) {
  const baseUrl = getBaseUrl();
  const url = `${baseUrl}${normalizePath(path)}`;
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline,
    description,
    url,
    mainEntityOfPage: url,
    inLanguage: "en-IN",
    datePublished,
    dateModified,
    author: {
      "@type": "Person",
      name: "Krunal Chavda",
    },
    publisher: {
      "@type": "Organization",
      name: "OutreachAI",
      logo: {
        "@type": "ImageObject",
        url: `${baseUrl}/logo.png`,
        width: 512,
        height: 512,
      },
    },
  };
}
