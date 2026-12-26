import type { ReactNode } from "react";
import { constructMetadata } from "@/lib/seo/config";

export const metadata = constructMetadata({
  title: "Create Account",
  description:
    "Create a free OutreachAI account to deploy autonomous consumer dispute resolution agents across logistics and payment rails.",
  path: "/register",
  noIndex: true,
});

export default function RegisterLayout({ children }: { children: ReactNode }) {
  return children;
}
