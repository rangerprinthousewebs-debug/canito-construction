import { getTranslations } from "next-intl/server";
import Image from "next/image";
import Navbar from "@/components/Navbar";
import Footer from "@/sections/Footer";
import SmoothScroll from "@/components/SmoothScroll";
import ReviewForm from "@/components/ReviewForm";
import { Container } from "@/components/ui/Layouts";
import { typography } from "@/design-system/tokens";

interface PageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: PageProps) {
  const { locale } = await params;
  const isEs = locale === "es";

  return {
    title: isEs
      ? "Deja Tu Reseña | Canito Construction LLC"
      : "Leave a Review | Canito Construction LLC",
    description: isEs
      ? "Comparte tu experiencia con Canito Construction LLC en Kyle y el centro de Texas."
      : "Share your remodeling or construction experience with Canito Construction LLC in Central Texas.",
    alternates: {
      canonical: `https://www.canitoconstruction.com/${locale}/review`,
      languages: {
        en: "https://www.canitoconstruction.com/en/review",
        es: "https://www.canitoconstruction.com/es/review",
        "x-default": "https://www.canitoconstruction.com/en/review",
      },
    },
  };
}

export default async function ReviewPage({ params }: PageProps) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "ReviewPage" });

  return (
    <SmoothScroll>
      <Navbar />
      <main className="flex-grow pt-24 sm:pt-32 pb-16 sm:pb-24 bg-[#0B0B0B] relative overflow-hidden">
        {/* Ambient luxury gold glow */}
        <div className="absolute top-16 left-1/2 -translate-x-1/2 w-[520px] h-[300px] rounded-full bg-[#D4AF37]/8 blur-[130px] pointer-events-none" />

        <Container className="relative z-10 px-4 sm:px-6">
          <div className="max-w-2xl mx-auto">
            {/* Header */}
            <div className="text-center mb-8 sm:mb-10">
              <div className="inline-flex items-center justify-center mb-4 sm:mb-5">
                <Image
                  src="/logo-small.png"
                  alt="Canito Construction LLC"
                  width={68}
                  height={68}
                  className="w-14 h-14 sm:w-[68px] sm:h-[68px] object-contain"
                  priority
                />
              </div>

              <div className="text-xs uppercase tracking-widest text-[#D4AF37] font-semibold mb-3">
                {t("badge")}
              </div>

              <h1
                className={`${typography.headingXL} text-white font-extrabold tracking-tight mb-3 sm:mb-4`}
              >
                {t("title")}
              </h1>

              <p className="text-sm sm:text-base text-[#9B9B9B] leading-relaxed max-w-lg mx-auto">
                {t("subtitle")}
              </p>
            </div>

            {/* Form Card */}
            <div className="rounded-3xl border border-white/10 bg-[#111111]/90 backdrop-blur-xl p-5 sm:p-10 shadow-[0_20px_60px_rgba(0,0,0,0.6)]">
              <ReviewForm />
            </div>
          </div>
        </Container>
      </main>
      <Footer />
    </SmoothScroll>
  );
}
