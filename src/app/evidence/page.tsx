import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Container from "@/components/layout/Container";
import ResearchEvidence from "@/components/evidence/ResearchEvidence";
import { constructMetadata, generateBreadcrumbSchema } from "@/lib/seo/config";

export const metadata = constructMetadata({
  title: "Empirical Research & Consumer Dispute Evidence",
  description:
    "Review consumer grievance references, regulatory context under the Consumer Protection Act (2019), and workflow design benchmarks behind OutreachAI.",
  path: "/evidence",
  keywords: [
    "consumer grievance research",
    "Consumer Protection Act 2019 data",
    "e-commerce dispute evidence",
    "logistics consumer friction study",
  ],
});

export default function EvidencePage() {
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Evidence", url: "/evidence" },
  ]);

  return (
    <div className="min-h-screen bg-[#08090d] text-zinc-100 flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <Navbar />
      <main className="flex-1 py-8 sm:py-12">
        <Container>
          <ResearchEvidence />
        </Container>
      </main>
      <Footer />
    </div>
  );
}
