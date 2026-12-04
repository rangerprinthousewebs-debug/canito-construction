"use client";

import React, { useEffect, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { useLocale, useTranslations } from "next-intl";
import { m, AnimatePresence } from "framer-motion";
import { Star, PenLine, X, BadgeCheck, ChevronLeft, ChevronRight } from "lucide-react";
import useEmblaCarousel from "embla-carousel-react";
import Card from "@/components/ui/Card";
import { Section, Container } from "@/components/ui/Layouts";
import { typography } from "@/design-system/tokens";
import { ClientReview, ReviewsApiResponse, ReviewSubmitResponse } from "@/types/review";
import { calculateReviewStats, getSeedReviews } from "@/data/reviews";
import ReviewForm from "@/components/ReviewForm";

export default function Testimonials() {
  const locale = useLocale();
  const t = useTranslations("Testimonials");

  const [reviews, setReviews] = useState<ClientReview[]>(() => getSeedReviews(locale));
  const [modalOpen, setModalOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const [emblaRef, emblaApi] = useEmblaCarousel({
    loop: false,
    align: "start",
    containScroll: "trimSnaps",
  });

  const scrollPrev = useCallback(() => emblaApi?.scrollPrev(), [emblaApi]);
  const scrollNext = useCallback(() => emblaApi?.scrollNext(), [emblaApi]);

  // Fetch live approved reviews from /api/reviews (Google Sheets backend)
  useEffect(() => {
    let active = true;

    async function loadReviews() {
      try {
        const res = await fetch(`/api/reviews?locale=${locale}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data: ReviewsApiResponse = await res.json();
        if (!active || !Array.isArray(data.reviews)) return;

        let merged = data.reviews;

        // If Sheets isn't connected yet, also merge any local preview submissions
        if (!data.connected && typeof window !== "undefined") {
          try {
            const localDemo = JSON.parse(
              window.localStorage.getItem("canito_demo_reviews") || "[]"
            ) as ClientReview[];
            if (Array.isArray(localDemo) && localDemo.length > 0) {
              const existingIds = new Set(merged.map((r) => r.id));
              const freshLocal = localDemo.filter((r) => !existingIds.has(r.id));
              merged = [...freshLocal, ...merged];
            }
          } catch {
            // ignore storage errors
          }
        }

        setReviews(merged);
      } catch {
        // Silently keep seed reviews on transient network failure
      }
    }

    loadReviews();
    return () => {
      active = false;
    };
  }, [locale]);

  // Lock body scroll & close modal with Escape
  useEffect(() => {
    if (!modalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [modalOpen]);

  const stats = calculateReviewStats(reviews);
  const showCarouselArrows = reviews.length > 3;

  const handleReviewSubmitted = (
    newReview?: ClientReview,
    response?: ReviewSubmitResponse
  ) => {
    if (
      newReview &&
      response &&
      response.gate === "public" &&
      (response.status === "approved" || response.mode === "local_demo")
    ) {
      setReviews((prev) => [newReview, ...prev]);
    }
  };

  // GPU-only animations: no filter/blur
  const itemReveal = (idx: number) => ({
    hidden: { opacity: 0, y: 30 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.7,
        delay: Math.min(idx, 3) * 0.08,
        ease: [0.16, 1, 0.3, 1] as const,
      },
    },
  });

  return (
    <Section
      id="testimonials"
      className="bg-[#0B0B0B] border-t border-white/5 scroll-mt-20 py-32 relative overflow-hidden"
    >
      <div className="absolute top-[20%] left-[-10%] w-[320px] h-[320px] rounded-full bg-[#D4AF37]/5 blur-[110px] pointer-events-none" />

      <Container>
        {/* Header + Aggregate Rating + Leave a Review CTA */}
        <div className="max-w-3xl mb-16 text-center mx-auto">
          <m.div
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-xs uppercase tracking-widest text-[#D4AF37] font-semibold mb-4"
          >
            {t("title")}
          </m.div>

          <m.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.1 }}
            className={`${typography.headingXL} text-white font-extrabold tracking-tight mb-6`}
          >
            {t("subtitle")}
          </m.h2>

          {/* Aggregate Rating Pill + CTA */}
          <m.div
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, delay: 0.15 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-6"
          >
            <div className="inline-flex items-center gap-3 px-5 py-2.5 rounded-full bg-white/[0.02] border border-white/10">
              <div className="flex items-center gap-0.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className="w-4 h-4 fill-[#D4AF37] text-[#D4AF37]"
                  />
                ))}
              </div>
              <span className="text-sm font-extrabold text-white tabular-nums">
                {stats.averageRating.toFixed(1)}
              </span>
              <span className="text-xs text-[#9B9B9B] border-l border-white/10 pl-3">
                {t("basedOn", { count: stats.totalCount })}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#D4AF37] hover:bg-[#e5c158] text-black text-xs font-extrabold uppercase tracking-wider transition-all shadow-[0_0_20px_rgba(212,175,55,0.25)] hover:scale-[1.03] active:scale-[0.98] cursor-pointer"
            >
              <PenLine className="w-3.5 h-3.5" />
              {t("leaveReviewCta")}
            </button>
          </m.div>
        </div>

        {/* Optional Carousel Controls when > 3 reviews */}
        {showCarouselArrows && (
          <div className="flex items-center justify-end gap-2.5 mb-6">
            <button
              type="button"
              onClick={scrollPrev}
              aria-label="Previous review"
              className="p-3 rounded-full border border-white/10 hover:border-[#D4AF37]/50 text-[#9B9B9B] hover:text-[#D4AF37] transition-all bg-white/[0.01] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={scrollNext}
              aria-label="Next review"
              className="p-3 rounded-full border border-white/10 hover:border-[#D4AF37]/50 text-[#9B9B9B] hover:text-[#D4AF37] transition-all bg-white/[0.01] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Testimonial Cards (Horizontal Carousel via Embla) */}
        <div className="overflow-hidden" ref={emblaRef}>
          <div className="flex -ml-6">
            {reviews.map((item, index) => (
              <m.div
                key={item.id}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-50px" }}
                variants={itemReveal(index)}
                className="flex-[0_0_100%] min-w-0 pl-6 md:flex-[0_0_50%] lg:flex-[0_0_33.333%]"
              >
                <Card
                  variant="feature"
                  className="p-8 flex flex-col justify-between h-full min-h-[270px] group border border-white/10 glass-card text-left"
                >
                  <div>
                    {/* Rating stars + Service badge */}
                    <div className="flex items-center justify-between gap-2 mb-6">
                      <div className="flex space-x-1">
                        {Array.from({ length: item.rating }).map((_, i) => (
                          <span
                            key={i}
                            className="text-[#D4AF37] text-base drop-shadow-[0_0_8px_rgba(212,175,55,0.4)]"
                          >
                            ★
                          </span>
                        ))}
                      </div>
                      {item.service && (
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-white/50 bg-white/[0.03] border border-white/10 px-2.5 py-1 rounded-full truncate max-w-[200px]">
                          {item.service}
                        </span>
                      )}
                    </div>

                    {/* Comment */}
                    <p className="text-sm text-white/85 leading-relaxed italic mb-6">
                      &ldquo;{item.comment}&rdquo;
                    </p>
                  </div>

                  {/* Client info */}
                  <div className="border-t border-white/5 pt-4 flex items-center justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-white text-xs tracking-tight flex items-center gap-1.5">
                        {item.name}
                        <BadgeCheck className="w-3.5 h-3.5 text-[#D4AF37]" />
                      </h3>
                      <p className="text-[10px] text-[#9B9B9B] mt-0.5 uppercase tracking-wider font-bold">
                        {item.city}
                      </p>
                    </div>
                    <span className="text-[9px] uppercase tracking-widest text-[#D4AF37]/80 font-semibold">
                      {t("verifiedClient")}
                    </span>
                  </div>
                </Card>
              </m.div>
            ))}
          </div>
        </div>
      </Container>

      {/* Review Submission Modal (Portaled to body so Navbar / MobileStickyCTA can never overlap it) */}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {modalOpen && (
              <m.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setModalOpen(false)}
                data-lenis-prevent
                className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-xl flex items-end sm:items-center justify-center p-0 sm:p-4"
              >
                <m.div
                  initial={{ opacity: 0, y: 24, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 24, scale: 0.98 }}
                  transition={{ duration: 0.25 }}
                  onClick={(e) => e.stopPropagation()}
                  data-lenis-prevent
                  className="relative w-full sm:max-w-xl max-h-[92dvh] sm:max-h-[88dvh] flex flex-col rounded-t-3xl sm:rounded-3xl border border-white/15 bg-[#101010] shadow-2xl overflow-hidden"
                >
                  {/* Sticky Header with always-accessible Close button */}
                  <div className="shrink-0 flex items-start justify-between gap-4 px-5 sm:px-8 pt-5 pb-4 border-b border-white/10 bg-[#101010]">
                    <div className="text-left">
                      <h3 className="text-lg sm:text-2xl font-extrabold text-white tracking-tight">
                        {t("modalTitle")}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#9B9B9B] mt-1">
                        {t("modalSubtitle")}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setModalOpen(false)}
                      aria-label="Close"
                      className="shrink-0 p-2 rounded-full bg-white/[0.06] border border-white/15 text-white/80 hover:text-[#D4AF37] hover:border-[#D4AF37]/50 transition-colors cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Scrollable Form Body */}
                  <div
                    data-lenis-prevent
                    className="overflow-y-auto overscroll-contain px-5 sm:px-8 pt-5 pb-[max(2rem,env(safe-area-inset-bottom))]"
                  >
                    <ReviewForm
                      compact
                      onReviewSubmitted={handleReviewSubmitted}
                    />
                  </div>
                </m.div>
              </m.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </Section>
  );
}
