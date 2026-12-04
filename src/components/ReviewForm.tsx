"use client";

import React, { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { m, AnimatePresence } from "framer-motion";
import {
  Star,
  CheckCircle2,
  ShieldAlert,
  Sparkles,
  Loader2,
  Phone,
  ArrowRight,
} from "lucide-react";
import { Link } from "@/i18n/routing";
import { ClientReview, ReviewSubmitResponse } from "@/types/review";

interface ReviewFormProps {
  compact?: boolean;
  onReviewSubmitted?: (review?: ClientReview, response?: ReviewSubmitResponse) => void;
}

const QUICK_CITIES = [
  "Kyle, TX",
  "Austin, TX",
  "Buda, TX",
  "San Marcos, TX",
  "New Braunfels, TX",
];

const SERVICE_KEYS = [
  "interior",
  "exterior",
  "painting",
  "drywall",
  "flooring",
  "carpentry",
  "handyman",
  "commercial",
  "custom",
] as const;

export default function ReviewForm({
  compact = false,
  onReviewSubmitted,
}: ReviewFormProps) {
  const locale = useLocale() as "en" | "es";
  const t = useTranslations("ReviewPage");
  const tServices = useTranslations("Services");

  const [rating, setRating] = useState<number>(0);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [name, setName] = useState("");
  const [city, setCity] = useState("Kyle, TX");
  const [service, setService] = useState("");
  const [contact, setContact] = useState("");
  const [comment, setComment] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<ReviewSubmitResponse | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const activeRating = hoverRating || rating;
  const isPrivateGate = rating > 0 && rating <= 3;
  const isPublicGate = rating >= 4;

  const validate = () => {
    const nextErrors: Record<string, string> = {};
    if (rating < 1 || rating > 5) nextErrors.rating = t("validation.rating");
    if (name.trim().length < 2) nextErrors.name = t("validation.name");
    if (city.trim().length < 2) nextErrors.city = t("validation.city");
    if (!service) nextErrors.service = t("validation.service");
    if (comment.trim().length < 10) nextErrors.comment = t("validation.comment");
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    if (!validate()) return;

    setSubmitting(true);
    try {
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          city: city.trim(),
          service,
          rating,
          comment: comment.trim(),
          contact: contact.trim(),
          locale,
          website,
        }),
      });

      const data: ReviewSubmitResponse = await response.json();

      if (!response.ok || !data.ok) {
        setServerError(data.error || t("validation.genericError"));
        return;
      }

      // In local_demo mode (before Google Sheets URL is configured), cache public review locally
      if (data.mode === "local_demo" && data.gate === "public" && data.review) {
        try {
          const existing = JSON.parse(
            window.localStorage.getItem("canito_demo_reviews") || "[]"
          ) as ClientReview[];
          window.localStorage.setItem(
            "canito_demo_reviews",
            JSON.stringify([data.review, ...existing].slice(0, 12))
          );
        } catch {
          // ignore storage errors
        }
      }

      setSubmitResult(data);
      onReviewSubmitted?.(data.review, data);
    } catch {
      setServerError(t("validation.genericError"));
    } finally {
      setSubmitting(false);
    }
  };

  // Success screen
  if (submitResult) {
    const isPrivate = submitResult.gate === "private";
    const isApproved = submitResult.status === "approved";

    return (
      <m.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center py-8 px-4 sm:px-6"
      >
        <div
          className={`w-16 h-16 rounded-full mx-auto mb-6 flex items-center justify-center border ${
            isPrivate
              ? "bg-amber-500/10 border-amber-500/30 text-amber-400"
              : "bg-[#D4AF37]/15 border-[#D4AF37]/40 text-[#D4AF37] shadow-[0_0_30px_rgba(212,175,55,0.25)]"
          }`}
        >
          {isPrivate ? (
            <ShieldAlert className="w-8 h-8" />
          ) : (
            <CheckCircle2 className="w-8 h-8" />
          )}
        </div>

        <h3 className="text-2xl font-extrabold text-white tracking-tight mb-3">
          {isPrivate ? t("successPrivateTitle") : t("successPublicTitle")}
        </h3>

        <p className="text-sm sm:text-base text-[#9B9B9B] leading-relaxed max-w-md mx-auto mb-8">
          {isPrivate
            ? t("successPrivateDesc")
            : isApproved
              ? t("successPublicApproved")
              : t("successPublicPending")}
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          {isPrivate && (
            <a
              href="tel:+15125637287"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#D4AF37] text-black text-xs font-bold uppercase tracking-wider hover:bg-[#e5c158] transition-colors"
            >
              <Phone className="w-4 h-4" />
              {t("callDirectly")}
            </a>
          )}

          {!compact && (
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-white/15 bg-white/[0.03] text-white hover:border-[#D4AF37]/50 hover:text-[#D4AF37] text-xs font-bold uppercase tracking-wider transition-all"
            >
              {t("backHome")}
              <ArrowRight className="w-4 h-4" />
            </Link>
          )}
        </div>
      </m.div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className={compact ? "space-y-4 text-left" : "space-y-6 text-left"} noValidate>
      {/* Hidden Honeypot Anti-Spam Input */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="review-website-field">Website</label>
        <input
          id="review-website-field"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      {/* Step 1: Interactive 5-Star Selector */}
      <div className="text-center pb-1">
        <p className="text-xs uppercase tracking-widest text-[#9B9B9B] font-semibold mb-3">
          {t("tapToRate")}
        </p>

        <div
          role="radiogroup"
          aria-label={t("tapToRate")}
          className="inline-flex items-center justify-center gap-1.5 sm:gap-3"
          onMouseLeave={() => setHoverRating(0)}
        >
          {[1, 2, 3, 4, 5].map((starValue) => {
            const filled = starValue <= activeRating;
            return (
              <button
                key={starValue}
                type="button"
                role="radio"
                aria-checked={rating === starValue}
                aria-label={`${starValue} / 5`}
                onMouseEnter={() => setHoverRating(starValue)}
                onClick={() => {
                  setRating(starValue);
                  setErrors((prev) => ({ ...prev, rating: "" }));
                }}
                className="p-1.5 rounded-xl transition-transform duration-200 hover:scale-110 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] cursor-pointer"
              >
                <Star
                  className={`w-8 h-8 sm:w-11 sm:h-11 transition-all duration-200 ${
                    filled
                      ? "fill-[#D4AF37] text-[#D4AF37] drop-shadow-[0_0_12px_rgba(212,175,55,0.55)]"
                      : "fill-transparent text-white/25 hover:text-white/50"
                  }`}
                />
              </button>
            );
          })}
        </div>

        <div className="h-6 mt-3">
          {activeRating > 0 && (
            <m.p
              key={activeRating}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className={`text-xs sm:text-sm font-bold tracking-wide ${
                activeRating >= 4 ? "text-[#D4AF37]" : "text-amber-400"
              }`}
            >
              {t(`stars.${activeRating as 1 | 2 | 3 | 4 | 5}`)}
            </m.p>
          )}
        </div>

        {errors.rating && (
          <p className="text-xs text-red-400 mt-1">{errors.rating}</p>
        )}
      </div>

      {/* Step 2: Smart Review Gate Dynamic Form */}
      <AnimatePresence mode="wait">
        {rating > 0 && (
          <m.div
            key={isPrivateGate ? "private-gate" : "public-gate"}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3 }}
            className="space-y-5"
          >
            {/* Gate Context Banner */}
            {isPublicGate ? (
              <div className="flex items-start gap-3 p-4 rounded-2xl bg-[#D4AF37]/10 border border-[#D4AF37]/25">
                <Sparkles className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
                <p className="text-xs sm:text-sm text-white/90 leading-relaxed">
                  {t("publicBanner")}
                </p>
              </div>
            ) : (
              <div className="flex items-start gap-3 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25">
                <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-amber-300 mb-1">
                    {t("privateBannerTitle")}
                  </p>
                  <p className="text-xs sm:text-sm text-white/85 leading-relaxed">
                    {t("privateBannerDesc")}
                  </p>
                </div>
              </div>
            )}

            {/* Name & Service Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#9B9B9B] mb-2">
                  {t("nameLabel")} *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errors.name) setErrors((p) => ({ ...p, name: "" }));
                  }}
                  placeholder={t("namePlaceholder")}
                  className="w-full px-4 py-3 rounded-xl bg-white/[0.03] border border-white/10 focus:border-[#D4AF37]/60 focus:outline-none text-base sm:text-sm text-white placeholder:text-white/30 transition-colors"
                />
                {errors.name && (
                  <p className="text-xs text-red-400 mt-1">{errors.name}</p>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#9B9B9B] mb-2">
                  {t("serviceLabel")} *
                </label>
                <select
                  value={service}
                  onChange={(e) => {
                    setService(e.target.value);
                    if (errors.service) setErrors((p) => ({ ...p, service: "" }));
                  }}
                  className="w-full px-4 py-3 rounded-xl bg-[#141414] border border-white/10 focus:border-[#D4AF37]/60 focus:outline-none text-base sm:text-sm text-white transition-colors"
                >
                  <option value="">{t("servicePlaceholder")}</option>
                  {SERVICE_KEYS.map((key) => (
                    <option key={key} value={tServices(`${key}.title`)}>
                      {tServices(`${key}.title`)}
                    </option>
                  ))}
                </select>
                {errors.service && (
                  <p className="text-xs text-red-400 mt-1">{errors.service}</p>
                )}
              </div>
            </div>

            {/* City with Quick Chips */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#9B9B9B] mb-2">
                {t("cityLabel")} *
              </label>
              <div className="flex flex-wrap gap-2 mb-2.5">
                {QUICK_CITIES.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => {
                      setCity(chip);
                      if (errors.city) setErrors((p) => ({ ...p, city: "" }));
                    }}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
                      city === chip
                        ? "bg-[#D4AF37] text-black"
                        : "bg-white/[0.03] border border-white/10 text-[#9B9B9B] hover:text-white hover:border-white/25"
                    }`}
                  >
                    {chip}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={city}
                onChange={(e) => {
                  setCity(e.target.value);
                  if (errors.city) setErrors((p) => ({ ...p, city: "" }));
                }}
                placeholder={t("cityPlaceholder")}
                className="w-full px-4 py-3 rounded-xl bg-white/[0.03] border border-white/10 focus:border-[#D4AF37]/60 focus:outline-none text-base sm:text-sm text-white placeholder:text-white/30 transition-colors"
              />
              {errors.city && (
                <p className="text-xs text-red-400 mt-1">{errors.city}</p>
              )}
            </div>

            {/* Private Contact Field (Only for 1-3 Stars Private Gate) */}
            {isPrivateGate && (
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-300/90 mb-2">
                  {t("contactLabel")}
                </label>
                <input
                  type="text"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder={t("contactPlaceholder")}
                  className="w-full px-4 py-3 rounded-xl bg-white/[0.03] border border-amber-500/25 focus:border-amber-400 focus:outline-none text-base sm:text-sm text-white placeholder:text-white/30 transition-colors"
                />
              </div>
            )}

            {/* Comment Textarea */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#9B9B9B] mb-2">
                {isPrivateGate
                  ? t("commentPrivateLabel")
                  : t("commentPublicLabel")}{" "}
                *
              </label>
              <textarea
                rows={compact ? 3 : 4}
                value={comment}
                onChange={(e) => {
                  setComment(e.target.value);
                  if (errors.comment) setErrors((p) => ({ ...p, comment: "" }));
                }}
                placeholder={
                  isPrivateGate
                    ? t("commentPrivatePlaceholder")
                    : t("commentPublicPlaceholder")
                }
                className="w-full px-4 py-3 rounded-xl bg-white/[0.03] border border-white/10 focus:border-[#D4AF37]/60 focus:outline-none text-base sm:text-sm text-white placeholder:text-white/30 transition-colors resize-none"
              />
              {errors.comment && (
                <p className="text-xs text-red-400 mt-1">{errors.comment}</p>
              )}
            </div>

            {serverError && (
              <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/25 rounded-xl px-4 py-3">
                {serverError}
              </p>
            )}

            {/* Submit CTA */}
            <button
              type="submit"
              disabled={submitting}
              className={`w-full py-4 px-6 rounded-xl text-xs font-extrabold uppercase tracking-widest transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 ${
                isPrivateGate
                  ? "bg-amber-400 hover:bg-amber-300 text-black shadow-lg shadow-amber-500/20"
                  : "bg-[#D4AF37] hover:bg-[#e5c158] text-black shadow-[0_0_25px_rgba(212,175,55,0.28)]"
              }`}
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {t("submitting")}
                </>
              ) : isPrivateGate ? (
                t("submitPrivate")
              ) : (
                t("submitPublic")
              )}
            </button>
          </m.div>
        )}
      </AnimatePresence>
    </form>
  );
}
