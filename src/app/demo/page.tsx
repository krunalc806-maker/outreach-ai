import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Container from "@/components/layout/Container";
import CompetitionDemo from "@/components/demo/CompetitionDemo";
import { constructMetadata, generateBreadcrumbSchema } from "@/lib/seo/config";

export const metadata = constructMetadata({
  title: "Interactive Grievance Resolution Demo",
  description:
    "Test OutreachAI's autonomous dispute resolution prototype in sandbox simulation mode. Explore NDR exception handling and refund workflow steps.",
  path: "/demo",
  keywords: [
    "AI dispute resolution demo",
    "autonomous agent demo",
    "consumer grievance sandbox",
    "NDR simulation",
  ],
});

export default function DemoPage() {
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Interactive Demo", url: "/demo" },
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
          <CompetitionDemo />
        </Container>
      </main>
      <Footer />
    </div>
  );
}
