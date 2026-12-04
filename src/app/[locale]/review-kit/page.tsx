import { getTranslations } from "next-intl/server";
import Navbar from "@/components/Navbar";
import Footer from "@/sections/Footer";
import SmoothScroll from "@/components/SmoothScroll";
import ReviewKitClient from "@/components/ReviewKitClient";
import { Container } from "@/components/ui/Layouts";
import { typography } from "@/design-system/tokens";

interface PageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: PageProps) {
  const { locale } = await params;
  return {
    title:
      locale === "es"
        ? "Kit QR de Reseñas | Canito Construction LLC"
        : "Client Review QR Kit | Canito Construction LLC",
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function ReviewKitPage({ params }: PageProps) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "ReviewKit" });
  const defaultLang = locale === "es" ? "es" : "en";

  return (
    <SmoothScroll>
      <Navbar />
      <main className="flex-grow pt-28 pb-24 bg-[#0B0B0B] relative overflow-hidden">
        <Container className="relative z-10">
          <div className="max-w-3xl mx-auto text-center mb-12 print:hidden">
            <div className="text-xs uppercase tracking-widest text-[#D4AF37] font-semibold mb-3">
              {t("badge")}
            </div>
            <h1
              className={`${typography.headingXL} text-white font-extrabold tracking-tight mb-4`}
            >
              {t("title")}
            </h1>
            <p className="text-sm sm:text-base text-[#9B9B9B] leading-relaxed">
              {t("subtitle")}
            </p>
          </div>

          <ReviewKitClient defaultLang={defaultLang} />
        </Container>
      </main>
      <Footer />
    </SmoothScroll>
  );
}
