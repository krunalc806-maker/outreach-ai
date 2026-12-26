import type { ReactNode } from "react";
import { constructMetadata, generateBreadcrumbSchema } from "@/lib/seo/config";

export const metadata = constructMetadata({
  title: "Contact & Partner Inquiries",
  description:
    "Contact OutreachAI for competition evaluations, consumer dispute support, Delhivery or Pine Labs rail integrations, and enterprise NDR automation.",
  path: "/contact",
  keywords: [
    "contact OutreachAI",
    "consumer dispute support India",
    "enterprise NDR automation inquiry",
    "OutreachAI demo request",
  ],
});

export default function ContactLayout({ children }: { children: ReactNode }) {
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Contact", url: "/contact" },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      {children}
    </>
  );
}
