import Link from "next/link";
import { ArrowLeft, ArrowRight, Bot } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Container from "@/components/layout/Container";
import {
  constructMetadata,
  generateArticleSchema,
  generateBreadcrumbSchema,
} from "@/lib/seo/config";

export const metadata = constructMetadata({
  title: "Automated Delivery Dispute Resolution in India: Step-by-Step Guide",
  description:
    "Fake delivery attempt or delayed refund? Learn what proof to collect, where to complain, and where automation can help.",
  path: "/blog/ecommerce-ndr-refund-dispute-guide",
  type: "article",
  keywords: [
    "automated delivery dispute resolution",
    "false NDR courier complaints",
    "customer not reachable false mark",
    "Delhivery NDR tracking dispute",
    "e-commerce refund delayed past 72 hours",
    "RBI TAT compensation INR 100 per day",
  ],
});

export default function ArticleNdrDisputeGuide() {
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Guides", url: "/blog" },
    { name: "Automated Delivery Dispute Resolution Guide", url: "/blog/ecommerce-ndr-refund-dispute-guide" },
  ]);
  const articleSchema = generateArticleSchema({
    headline: "Automated Delivery Dispute Resolution: What to Do About Fake Attempts and Late Refunds",
    description:
      "Fake delivery attempt or delayed refund? Learn what proof to collect, where to complain, and where automation can help.",
    path: "/blog/ecommerce-ndr-refund-dispute-guide",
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
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-0.5 text-xs font-semibold uppercase text-emerald-300">
              Logistics & Consumer Rights
            </span>
            <span className="text-xs text-zinc-400 font-mono">By Krunal Chavda · Updated December 2026</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight">
            Automated Delivery Dispute Resolution: What to Do About Fake Attempts and Late Refunds
          </h1>

          <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
            What to record, whom to complain to, and what automation can and cannot do yet.
          </p>
        </header>

        {/* Article Body */}
        <article className="py-8 space-y-8 text-sm sm:text-base text-zinc-300 leading-relaxed">
          <section className="space-y-3">
            <h2 className="text-xl sm:text-2xl font-bold text-white">What is a delivery dispute?</h2>
            <p>It is a disagreement about whether, when or how an order was delivered. A common case is a courier marking &quot;customer not reachable&quot; when nobody called or visited. This is recorded as a Non-Delivery Report (NDR) and can end with the parcel being returned to the seller.</p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl sm:text-2xl font-bold text-white">Collect proof first</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>Order ID, invoice and payment receipt</li>
              <li>Tracking number and screenshots of each status update</li>
              <li>Your call log for the claimed delivery time</li>
              <li>Chats and emails with the seller and courier</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl sm:text-2xl font-bold text-white">Complain in this order</h2>
            <ol className="list-decimal pl-5 space-y-2">
              <li>Ask the seller for re-delivery or a refund, in writing, and note the ticket number.</li>
              <li>Raise a ticket with the courier using the tracking number.</li>
              <li>If it is not solved, contact the National Consumer Helpline on 1915 or at <a className="underline text-[#a78bfa] hover:text-[#c4b5fd]" href="https://consumerhelpline.gov.in" target="_blank" rel="noopener noreferrer">consumerhelpline.gov.in</a>.</li>
              <li>If that fails, consider a case before the Consumer Commission.</li>
            </ol>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl sm:text-2xl font-bold text-white">A note on refund timelines</h2>
            <p>RBI rules on turnaround time and ₹100 per day compensation are for certain failed payment transactions. They do not automatically apply to every delayed seller refund. Ask your bank which rule fits your payment.</p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl sm:text-2xl font-bold text-white">Where automation can help</h2>
            <p>Software can keep your proof together, draft complaints and remind you to follow up. OutreachAI is a prototype built for a case competition. Treat its courier and payment actions as a demo, and file real complaints through the official channels above.</p>
          </section>

          {/* Call to Action */}
          <div className="rounded-3xl border border-white/10 bg-[#0d1017] p-6 sm:p-8 space-y-4 text-center">
            <h3 className="text-lg font-bold text-white">Have a Package Stuck in False NDR?</h3>
            <p className="text-xs text-zinc-400 max-w-md mx-auto">
              Try the OutreachAI demo to see how an agent could organise your complaint.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                href="/demo"
                className="inline-flex items-center gap-2 rounded-xl bg-[#7c3aed] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-[#6d28d9] transition"
              >
                <Bot size={14} /> Try the demo
              </Link>
              <Link
                href="/features"
                className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-5 py-2.5 text-xs font-semibold text-zinc-300 hover:bg-white/10 hover:text-white transition"
              >
                View features
              </Link>
            </div>
          </div>

          <nav aria-label="Related guides" className="border-t border-white/10 pt-6 space-y-3">
            <h2 className="text-base font-bold text-white">Related Guides & Resources</h2>
            <div className="grid gap-3 sm:grid-cols-2 text-xs">
              <Link href="/blog/how-ai-automates-consumer-complaint-follow-ups" className="rounded-2xl border border-white/10 bg-[#0d1017] p-4 hover:border-[#8b5cf6]/50 transition">
                <span className="font-bold text-white block">How AI Automates Complaint Follow-Ups →</span>
                <span className="text-zinc-400">How multi-rail agentic DAGs replace circular bots.</span>
              </Link>
              <Link href="/blog/consumer-protection-act-2019-grievance-workflows" className="rounded-2xl border border-white/10 bg-[#0d1017] p-4 hover:border-[#8b5cf6]/50 transition">
                <span className="font-bold text-white block">Consumer Protection Act (2019) Guide →</span>
                <span className="text-zinc-400">Draft formal statutory notices with 48-hour SLAs.</span>
              </Link>
            </div>
          </nav>
        </article>
      </Container>

      <Footer />
    </main>
  );
}
