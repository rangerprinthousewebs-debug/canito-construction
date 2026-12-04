"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import { m, AnimatePresence } from "framer-motion";
import useEmblaCarousel from "embla-carousel-react";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize2,
  X,
  ChevronLeft,
  ChevronRight,
  MapPin,
} from "lucide-react";
import { Section, Container } from "@/components/ui/Layouts";
import { typography } from "@/design-system/tokens";

const AUTOPLAY_INTERVAL_MS = 5000;

interface VideoItem {
  id: string;
  keyPrefix: "videoBefore" | "video1" | "video2" | "video3";
  phase: "before" | "after";
  src: string;
  poster: string;
}

const VIDEO_ITEMS: VideoItem[] = [
  {
    id: "before-remodel",
    keyPrefix: "videoBefore",
    phase: "before",
    src: "/videos/project-video-before.mp4",
    poster: "/videos/project-video-before-poster.jpg",
  },
  {
    id: "interior-flow",
    keyPrefix: "video1",
    phase: "after",
    src: "/videos/project-video-1.mp4",
    poster: "/videos/project-video-1-poster.jpg",
  },
  {
    id: "master-bath-suite",
    keyPrefix: "video2",
    phase: "after",
    src: "/videos/project-video-2.mp4",
    poster: "/videos/project-video-2-poster.jpg",
  },
  {
    id: "living-kitchen-deck",
    keyPrefix: "video3",
    phase: "after",
    src: "/videos/project-video-3.mp4",
    poster: "/videos/project-video-3-poster.jpg",
  },
];

