import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";

const ALL_PHOTOS = [
  "20260406_233654.jpg",
  "20260410_133809.jpg",
  "20260410_133811.jpg",
  "20260410_133811_1_.jpg",
  "20260410_133924.jpg",
  "20260410_134207.jpg",
  "20260410_134839.jpg",
  "20260410_142206.jpg",
  "20260410_145547.jpg",
  "20260410_145930_1_.jpg",
  "20260410_150941.jpg",
  "20260410_150944.jpg",
  "20260410_151439.jpg",
  "20260410_152346.jpg",
  "20260410_175403.jpg",
  "20260410_175418.jpg",
  "20260416_190104.jpg",
  "20260416_190205.jpg",
  "20260417_095235_1_.jpg",
  "20260421_164034.jpg",
  "20260421_171151.jpg",
  "20260425_233755.jpg",
  "20260509_143445.jpg",
  "20260509_143449.jpg",
  "20260512_092204.jpg",
  "20260517_085951.jpg",
  "20260529_055716.jpg",
  "20260529_180851.jpg",
  "20260607_202245.jpg",
  "20260610_182207.jpg",
  "20260620_095607_0_.jpg",
].map((f) => `/archives/${f}`);

const PREVIEW_COUNT = 8;

const slideVariants = {
  enter: (dir) => ({ x: dir >= 0 ? "55%" : "-55%", opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (dir) => ({ x: dir >= 0 ? "-55%" : "55%", opacity: 0 }),
};

const Lightbox = ({ photos, index, onClose, onPrev, onNext, onJump }) => {
  const [direction, setDirection] = useState(0);
  const prevIndexRef = useRef(index);

  /* track slide direction */
  useEffect(() => {
    const prev = prevIndexRef.current;
    const n = photos.length;
    if (index !== prev) {
      const forward = (index > prev && !(prev === n - 1 && index === 0)) || (prev === n - 1 && index === 0);
      setDirection(forward ? 1 : -1);
      prevIndexRef.current = index;
    }
  }, [index, photos.length]);

  /* keyboard nav */
  useEffect(() => {
    const handler = (e) => {
      if (e.key === "ArrowLeft") onPrev();
      else if (e.key === "ArrowRight") onNext();
      else if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onPrev, onNext, onClose]);

  /* body scroll lock */
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  /* touch swipe */
  const touchStart = useRef(null);
  const handleTouchStart = (e) => { touchStart.current = e.touches[0].clientX; };
  const handleTouchEnd = (e) => {
    if (touchStart.current === null) return;
    const delta = touchStart.current - e.changedTouches[0].clientX;
    if (Math.abs(delta) > 40) delta > 0 ? onNext() : onPrev();
    touchStart.current = null;
  };

  const progress = ((index + 1) / photos.length) * 100;

  return (
    <motion.div
      className="fixed inset-0 z-50 flex flex-col"
      style={{ background: "rgba(8,8,8,0.97)" }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Top bar */}
      <div className="flex items-center justify-between px-6 py-4 shrink-0" style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
        <span className="font-mono text-[10px] uppercase tracking-[0.22em]" style={{ color: "#444" }}>
          {index + 1} / {photos.length}
        </span>
        <button
          onClick={onClose}
          className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em]"
          style={{ color: "#555" }}
        >
          <span>Close</span>
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <path d="M1 1l10 10M11 1L1 11" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      {/* Image */}
      <div className="flex-1 flex items-center justify-center overflow-hidden px-4 py-4 relative">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.img
            key={index}
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            src={photos[index]}
            alt={`Archive ${index + 1}`}
            className="object-contain"
            style={{ maxHeight: "100%", maxWidth: "100%", position: "relative" }}
            transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
          />
        </AnimatePresence>

        {/* Prev / Next hit areas */}
        <button onClick={onPrev} className="absolute left-0 top-0 h-full flex items-center px-4 group" style={{ width: "15%", minWidth: 48 }} aria-label="Previous">
          <span className="flex items-center justify-center w-9 h-9 border transition-all duration-200 opacity-0 group-hover:opacity-100" style={{ borderColor: "rgba(255,255,255,0.15)", color: "#ebebeb" }}>
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M8 1L3 6l5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </span>
        </button>
        <button onClick={onNext} className="absolute right-0 top-0 h-full flex items-center px-4 group" style={{ width: "15%", minWidth: 48 }} aria-label="Next">
          <span className="flex items-center justify-center w-9 h-9 border transition-all duration-200 opacity-0 group-hover:opacity-100" style={{ borderColor: "rgba(255,255,255,0.15)", color: "#ebebeb" }}>
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M4 1l5 5-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </span>
        </button>
      </div>

      {/* Thumbnail strip */}
      <div className="shrink-0 flex gap-1.5 overflow-x-auto py-3 px-4" style={{ borderTop: "1px solid rgba(255,255,255,0.06)", scrollbarWidth: "none" }}>
        {photos.map((src, i) => (
          <button key={i} onClick={() => onJump(i)} style={{ flexShrink: 0, width: 44, height: 44, opacity: i === index ? 1 : 0.3, outline: i === index ? "1px solid #6757d4" : "none", outlineOffset: 2, overflow: "hidden", transition: "opacity 0.2s" }}>
            <img src={src} alt="" className="w-full h-full object-cover" />
          </button>
        ))}
      </div>

      {/* Progress bar */}
      <div style={{ height: 2, background: "rgba(255,255,255,0.06)", flexShrink: 0 }}>
        <motion.div
          style={{ height: "100%", background: "#6757d4", originX: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        />
      </div>
    </motion.div>
  );
};

const V2Archive = () => {
  const [lightbox, setLightbox] = useState(null);

  const openLightbox = (i) => setLightbox(i);
  const closeLightbox = () => setLightbox(null);

  const shown = useMemo(() => {
    const shuffled = [...ALL_PHOTOS].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, PREVIEW_COUNT);
  }, []);

  const goPrev = useCallback(() => {
    setLightbox((i) => (i === 0 ? shown.length - 1 : i - 1));
  }, [shown]);

  const goNext = useCallback(() => {
    setLightbox((i) => (i === shown.length - 1 ? 0 : i + 1));
  }, [shown]);

  return (
    <>
      <section
        id="archive"
        className="py-24 lg:py-32"
        style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}
      >
        <div className="v2-section">
          {/* Header */}
          <motion.div
            className="flex justify-between items-end mb-12"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            viewport={{ once: true }}
          >
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#6757d4] mb-3">04</p>
              <h2
                className="font-grotesk text-[#ebebeb]"
                style={{ fontSize: "clamp(1.8rem, 3.5vw, 3rem)", fontWeight: 600, lineHeight: 1 }}
              >
                Photo Archive
              </h2>
            </div>
            <Link
              to="/photography"
              className="group flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] transition-colors duration-200"
              style={{ color: "#444", textDecoration: "none" }}
              onMouseEnter={e => e.currentTarget.style.color = "#6757d4"}
              onMouseLeave={e => e.currentTarget.style.color = "#444"}
            >
              See All
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M2 10L10 2M10 2H4M10 2v6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
          </motion.div>

          {/* 365 exhibition */}
          <motion.div
            className="mb-2.5"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            viewport={{ once: true }}
          >
            <Link
              to="/365"
              className="group grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center p-6 md:p-10 lg:p-14 overflow-hidden"
              style={{ background: "#111111", textDecoration: "none" }}
            >
              <div className="lg:col-span-6">
                <h3
                  className="font-grotesk text-[#ebebeb]"
                  style={{ fontSize: "clamp(4.5rem, 11vw, 10rem)", fontWeight: 600, lineHeight: 0.85, letterSpacing: "-0.04em" }}
                >
                  365
                </h3>
                <p className="font-grotesk mt-6" style={{ color: "#999", fontWeight: 300, fontSize: "1rem", lineHeight: 1.7, maxWidth: "24rem" }}>
                  I took a photo every day of 2026. These are the ones I kept coming back to.
                </p>
                <span className="inline-block mt-8 pb-1 font-grotesk text-base text-[#ebebeb] border-b border-[#6757d4] group-hover:text-[#8f82e8] transition-colors duration-200">
                  Enter the exhibition
                </span>
              </div>
              <div className="lg:col-span-6 grid grid-cols-3 gap-2.5">
                {["02", "22", "12"].map((day) => (
                  <div key={day} className="overflow-hidden" style={{ aspectRatio: "3 / 4" }}>
                    <img
                      src={`/exhibition/01/${day}-s.webp`}
                      alt=""
                      className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                      loading="lazy"
                    />
                  </div>
                ))}
              </div>
            </Link>
          </motion.div>

          {/* Grid */}
          <div className="columns-2 md:columns-3 lg:columns-4 gap-2.5">
            {shown.map((src, i) => (
              <motion.div
                key={src}
                className="break-inside-avoid mb-2.5 overflow-hidden group cursor-pointer"
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: (i % 9) * 0.04, ease: [0.16, 1, 0.3, 1] }}
                viewport={{ once: true }}
                onClick={() => openLightbox(i)}
              >
                <div className="relative overflow-hidden">
                  <img
                    src={src}
                    alt={`Archive ${i + 1}`}
                    className="w-full block transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                    loading="lazy"
                  />
                  {/* hover overlay */}
                  <div
                    className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center"
                    style={{ background: "rgba(12,12,12,0.35)" }}
                  >
                    <span
                      className="flex items-center justify-center w-9 h-9 border"
                      style={{ borderColor: "rgba(255,255,255,0.6)", color: "#fff" }}
                    >
                      <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                        <path d="M1 1h10v10M1 11L11 1" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                      </svg>
                    </span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          {/* See all link below grid */}
          <motion.div
            className="flex justify-center mt-12"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
            viewport={{ once: true }}
          >
            <Link
              to="/photography"
              className="font-mono text-[11px] uppercase tracking-[0.22em] px-8 py-3.5 border transition-all duration-200 inline-block"
              style={{ borderColor: "rgba(255,255,255,0.12)", color: "#888", textDecoration: "none" }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = "#6757d4"; e.currentTarget.style.color = "#ebebeb"; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.12)"; e.currentTarget.style.color = "#888"; }}
            >
              View All {ALL_PHOTOS.length} Photos
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Lightbox portal */}
      <AnimatePresence>
        {lightbox !== null && (
          <Lightbox
            photos={shown}
            index={lightbox}
            onClose={closeLightbox}
            onPrev={goPrev}
            onNext={goNext}
            onJump={setLightbox}
          />
        )}
      </AnimatePresence>
    </>
  );
};

export default V2Archive;
