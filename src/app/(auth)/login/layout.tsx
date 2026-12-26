import type { ReactNode } from "react";
import { constructMetadata } from "@/lib/seo/config";

export const metadata = constructMetadata({
  title: "Sign In",
  description:
    "Sign in to OutreachAI to manage consumer disputes, track Delhivery NDR overrides, and authorize verified refund resolutions.",
  path: "/login",
  noIndex: true,
});

export default function LoginLayout({ children }: { children: ReactNode }) {
  return children;
}
