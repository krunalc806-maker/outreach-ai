"use client";

import { CheckCircle2, IndianRupee, Plane, ShieldCheck, Sparkles, Truck } from "lucide-react";
import Container from "@/components/layout/Container";
import Link from "next/link";

const scenarios = [
  {
    category: "E-Commerce Logistics",
    title: "Delhivery False NDR & Delayed Zara Refund",
    location: "Bengaluru, Karnataka",
    recovery: "₹3,499 Example",
    timeSaved: "Illustrative workflow",
    icon: Truck,
    description:
      "Example scenario: courier marks 2 NDR exceptions without a call. Demonstrates AWB audit, statutory notice drafting under CPA 2019, and sandbox refund authorization.",
    rail: "Delhivery + Pine Labs Switch",
  },
  {
    category: "Aviation & Travel",
    title: "Airline Fog Cancellation Penalty Reversal",
    location: "Mumbai, Maharashtra",
    recovery: "₹4,200 Example",
    timeSaved: "Illustrative workflow",
    icon: Plane,
    description:
      "Example scenario: airline deducts cancellation charges during fog delays. Demonstrates referencing DGCA Passenger Charter rules and preparing a formal nodal desk complaint.",
    rail: "DGCA CAR Legal Rail",
  },
  {
    category: "Banking & Payments",
    title: "Unauthorized Recurring UPI Chargeback",
    location: "Hyderabad, Telangana",
    recovery: "₹1,850 Example",
    timeSaved: "Illustrative workflow",
    icon: IndianRupee,
    description:
      "Example scenario: unexpected recurring UPI debit after cancellation. Demonstrates structuring an evidentiary complaint docket aligned with RBI Ombudsman procedures.",
    rail: "RBI Ombudsman Switch Rail",
  },
];

export default function Testimonials() {
  return (
    <section id="scenarios" className="bg-[#08080a] py-20 sm:py-28 border-t border-white/5">
      <Container>
        <div className="mx-auto max-w-2xl text-center space-y-3">
          <span className="rounded-full border border-[#8b5cf6]/30 bg-[#8b5cf6]/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#a78bfa]">
            ILLUSTRATIVE SCENARIOS
          </span>

          <h2 className="text-3xl font-extrabold text-white sm:text-4xl tracking-tight">
            Illustrative Grievance Resolution Scenarios
          </h2>

          <p className="text-xs sm:text-sm text-zinc-400">
            Prototype workflow patterns showing how OutreachAI organizes evidence, notices, and escalations for common Indian consumer disputes. These examples are simulated scenarios, not verified customer payouts.
          </p>
        </div>

        <div className="mt-14 grid gap-6 lg:grid-cols-3 max-w-6xl mx-auto">
          {scenarios.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-3xl border border-white/10 bg-[#0d1017] p-6 sm:p-7 flex flex-col justify-between space-y-5 shadow-xl hover:border-white/20 transition group"
              >
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between">
                    <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[10px] font-mono uppercase text-zinc-400">
                      {item.category}
                    </span>
                    <span className="rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-400 font-mono">
                      {item.recovery}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="font-bold text-base text-white group-hover:text-[#a78bfa] transition">
                      {item.title}
                    </h3>
                    <p className="text-xs text-zinc-400 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="border-t border-white/5 pt-3.5 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between text-[11px] text-zinc-400">
                    <span>Target Region: {item.location}</span>
                    <span className="text-emerald-400 font-mono font-semibold">{item.timeSaved}</span>
                  </div>
                  <div className="flex items-center gap-1 text-[11px] text-[#a78bfa] font-mono">
                    <ShieldCheck size={12} />
                    <span>Rail: {item.rail}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-10 text-center">
          <Link
            href="/use-cases"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#a78bfa] hover:underline"
          >
            <span>Explore all supported dispute use cases →</span>
          </Link>
        </div>
      </Container>
    </section>
  );
}
