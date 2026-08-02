import React, { useEffect, useState } from "react";
import { Work, Language } from "../types";
import { motion, AnimatePresence } from "motion/react";
import { X } from "lucide-react";

interface WorkDetailModalProps {
  work: Work | null;
  onClose: () => void;
  language: Language;
}

export default function WorkDetailModal({ work, onClose, language }: WorkDetailModalProps) {
  const [activeImage, setActiveImage] = useState<string>("");
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  // Prevent body scrolling when modal is open
  useEffect(() => {
    if (work) {
      document.body.style.overflow = "hidden";
      setActiveImage(work.imageUrl);
      setIsLightboxOpen(false);
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [work]);

  // Handle escape keypress
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isLightboxOpen) {
          setIsLightboxOpen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, isLightboxOpen]);

  if (!work) return null;

  const title = language === "en" ? work.titleEn : work.titleFr;
  const medium = language === "en" ? work.mediumEn : work.mediumFr;
  const description = language === "en" ? work.descriptionEn : work.descriptionFr;
  const fontSizeClass = work.descriptionFontSize || "text-xs md:text-sm";

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 md:p-10 select-none">
        {/* Backdrop overlay */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3, ease: "easeInOut" }}
          onClick={onClose}
          className="absolute inset-0 bg-neutral-900/40 backdrop-blur-md cursor-zoom-out"
          id="modal-backdrop"
        />

        {/* Modal Container - Premium width upgraded to max-w-6xl */}
        <motion.div
          initial={{ opacity: 0, scale: 0.98, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.98, y: 15 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-full h-full sm:h-auto sm:max-h-[90vh] max-w-6xl bg-white sm:rounded-lg shadow-2xl flex flex-col md:flex-row overflow-hidden z-10"
          id="modal-content"
        >
          {/* Close button - Desktop */}
          <button
            onClick={onClose}
            id="modal-close-btn"
            className="absolute top-6 right-6 p-2 text-neutral-400 hover:text-neutral-950 transition-colors z-30 focus:outline-none cursor-pointer rounded-full hover:bg-neutral-50"
            title={language === "en" ? "Close" : "Fermer"}
          >
            <X className="w-5 h-5" />
          </button>

          {/* Image Panel (Left/Top) - Pure white backdrop, larger display limits */}
          <div className="w-full md:w-[55%] bg-white flex flex-col items-center justify-center relative min-h-[380px] md:min-h-0 overflow-hidden p-6 md:p-8">
            <div 
              onClick={() => setIsLightboxOpen(true)}
              className="w-full flex-1 flex items-center justify-center min-h-[280px] max-h-[40vh] md:max-h-[60vh] overflow-hidden cursor-zoom-in group relative"
            >
              <img
                src={activeImage || work.imageUrl}
                alt={title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain max-h-[35vh] md:max-h-[56vh] transition-all duration-500 bg-white group-hover:scale-[1.01]"
              />
              {/* Subtle visual zoom indicator on hover */}
              <div className="absolute inset-0 bg-neutral-950/[0.02] opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center" />
            </div>
            
            {/* Gallery Thumbnails (if there are detailed images) */}
            {work.detailImages && work.detailImages.length > 0 && (
              <div className="w-full mt-6 flex items-center justify-center gap-2.5 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-neutral-200">
                {[work.imageUrl, ...work.detailImages].map((imgUrl, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveImage(imgUrl)}
                    className={`w-14 h-14 flex-shrink-0 border p-0.5 transition-all bg-white relative overflow-hidden focus:outline-none cursor-pointer ${
                      (activeImage || work.imageUrl) === imgUrl ? "border-neutral-200 scale-105 opacity-100" : "border-neutral-200/50 opacity-50 hover:opacity-100"
                    }`}
                  >
                    <img src={imgUrl} alt={`Thumbnail ${idx}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Details Panel (Right/Bottom) */}
          <div className="w-full md:w-[45%] p-6 md:p-10 flex flex-col justify-between overflow-y-auto max-h-[50vh] md:max-h-[90vh] border-t md:border-t-0 md:border-l border-neutral-100">
            <div className="space-y-6 md:space-y-8">
              {/* Header */}
              <div className="space-y-2">
                <span className="font-mono text-xs text-neutral-400 tracking-widest uppercase">
                  {work.year}
                </span>
                <h2 className="font-display text-xl md:text-2xl font-light tracking-wide text-neutral-900 leading-snug">
                  {title}
                </h2>
              </div>

              {/* Technical Specifications */}
              <div className="py-4 border-t border-b border-neutral-100 space-y-3 font-mono text-[11px] tracking-wide text-neutral-500">
                <div className="flex justify-between gap-4">
                  <span className="uppercase text-neutral-400">
                    {language === "en" ? "Medium" : "Matériau"}
                  </span>
                  <span className="text-right text-neutral-800">{medium}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="uppercase text-neutral-400">
                    {language === "en" ? "Dimensions" : "Dimensions"}
                  </span>
                  <span className="text-right text-neutral-800">{work.dimensions}</span>
                </div>
              </div>

              {/* Description Statement with custom adjustable font sizes */}
              <div className="space-y-3">
                <h4 className="font-mono text-[10px] uppercase tracking-widest text-neutral-400">
                  {language === "en" ? "Statement" : "Note d'intention"}
                </h4>
                <p className={`font-sans ${fontSizeClass} text-neutral-600 leading-relaxed font-light whitespace-pre-line`}>
                  {description}
                </p>
              </div>
            </div>

            {/* Mobile Footer Dismiss Button */}
            <div className="pt-8 md:hidden mt-6">
              <button
                onClick={onClose}
                className="w-full py-2.5 bg-neutral-900 hover:bg-neutral-800 text-white font-mono text-[11px] tracking-widest uppercase transition-colors focus:outline-none cursor-pointer"
              >
                {language === "en" ? "Close" : "Fermer"}
              </button>
            </div>
          </div>
        </motion.div>

        {/* Fullscreen Lightbox for extreme-resolution artwork views */}
        <AnimatePresence>
          {isLightboxOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-8 select-none">
              {/* Semi-transparent white blur backdrop */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                onClick={() => setIsLightboxOpen(false)}
                className="absolute inset-0 bg-white/95 backdrop-blur-md cursor-zoom-out"
              />

              {/* Image Frame */}
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.3, ease: "easeOut" }}
                className="relative max-w-[96vw] max-h-[92vh] z-10 flex flex-col items-center"
              >
                <button
                  onClick={() => setIsLightboxOpen(false)}
                  className="absolute -top-12 right-0 p-2 text-neutral-500 hover:text-neutral-950 transition-colors cursor-pointer focus:outline-none"
                  title={language === "en" ? "Close" : "Fermer"}
                >
                  <X className="w-6 h-6" />
                </button>

                <div className="overflow-hidden flex items-center justify-center">
                  <img
                    src={activeImage || work.imageUrl}
                    alt={title}
                    className="max-w-[92vw] max-h-[82vh] object-contain shadow-2xl rounded-none bg-white"
                    referrerPolicy="no-referrer"
                  />
                </div>

                {title && (
                  <div className="mt-4 text-center">
                    <span className="font-sans text-xs tracking-widest text-neutral-800 uppercase font-light">
                      {title} ({work.year})
                    </span>
                  </div>
                )}
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </AnimatePresence>
  );
}