export default function VideoShowcase() {
  const t = useTranslations("VideoShowcase");
  const [emblaRef, emblaApi] = useEmblaCarousel({
    loop: true,
    align: "start",
  });

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [mutedMap, setMutedMap] = useState<Record<string, boolean>>({
    "before-remodel": true,
    "interior-flow": true,
    "master-bath-suite": true,
    "living-kitchen-deck": true,
  });
  const [modalVideo, setModalVideo] = useState<VideoItem | null>(null);
  const [mounted, setMounted] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});

  useEffect(() => {
    setMounted(true);
  }, []);

  const scrollPrev = useCallback(() => {
    emblaApi?.scrollPrev();
  }, [emblaApi]);

  const scrollNext = useCallback(() => {
    emblaApi?.scrollNext();
  }, [emblaApi]);

  const scrollTo = useCallback(
    (index: number) => {
      emblaApi?.scrollTo(index);
    },
    [emblaApi]
  );

  useEffect(() => {
    if (!emblaApi) return;
    const onSelect = () => {
      setSelectedIndex(emblaApi.selectedScrollSnap());
    };
    const onPointerDown = () => setIsDragging(true);
    const onSettle = () => setIsDragging(false);

    emblaApi.on("select", onSelect);
    emblaApi.on("pointerDown", onPointerDown);
    emblaApi.on("settle", onSettle);
    onSelect();

    return () => {
      emblaApi.off("select", onSelect);
      emblaApi.off("pointerDown", onPointerDown);
      emblaApi.off("settle", onSettle);
    };
  }, [emblaApi]);

  // Automatic horizontal carousel rotation every 5s (pauses while watching a video, hovering, dragging, or in modal)
  useEffect(() => {
    if (!emblaApi || playingId !== null || modalVideo !== null || isHovered || isDragging) {
      return;
    }

    const timer = window.setInterval(() => {
      emblaApi.scrollNext();
    }, AUTOPLAY_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [emblaApi, playingId, modalVideo, isHovered, isDragging]);

  // Pause all inline videos
  const pauseAllInline = useCallback((exceptId?: string) => {
    Object.entries(videoRefs.current).forEach(([id, el]) => {
      if (el && id !== exceptId && !el.paused) {
        el.pause();
      }
    });
  }, []);

  const togglePlay = useCallback(
    (id: string) => {
      const videoEl = videoRefs.current[id];
      if (!videoEl) return;

      if (videoEl.paused) {
        pauseAllInline(id);
        videoEl
          .play()
          .then(() => setPlayingId(id))
          .catch(() => setPlayingId(null));
      } else {
        videoEl.pause();
        setPlayingId((prev) => (prev === id ? null : prev));
      }
    },
    [pauseAllInline]
  );

  const toggleMute = useCallback((id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const videoEl = videoRefs.current[id];
    setMutedMap((prev) => {
      const nextMuted = !(prev[id] ?? true);
      if (videoEl) {
        videoEl.muted = nextMuted;
      }
      return { ...prev, [id]: nextMuted };
    });
  }, []);

  const openModal = useCallback(
    (item: VideoItem, e: React.MouseEvent) => {
      e.stopPropagation();
      pauseAllInline();
      setPlayingId(null);
      setModalVideo(item);
    },
    [pauseAllInline]
  );

  const closeModal = useCallback(() => {
    setModalVideo(null);
  }, []);

  // Lock body scroll & close modal with Escape key
  useEffect(() => {
    if (!modalVideo) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeModal();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [modalVideo, closeModal]);

  return (
    <Section
      id="videos"
      className="bg-[#0B0B0B] border-t border-white/5 overflow-hidden scroll-mt-20 py-28 sm:py-32 relative"
    >
      {/* Subtle gold ambient glow */}
      <div className="absolute top-[15%] left-[-10%] w-[360px] h-[360px] rounded-full bg-[#D4AF37]/5 blur-[120px] pointer-events-none" />

      <Container>
        {/* Header + Horizontal Controls */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
          <div className="max-w-2xl text-left">
            <m.div
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="text-xs uppercase tracking-widest text-[#D4AF37] font-semibold mb-4"
            >
              {t("badge")}
            </m.div>
            <m.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, delay: 0.1 }}
              className={`${typography.headingXL} text-white font-extrabold tracking-tight mb-4`}
            >
              {t("title")}
            </m.h2>
            <m.p
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, delay: 0.15 }}
              className="text-sm sm:text-base text-[#9B9B9B] leading-relaxed"
            >
              {t("subtitle")}
            </m.p>
          </div>

          {/* Carousel Navigation Arrows */}
          <div className="flex items-center space-x-3 shrink-0">
            <button
              type="button"
              onClick={scrollPrev}
              className="p-3.5 rounded-full border border-white/10 hover:border-[#D4AF37]/50 text-[#9B9B9B] hover:text-[#D4AF37] transition-all bg-white/[0.01] hover:bg-white/[0.03] hover:shadow-[0_0_15px_rgba(212,175,55,0.15)] cursor-pointer"
              aria-label={t("prevLabel")}
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={scrollNext}
              className="p-3.5 rounded-full border border-white/10 hover:border-[#D4AF37]/50 text-[#9B9B9B] hover:text-[#D4AF37] transition-all bg-white/[0.01] hover:bg-white/[0.03] hover:shadow-[0_0_15px_rgba(212,175,55,0.15)] cursor-pointer"
              aria-label={t("nextLabel")}
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Horizontal Auto-Advancing Carousel Viewport */}
        <m.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.9, delay: 0.15 }}
          className="overflow-hidden"
          ref={emblaRef}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          <div className="flex -ml-6">
            {VIDEO_ITEMS.map((item) => {
              const isPlaying = playingId === item.id;
              const isMuted = mutedMap[item.id] ?? true;
              const isBefore = item.phase === "before";

              return (
                <div
                  key={item.id}
                  className="flex-[0_0_85%] min-w-0 pl-6 sm:flex-[0_0_54%] lg:flex-[0_0_33.333%]"
                >
                  <div
                    className={`group relative rounded-3xl overflow-hidden border bg-[#121212] glass-card flex flex-col h-full ${
                      isBefore ? "border-amber-400/35" : "border-white/10"
                    }`}
                  >
                    {/* Vertical 9:16 Video Frame */}
                    <div
                      onClick={() => togglePlay(item.id)}
                      className="relative aspect-[9/14] sm:aspect-[9/15] w-full overflow-hidden bg-black cursor-pointer"
                    >
                      <video
                        ref={(el) => {
                          videoRefs.current[item.id] = el;
                        }}
                        src={item.src}
                        poster={item.poster}
                        muted={isMuted}
                        playsInline
                        loop
                        preload="none"
                        onEnded={() =>
                          setPlayingId((prev) => (prev === item.id ? null : prev))
                        }
                        className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02]"
                      />

                      {/* Subtle top/bottom vignette */}
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0B] via-transparent to-black/50 pointer-events-none" />

                      {/* Top Bar: BEFORE / AFTER Phase Pill + Duration + Controls */}
                      <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2 z-20">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className={`px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest shrink-0 ${
                              isBefore
                                ? "bg-amber-400 text-black shadow-[0_0_15px_rgba(251,191,36,0.4)]"
                                : "bg-[#D4AF37] text-black shadow-[0_0_15px_rgba(212,175,55,0.35)]"
                            }`}
                          >
                            {isBefore ? t("phaseBefore") : t("phaseAfter")}
                          </span>
                          <span className="hidden sm:inline-block px-2.5 py-1 rounded-full bg-black/65 backdrop-blur-md border border-white/15 text-[10px] font-semibold uppercase tracking-wider text-white/90 truncate">
                            {t(`${item.keyPrefix}.tag`)}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="px-2.5 py-1 rounded-full bg-black/65 backdrop-blur-md border border-white/10 text-[10px] font-semibold text-white/80 tabular-nums">
                            {t(`${item.keyPrefix}.duration`)}
                          </span>

                          {isPlaying && (
                            <button
                              type="button"
                              onClick={(e) => toggleMute(item.id, e)}
                              aria-label={isMuted ? t("unmuteLabel") : t("muteLabel")}
                              className="p-2 rounded-full bg-black/65 backdrop-blur-md border border-white/15 text-white hover:border-[#D4AF37]/60 hover:text-[#D4AF37] transition-colors cursor-pointer"
                            >
                              {isMuted ? (
                                <VolumeX className="w-3.5 h-3.5" />
                              ) : (
                                <Volume2 className="w-3.5 h-3.5" />
                              )}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={(e) => openModal(item, e)}
                            aria-label={t("expandLabel")}
                            className="p-2 rounded-full bg-black/65 backdrop-blur-md border border-white/15 text-white hover:border-[#D4AF37]/60 hover:text-[#D4AF37] transition-colors cursor-pointer"
                          >
                            <Maximize2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Center Play / Pause Button */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          togglePlay(item.id);
                        }}
                        aria-label={isPlaying ? t("pauseLabel") : t("playLabel")}
                        className={`absolute inset-0 m-auto w-16 h-16 rounded-full flex items-center justify-center transition-all duration-300 z-20 cursor-pointer ${
                          isPlaying
                            ? "opacity-0 group-hover:opacity-100 bg-black/60 border border-white/25 text-white backdrop-blur-md"
                            : "opacity-100 bg-[#D4AF37]/95 hover:bg-[#D4AF37] text-black shadow-[0_0_30px_rgba(212,175,55,0.45)] group-hover:scale-110"
                        }`}
                      >
                        {isPlaying ? (
                          <Pause className="w-6 h-6 fill-current" />
                        ) : (
                          <Play className="w-6 h-6 fill-current ml-0.5" />
                        )}
                      </button>
                    </div>

                    {/* Caption Footer */}
                    <div className="p-6 flex flex-col justify-between flex-grow bg-[#0F0F0F]/90 border-t border-white/5 text-left">
                      <div>
                        <span
                          className={`inline-block sm:hidden text-[10px] font-bold uppercase tracking-widest mb-1.5 ${
                            isBefore ? "text-amber-400" : "text-[#D4AF37]"
                          }`}
                        >
                          {t(`${item.keyPrefix}.tag`)}
                        </span>
                        <h3 className="text-base sm:text-lg font-bold text-white tracking-tight mb-2 group-hover:text-[#D4AF37] transition-colors duration-300">
                          {t(`${item.keyPrefix}.title`)}
                        </h3>
                        <p className="text-xs sm:text-sm text-[#9B9B9B] leading-relaxed mb-4">
                          {t(`${item.keyPrefix}.description`)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-white/60 pt-3 border-t border-white/5">
                        <MapPin className="w-3.5 h-3.5 text-[#D4AF37]" />
                        <span>{t(`${item.keyPrefix}.location`)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </m.div>

        {/* Slide Indicators (All Screen Sizes for 4 Slides) */}
        <div className="flex items-center justify-center gap-2.5 mt-8">
          {VIDEO_ITEMS.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => scrollTo(idx)}
              aria-label={`Slide ${idx + 1}: ${t(`${item.keyPrefix}.title`)}`}
              className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                selectedIndex === idx
                  ? item.phase === "before"
                    ? "w-10 bg-amber-400"
                    : "w-10 bg-[#D4AF37]"
                  : "w-2.5 bg-white/20 hover:bg-white/40"
              }`}
            />
          ))}
        </div>
      </Container>

      {/* Fullscreen Video Lightbox Modal */}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {modalVideo && (
              <m.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={closeModal}
                data-lenis-prevent
                className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-xl flex items-center justify-center p-4 sm:p-6"
              >
                <m.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.25 }}
                  onClick={(e) => e.stopPropagation()}
                  className="relative w-full max-w-md max-h-[92dvh] flex flex-col rounded-3xl overflow-hidden border border-white/15 bg-[#0B0B0B] shadow-2xl"
                >
                  <button
                    type="button"
                    onClick={closeModal}
                    aria-label={t("closeLabel")}
                    className="absolute top-4 right-4 z-30 p-2.5 rounded-full bg-black/75 border border-white/20 text-white hover:border-[#D4AF37] hover:text-[#D4AF37] transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>

                  <div className="aspect-[9/16] max-h-[75dvh] w-full bg-black flex items-center justify-center">
                    <video
                      src={modalVideo.src}
                      poster={modalVideo.poster}
                      controls
                      autoPlay
                      playsInline
                      className="w-full h-full object-contain"
                    />
                  </div>

                  <div className="p-5 border-t border-white/10 text-left">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-widest ${
                          modalVideo.phase === "before"
                            ? "bg-amber-400 text-black"
                            : "bg-[#D4AF37] text-black"
                        }`}
                      >
                        {modalVideo.phase === "before"
                          ? t("phaseBefore")
                          : t("phaseAfter")}
                      </span>
                      <span className="text-[10px] font-bold uppercase tracking-widest text-white/60">
                        {t(`${modalVideo.keyPrefix}.tag`)}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-white mt-1.5">
                      {t(`${modalVideo.keyPrefix}.title`)}
                    </h3>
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
