import type { ReactNode } from "react";
import { constructMetadata } from "@/lib/seo/config";

export const metadata = constructMetadata({
  title: "Onboarding",
  description: "Set up your OutreachAI profile and dispute resolution preferences.",
  path: "/onboarding",
  noIndex: true,
});

export default function OnboardingLayout({ children }: { children: ReactNode }) {
  return children;
}
