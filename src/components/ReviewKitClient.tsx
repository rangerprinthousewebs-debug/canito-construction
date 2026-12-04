"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import QRCode from "qrcode";
import { useTranslations } from "next-intl";
import {
  Copy,
  Check,
  Download,
  Printer,
  MessageCircle,
  Star,
  ExternalLink,
} from "lucide-react";

const BASE_DOMAIN = "https://www.canitoconstruction.com";

export default function ReviewKitClient({ defaultLang }: { defaultLang: "en" | "es" }) {
  const t = useTranslations("ReviewKit");
  const [targetLang, setTargetLang] = useState<"en" | "es">(defaultLang);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);

  const reviewUrl = `${BASE_DOMAIN}/${targetLang}/review`;
  const shareMessage =
    targetLang === "es"
      ? t("messageEs", { url: reviewUrl })
      : t("messageEn", { url: reviewUrl });

  useEffect(() => {
    QRCode.toDataURL(reviewUrl, {
      width: 900,
      margin: 2,
      color: {
        dark: "#0B0B0B",
        light: "#FFFFFF",
      },
      errorCorrectionLevel: "H",
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(""));
  }, [reviewUrl]);

  const handleCopy = async (text: string, type: "link" | "msg") => {
    try {
      await navigator.clipboard.writeText(text);
      if (type === "link") {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2000);
      } else {
        setCopiedMsg(true);
        setTimeout(() => setCopiedMsg(false), 2000);
      }
    } catch {
      // ignore clipboard error
    }
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const link = document.createElement("a");
    link.href = qrDataUrl;
    link.download = `canito-construction-review-qr-${targetLang}.png`;
    link.click();
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareMessage)}`;

  return (
    <div className="space-y-8">
      {/* Language Switcher for Generated QR & Message */}
      <div className="flex flex-wrap items-center justify-center gap-3 print:hidden">
        <button
          type="button"
          onClick={() => setTargetLang("en")}
          className={`px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
            targetLang === "en"
              ? "bg-[#D4AF37] text-black shadow-lg shadow-[#D4AF37]/20"
              : "bg-white/[0.03] border border-white/10 text-[#9B9B9B] hover:text-white"
          }`}
        >
          {t("englishLink")}
        </button>
        <button
          type="button"
          onClick={() => setTargetLang("es")}
          className={`px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
            targetLang === "es"
              ? "bg-[#D4AF37] text-black shadow-lg shadow-[#D4AF37]/20"
              : "bg-white/[0.03] border border-white/10 text-[#9B9B9B] hover:text-white"
          }`}
        >
          {t("spanishLink")}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        {/* Printable Luxury QR Card */}
        <div className="rounded-3xl border border-[#D4AF37]/30 bg-gradient-to-b from-[#151515] to-[#0B0B0B] p-8 sm:p-10 text-center shadow-[0_20px_60px_rgba(0,0,0,0.6)] print:border-black print:shadow-none">
          <div className="inline-flex items-center justify-center mb-4">
            <Image
              src="/logo-small.png"
              alt="Canito Construction LLC"
              width={64}
              height={64}
              className="object-contain"
            />
          </div>

          <p className="text-[10px] font-extrabold uppercase tracking-[0.25em] text-[#D4AF37] mb-2">
            CANITO CONSTRUCTION LLC
          </p>

          <h2 className="text-2xl font-extrabold text-white tracking-tight mb-2">
            {t("cardHeadline")}
          </h2>

          <div className="flex items-center justify-center gap-1 mb-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star key={i} className="w-5 h-5 fill-[#D4AF37] text-[#D4AF37]" />
            ))}
          </div>

          <p className="text-xs sm:text-sm text-[#9B9B9B] max-w-xs mx-auto mb-6 leading-relaxed">
            {t("cardSub")}
          </p>

          {/* QR Container */}
          <div className="inline-block p-4 rounded-2xl bg-white shadow-xl mb-5">
            {qrDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrDataUrl}
                alt={`QR Code for ${reviewUrl}`}
                className="w-52 h-52 sm:w-60 sm:h-60 object-contain"
              />
            ) : (
              <div className="w-52 h-52 sm:w-60 sm:h-60 bg-neutral-200 animate-pulse rounded-lg" />
            )}
          </div>

          <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#D4AF37] mb-1">
            {t("cardScan")}
          </p>
          <p className="text-xs text-white/60 font-mono break-all">
            {reviewUrl.replace("https://", "")}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 mt-7 print:hidden">
            <button
              type="button"
              onClick={handleDownloadQr}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#D4AF37] hover:bg-[#e5c158] text-black text-xs font-extrabold uppercase tracking-wider transition-all cursor-pointer"
            >
              <Download className="w-4 h-4" />
              {t("downloadQr")}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-white/15 bg-white/[0.03] text-white hover:border-[#D4AF37]/50 hover:text-[#D4AF37] text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              {t("printCard")}
            </button>
          </div>
        </div>

        {/* Direct Link & WhatsApp / SMS Copy Panel */}
        <div className="space-y-6 print:hidden text-left">
          {/* Direct URL Box */}
          <div className="rounded-3xl border border-white/10 bg-[#111111] p-6 sm:p-8">
            <p className="text-xs font-bold uppercase tracking-widest text-[#D4AF37] mb-3">
              {targetLang === "es" ? t("spanishLink") : t("englishLink")}
            </p>
            <div className="flex items-center gap-2 p-3 rounded-xl bg-black/60 border border-white/10 mb-4">
              <code className="text-xs sm:text-sm text-white/90 truncate flex-grow">
                {reviewUrl}
              </code>
              <a
                href={`/${targetLang}/review`}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded-lg text-white/60 hover:text-[#D4AF37] transition-colors"
                aria-label="Open review page"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(reviewUrl, "link")}
              className="w-full py-3 px-4 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {copiedLink ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  {t("copied")}
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-[#D4AF37]" />
                  {t("copyLink")}
                </>
              )}
            </button>
          </div>

          {/* Ready-to-Send WhatsApp / SMS Template */}
          <div className="rounded-3xl border border-white/10 bg-[#111111] p-6 sm:p-8">
            <p className="text-xs font-bold uppercase tracking-widest text-[#D4AF37] mb-3">
              {t("whatsappTitle")}
            </p>
            <div className="p-4 rounded-xl bg-black/60 border border-white/10 text-sm text-white/85 leading-relaxed mb-4">
              {shareMessage}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleCopy(shareMessage, "msg")}
                className="py-3 px-4 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {copiedMsg ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" />
                    {t("copied")}
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-[#D4AF37]" />
                    {t("copyMessage")}
                  </>
                )}
              </button>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                {t("openWhatsapp")}
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
