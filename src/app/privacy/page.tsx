import Link from "next/link";
import Container from "@/components/layout/Container";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { SUPPORT_EMAIL } from "@/constants/site";
import { constructMetadata } from "@/lib/seo/config";

export const metadata = constructMetadata({
  title: "Privacy Policy & Data Handling",
  description:
    "How OutreachAI collects, stores, and protects account, contact, and dispute workflow information, including third-party services and advertising cookie disclosures.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#08090d] text-white">
      <Navbar />
      <main>
        <Container className="py-20 max-w-4xl">
          <div className="space-y-8">
            <div>
              <span className="rounded-full border border-[#8b5cf6]/30 bg-[#8b5cf6]/10 px-3.5 py-1 text-xs font-semibold text-[#a78bfa] uppercase font-mono">
                DATA PRIVACY &amp; SECURITY
              </span>
              <h1 className="mt-4 text-3xl sm:text-4xl font-extrabold text-white">Privacy Policy</h1>
              <p className="mt-2 text-xs text-zinc-400 font-mono">Last Updated: December 26, 2026</p>
            </div>

            <div className="space-y-6 text-xs sm:text-sm text-zinc-300 leading-relaxed rounded-3xl border border-white/10 bg-[#0d1017] p-6 sm:p-10 shadow-xl">
              <section className="space-y-2">
                <h2 className="text-base font-bold text-white">1. Information We Collect</h2>
                <p className="text-zinc-400">
                  OutreachAI collects only the information needed to operate the application: account identity details (such as your email address and display name) when you sign in, voluntary contact form submissions (name, email, optional phone/company, and message), and dispute details you choose to enter into the workspace.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-bold text-white">2. How We Use Information</h2>
                <p className="text-zinc-400">
                  Information is used solely to authenticate your session, respond to contact inquiries, and generate dispute workflow drafts inside the application. We do not sell your personal information to third parties. Rail actions demonstrated in the public case demo operate in sandbox simulation mode.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-bold text-white">3. Third-Party Services &amp; Hosting</h2>
                <p className="text-zinc-400">
                  OutreachAI relies on trusted infrastructure providers to run the website and workspace:
                </p>
                <ul className="list-disc pl-5 space-y-1.5 text-zinc-400">
                  <li><strong className="text-zinc-200">Vercel:</strong> Website hosting, edge delivery, and TLS encryption in transit.</li>
                  <li><strong className="text-zinc-200">Supabase:</strong> User authentication and database storage for account workspaces.</li>
                  <li><strong className="text-zinc-200">AI Inference Providers:</strong> When enabled in a configured environment, user prompts submitted to the assistant may be processed by the configured model provider to generate draft responses.</li>
                </ul>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-bold text-white">4. Cookies &amp; Advertising Disclosures</h2>
                <p className="text-zinc-400">
                  OutreachAI currently uses essential cookies solely for authentication and session continuity. OutreachAI <strong className="text-zinc-200">does not currently display third-party advertisements or serve personalized ads</strong>. If Google AdSense or other advertising services are enabled in the future, this policy will be updated to identify those partners, explain how advertising cookies (such as the DoubleClick/Google ad cookie) work, provide opt-out controls (including Google Ads Settings), and present a consent prompt where required by applicable law (such as the EEA, UK, or India DPDP Act).
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-bold text-white">5. Human-in-the-Loop Safeguards &amp; Security</h2>
                <p className="text-zinc-400">
                  Traffic between your browser and OutreachAI is protected by HTTPS/TLS encryption. High-risk workflow steps are designed to require explicit user confirmation before dispatch. Please avoid submitting sensitive financial credentials, card numbers, OTPs, or government ID documents into public demo or contact forms.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-bold text-white">6. Your Rights &amp; Data Deletion</h2>
                <p className="text-zinc-400">
                  You may request access to, correction of, or deletion of your account or contact inquiry data by emailing us at:
                </p>
                <a
                  href={`mailto:${SUPPORT_EMAIL}`}
                  className="inline-flex items-center gap-2 text-[#a78bfa] font-semibold underline underline-offset-4 hover:text-[#c4b5fd]"
                >
                  {SUPPORT_EMAIL}
                </a>
                <p className="text-zinc-400 pt-2">
                  See also our{" "}
                  <Link href="/about" className="text-[#a78bfa] underline underline-offset-4 hover:text-[#c4b5fd]">
                    About OutreachAI
                  </Link>{" "}
                  page,{" "}
                  <Link href="/terms" className="text-[#a78bfa] underline underline-offset-4 hover:text-[#c4b5fd]">
                    Terms of Service
                  </Link>
                  , and{" "}
                  <Link href="/contact" className="text-[#a78bfa] underline underline-offset-4 hover:text-[#c4b5fd]">
                    Contact
                  </Link>{" "}
                  page.
                </p>
              </section>
            </div>
          </div>
        </Container>
      </main>
      <Footer />
    </div>
  );
}
