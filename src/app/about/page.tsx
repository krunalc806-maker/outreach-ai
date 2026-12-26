import Link from "next/link";
import { ArrowRight, Bot, Mail, MapPin, Scale, ShieldCheck, Sparkles, Truck, IndianRupee, Volume2 } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Container from "@/components/layout/Container";
import { SOCIAL_LINKS, SUPPORT_EMAIL } from "@/constants/site";
import { constructMetadata, generateBreadcrumbSchema } from "@/lib/seo/config";

export const metadata = constructMetadata({
  title: "About OutreachAI",
  description:
    "Learn about OutreachAI, an autonomous consumer dispute resolution agent created by Krunal Chavda to help Indian consumers resolve stuck deliveries and delayed refunds.",
  path: "/about",
  keywords: [
    "About OutreachAI",
    "OutreachAI founder Krunal Chavda",
    "AI consumer dispute resolution India",
    "The Great Rewiring 2026 OutreachAI",
  ],
});

export default function AboutPage() {
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "About", url: "/about" },
  ]);

  return (
    <div className="min-h-screen bg-[#08090d] text-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <Navbar />
      <main>
        <section className="relative overflow-hidden border-b border-white/10 bg-[#08090d] py-16 sm:py-24">
          <div className="absolute left-1/2 top-0 h-[360px] w-[360px] -translate-x-1/2 rounded-full bg-[#8b5cf6]/15 blur-[140px] pointer-events-none" />
          <Container>
            <div className="mx-auto max-w-3xl text-center space-y-4">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#8b5cf6]/30 bg-[#8b5cf6]/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#a78bfa]">
                <Sparkles size={12} /> About OutreachAI
              </span>
              <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight">
                Building Action-Native AI for{" "}
                <span className="text-[#a78bfa]">Indian Consumers</span>
              </h1>
              <p className="text-xs sm:text-sm text-zinc-400 max-w-2xl mx-auto leading-relaxed">
                OutreachAI is an autonomous AI agent platform built for The Ken&apos;s Case-Build Competition 2026 — The Great Rewiring. Its mission is to eliminate the manual coordination burden consumers face when deliveries stall or refunds remain unpaid.
              </p>
            </div>
          </Container>
        </section>

        <section className="py-16 sm:py-20">
          <Container className="max-w-5xl space-y-10">
            <div className="grid gap-6 md:grid-cols-2">
              <div className="rounded-3xl border border-white/10 bg-[#0d1017] p-6 sm:p-8 space-y-3">
                <h2 className="text-xl font-bold text-white">Why OutreachAI Exists</h2>
                <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                  When an online order fails delivery or a refund is delayed, consumers are routinely routed through circular support bots across merchants, couriers, payment gateways, and banks. OutreachAI replaces passive chat scripts with structured investigation, clear human-in-the-loop authorization, and statutory notice workflows.
                </p>
              </div>

              <div className="rounded-3xl border border-white/10 bg-[#0d1017] p-6 sm:p-8 space-y-3">
                <h2 className="text-xl font-bold text-white">Transparency & Safeguards</h2>
                <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                  High-risk actions such as refund settlement requests or statutory grievance filings always require explicit user confirmation before execution. Rail integrations shown in the public interactive demo operate in sandbox simulation mode so evaluators and visitors can test workflows safely. OutreachAI is a software tool, not a law firm.
                </p>
              </div>
            </div>

            <div className="rounded-3xl border border-white/10 bg-[#0d1017] p-6 sm:p-8 space-y-5">
              <h2 className="text-xl font-bold text-white">Core Platform Pillars</h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 text-xs">
                <div className="rounded-2xl border border-white/5 bg-[#11141c] p-4 space-y-2">
                  <Truck size={18} className="text-[#a78bfa]" />
                  <h3 className="font-bold text-white">Logistics Rail</h3>
                  <p className="text-zinc-400 leading-relaxed">
                    AWB telemetry audits and false NDR exception detection modeled for Delhivery workflows.
                  </p>
                </div>
                <div className="rounded-2xl border border-white/5 bg-[#11141c] p-4 space-y-2">
                  <IndianRupee size={18} className="text-emerald-400" />
                  <h3 className="font-bold text-white">Payment Switch</h3>
                  <p className="text-zinc-400 leading-relaxed">
                    Refund settlement status checks and authorization workflows modeled on Pine Labs rails.
                  </p>
                </div>
                <div className="rounded-2xl border border-white/5 bg-[#11141c] p-4 space-y-2">
                  <Volume2 size={18} className="text-sky-400" />
                  <h3 className="font-bold text-white">Voice Intake</h3>
                  <p className="text-zinc-400 leading-relaxed">
                    Multilingual Hindi, Hinglish, and regional language intake powered by Gnani Voice patterns.
                  </p>
                </div>
                <div className="rounded-2xl border border-white/5 bg-[#11141c] p-4 space-y-2">
                  <Scale size={18} className="text-amber-400" />
                  <h3 className="font-bold text-white">Legal Structure</h3>
                  <p className="text-zinc-400 leading-relaxed">
                    Notice templates referencing the Consumer Protection Act (2019) and RBI TAT guidelines.
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-white/10 bg-[#0d1017] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-2">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#a78bfa]">
                  Creator & Contact
                </span>
                <h2 className="text-xl font-bold text-white">Krunal Chavda</h2>
                <p className="text-xs sm:text-sm text-zinc-400 max-w-xl leading-relaxed">
                  Independent builder behind OutreachAI. For product feedback, competition inquiries, or data requests, reach out directly.
                </p>
                <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-zinc-300">
                  <a
                    href={`mailto:${SUPPORT_EMAIL}`}
                    className="inline-flex items-center gap-1.5 hover:text-[#a78bfa] transition"
                  >
                    <Mail size={14} className="text-[#a78bfa]" />
                    <span className="font-mono">{SUPPORT_EMAIL}</span>
                  </a>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin size={14} className="text-emerald-400" />
                    <span>Bengaluru, Karnataka, India</span>
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5 shrink-0">
                <a
                  href={SOCIAL_LINKS.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold text-zinc-200 hover:border-white/30 hover:text-white transition"
                >
                  GitHub
                </a>
                <a
                  href={SOCIAL_LINKS.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold text-zinc-200 hover:border-sky-500/40 hover:text-sky-300 transition"
                >
                  LinkedIn
                </a>
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#8b5cf6] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#7c3aed] transition"
                >
                  <span>Contact Us</span>
                  <ArrowRight size={13} />
                </Link>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 text-xs">
              <Link
                href="/features"
                className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-zinc-300 hover:text-white hover:border-white/25 transition"
              >
                Explore Features
              </Link>
              <Link
                href="/use-cases"
                className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-zinc-300 hover:text-white hover:border-white/25 transition"
              >
                View Use Cases
              </Link>
              <Link
                href="/evidence"
                className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-zinc-300 hover:text-white hover:border-white/25 transition"
              >
                Read Research Evidence
              </Link>
              <Link
                href="/demo"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#8b5cf6]/30 bg-[#8b5cf6]/10 px-4 py-2 text-[#a78bfa] font-semibold hover:bg-[#8b5cf6]/20 transition"
              >
                <Bot size={14} /> Try 3-Min Demo
              </Link>
            </div>
          </Container>
        </section>
      </main>
      <Footer />
    </div>
  );
}
