import Link from "next/link";
import { ArrowLeft, ArrowRight, Bot, CheckCircle2, Clock, Scale, ShieldAlert, ShieldCheck } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Container from "@/components/layout/Container";
import {
  constructMetadata,
  generateArticleSchema,
  generateBreadcrumbSchema,
} from "@/lib/seo/config";

export const metadata = constructMetadata({
  title: "Consumer Protection Act (2019): Statutory Grievance Enforcement Guide",
  description:
    "Understand your statutory rights under Section 2(47) and Section 35 of the Indian Consumer Protection Act 2019, and how automated 48-hour legal notices force nodal officer compliance.",
  path: "/blog/consumer-protection-act-2019-grievance-workflows",
  type: "article",
  keywords: [
    "Consumer Protection Act 2019 Section 2(47)",
    "CPA 2019 deficiency of service",
    "statutory grievance legal notice India",
    "National Consumer Helpline complaint procedure",
    "District Consumer Commission filing workflow",
  ],
});

export default function ArticleCpaLegalWorkflows() {
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Guides", url: "/blog" },
    { name: "Consumer Protection Act 2019 Enforcement", url: "/blog/consumer-protection-act-2019-grievance-workflows" },
  ]);
  const articleSchema = generateArticleSchema({
    headline: "Consumer Protection Act (2019): Section 2(47) & Section 35 Enforcement",
    description:
      "Understand your statutory rights under Section 2(47) and Section 35 of the Indian Consumer Protection Act 2019, and how automated 48-hour legal notices force nodal officer compliance.",
    path: "/blog/consumer-protection-act-2019-grievance-workflows",
    dateModified: "2026-12-26",
  });

  return (
    <main className="min-h-screen bg-[#08090d] text-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
      />
      <Navbar />

      <Container className="py-16 sm:py-24 max-w-4xl">
        <Link
          href="/blog"
          className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition mb-6 font-mono"
        >
          <ArrowLeft size={13} /> Back to Guides
        </Link>

        {/* Article Header */}
        <header className="space-y-4 border-b border-white/10 pb-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-0.5 text-xs font-semibold uppercase text-sky-300">
              Legal Framework
            </span>
            <span className="text-xs text-zinc-400 font-mono">By Krunal Chavda · 6 min read · Updated December 2026</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight">
            Consumer Protection Act (2019): Section 2(47) & Section 35 Enforcement
          </h1>

          <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
            How the modernized Indian consumer law framework establishes clear merchant liabilities for delayed delivery, withheld refunds, and circular customer support.
          </p>
        </header>

        {/* Article Body */}
        <article className="py-8 space-y-8 text-xs sm:text-sm text-zinc-300 leading-relaxed">
          <section className="space-y-3">
            <h2 className="text-xl sm:text-2xl font-bold text-white">Key Statutory Provisions under CPA 2019</h2>
            <p>
              The Consumer Protection Act, 2019 repealed the earlier 1986 Act to address modern e-commerce realities, digital transactions, and direct seller liabilities:
            </p>
            <div className="grid gap-4 sm:grid-cols-2 pt-2">
              <div className="rounded-2xl border border-white/10 bg-[#0d1017] p-5 space-y-2">
                <span className="text-xs font-mono font-bold text-[#a78bfa] block">Section 2(47) — Unfair Trade Practice</span>
                <p className="text-zinc-400 text-xs leading-relaxed">
                  Prohibits misleading representations regarding delivery timelines, product quality, or refusal to issue refunds for goods/services not delivered as promised.
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#0d1017] p-5 space-y-2">
                <span className="text-xs font-mono font-bold text-emerald-400 block">Section 35 — Deficiency of Service</span>
                <p className="text-zinc-400 text-xs leading-relaxed">
                  Defines any fault, imperfection, or inadequacy in the quality, nature, and manner of performance required to be maintained under contract or statutory law.
                </p>
              </div>
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl sm:text-2xl font-bold text-white">Practical Checklist Before Filing a Formal Grievance</h2>
            <ol className="space-y-2 pl-5 list-decimal text-zinc-400">
              <li>Save your tax invoice, payment receipt, order confirmation, and exact refund/cancellation policy snapshot.</li>
              <li>Keep a chronological timeline of every ticket ID, email, chat transcript, and delivery status screenshot.</li>
              <li>Send one clear written complaint to the seller&apos;s customer support or designated Grievance Officer stating the exact remedy requested and keeping proof of delivery.</li>
              <li>If unresolved, log the dispute on the official National Consumer Helpline (<a className="underline text-[#a78bfa] hover:text-[#c4b5fd]" href="https://consumerhelpline.gov.in" target="_blank" rel="noopener noreferrer">consumerhelpline.gov.in</a> or helpline 1915).</li>
              <li>For formal adjudication, verify current filing procedures and jurisdiction rules directly on official Consumer Commission portals or consult a qualified legal professional.</li>
            </ol>
            <p className="text-zinc-400">
              Disclaimer: This guide provides general educational information, not legal advice. OutreachAI is a software prototype, not a law firm.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl sm:text-2xl font-bold text-white">Why Structured Written Complaints Matter</h2>
            <p>
              Clear written complaints that list order numbers, dates, evidence, and specific statutory concepts are easier for a merchant&apos;s grievance desk to route and audit than informal chat messages. Keeping complete records also helps if you later choose to escalate through official consumer-protection channels.
            </p>
          </section>

          {/* Call to Action */}
          <div className="rounded-3xl border border-white/10 bg-[#0d1017] p-6 sm:p-8 space-y-4 text-center">
            <h3 className="text-lg font-bold text-white">Draft a Formal Statutory Grievance in Seconds</h3>
            <p className="text-xs text-zinc-400 max-w-md mx-auto">
              OutreachAI automatically interpolates order numbers, merchant details, and statutory citations into compliant dockets.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl bg-[#7c3aed] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-[#6d28d9] transition"
              >
                <Bot size={14} /> Draft Legal Notice
              </Link>
              <Link
                href="/use-cases"
                className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-5 py-2.5 text-xs font-semibold text-zinc-300 hover:bg-white/10 hover:text-white transition"
              >
                View Use Cases
              </Link>
            </div>
          </div>

          <nav aria-label="Related guides" className="border-t border-white/10 pt-6 space-y-3">
            <h2 className="text-base font-bold text-white">Related Guides & Resources</h2>
            <div className="grid gap-3 sm:grid-cols-2 text-xs">
              <Link href="/blog/ecommerce-ndr-refund-dispute-guide" className="rounded-2xl border border-white/10 bg-[#0d1017] p-4 hover:border-[#8b5cf6]/50 transition">
                <span className="font-bold text-white block">False NDRs & Delayed Refunds Guide →</span>
                <span className="text-zinc-400">Practical playbook for false delivery attempts.</span>
              </Link>
              <Link href="/evidence" className="rounded-2xl border border-white/10 bg-[#0d1017] p-4 hover:border-[#8b5cf6]/50 transition">
                <span className="font-bold text-white block">Research Evidence & Value Chain →</span>
                <span className="text-zinc-400">Empirical data backing consumer dispute automation.</span>
              </Link>
            </div>
          </nav>
        </article>
      </Container>

      <Footer />
    </main>
  );
}

