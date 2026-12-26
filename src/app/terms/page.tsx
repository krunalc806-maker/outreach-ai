import Link from "next/link";
import Container from "@/components/layout/Container";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { SUPPORT_EMAIL } from "@/constants/site";
import { constructMetadata } from "@/lib/seo/config";

export const metadata = constructMetadata({
  title: "Terms of Service",
  description:
    "Terms, conditions, prototype disclosures, and acceptable-use rules governing OutreachAI's consumer grievance guides and web platform.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#08090d] text-white">
      <Navbar />
      <main>
        <Container className="py-20 max-w-4xl">
          <div className="space-y-8">
            <div>
              <span className="rounded-full border border-[#8b5cf6]/30 bg-[#8b5cf6]/10 px-3.5 py-1 text-xs font-semibold text-[#a78bfa] uppercase font-mono">
                TERMS OF SERVICE
              </span>
              <h1 className="mt-4 text-3xl sm:text-4xl font-extrabold text-white">Terms of Service</h1>
              <p className="mt-2 text-xs text-zinc-400 font-mono">Last Updated: December 26, 2026</p>
            </div>

            <div className="space-y-6 text-xs sm:text-sm text-zinc-300 leading-relaxed rounded-3xl border border-white/10 bg-[#0d1017] p-6 sm:p-10 shadow-xl">
              <section className="space-y-2">
                <h2 className="text-base font-bold text-white">1. Nature of the Service &amp; Prototype Scope</h2>
                <p className="text-zinc-400">
                  OutreachAI is an independent software project built for The Ken&apos;s Case-Build Competition 2026. It provides educational consumer-rights guides and a prototype agent workspace designed to demonstrate structured grievance investigation and drafting. Courier, payment-gateway, and voice integrations shown in public demos operate in sandbox simulation mode unless explicitly connected in a production deployment.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-bold text-white">2. Not Legal Advice</h2>
                <p className="text-zinc-400">
                  Content on OutreachAI (including guides referencing the Consumer Protection Act, 2019, RBI guidelines, or DGCA rules) is provided for general informational purposes only. OutreachAI is not a law firm and does not provide formal legal advice or representation. Always verify official rules on government portals (such as consumerhelpline.gov.in or rbi.org.in) or consult a qualified legal professional before acting.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-bold text-white">3. User Responsibility &amp; Acceptable Use</h2>
                <p className="text-zinc-400">
                  You retain full control over whether to send or file any drafted complaint. You agree not to use OutreachAI to submit false or fraudulent claims, harass third parties, probe or abuse application APIs, or violate applicable law.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-bold text-white">4. Intellectual Property &amp; Third-Party Trademarks</h2>
                <p className="text-zinc-400">
                  Third-party brand names referenced for illustrative or interoperability purposes (such as Delhivery, Pine Labs, Gnani, and merchant examples) belong to their respective owners. Reference does not imply endorsement or official partnership.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-bold text-white">5. Limitation of Liability &amp; Changes</h2>
                <p className="text-zinc-400">
                  OutreachAI is provided &quot;as is&quot; without warranties of uninterrupted availability, refund outcomes, or regulatory results. We may update these terms as the project evolves; the updated date at the top of this page reflects the latest revision.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-bold text-white">6. Contact</h2>
                <p className="text-zinc-400">
                  For legal inquiries, feedback, or data requests, please contact:
                </p>
                <a
                  href={`mailto:${SUPPORT_EMAIL}`}
                  className="inline-flex items-center gap-2 text-[#a78bfa] font-semibold underline underline-offset-4 hover:text-[#c4b5fd]"
                >
                  {SUPPORT_EMAIL}
                </a>
                <p className="text-zinc-400 pt-2">
                  Review our{" "}
                  <Link href="/privacy" className="text-[#a78bfa] underline underline-offset-4 hover:text-[#c4b5fd]">
                    Privacy Policy
                  </Link>
                  , learn more on{" "}
                  <Link href="/about" className="text-[#a78bfa] underline underline-offset-4 hover:text-[#c4b5fd]">
                    About OutreachAI
                  </Link>
                  , or reach us via{" "}
                  <Link href="/contact" className="text-[#a78bfa] underline underline-offset-4 hover:text-[#c4b5fd]">
                    Contact
                  </Link>
                  .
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
