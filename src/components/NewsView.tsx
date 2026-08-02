import React, { useState, useEffect } from "react";
import { NewsItem, Language } from "../types";
import { motion, AnimatePresence } from "motion/react";
import { X } from "lucide-react";

interface NewsViewProps {
  newsItems: NewsItem[];
  language: Language;
  fontSize?: string;
}

export default function NewsView({ newsItems, language, fontSize }: NewsViewProps) {
  const [zoomedImageUrl, setZoomedImageUrl] = useState<string | null>(null);
  const [zoomedImageTitle, setZoomedImageTitle] = useState<string>("");

  const fontSizeClass = fontSize || "text-sm";

  // Map sub-sizes depending on main news text size
  let titleSizeClass = "text-xs";
  let dateSizeClass = "text-[10px]";

  if (fontSizeClass === "text-xs") {
    titleSizeClass = "text-[10px]";
    dateSizeClass = "text-[9px]";
  } else if (fontSizeClass === "text-xs md:text-sm") {
    titleSizeClass = "text-[11px]";
    dateSizeClass = "text-[10px]";
  } else if (fontSizeClass === "text-base" || fontSizeClass === "text-base md:text-lg") {
    titleSizeClass = "text-sm";
    dateSizeClass = "text-xs";
  } else if (fontSizeClass === "text-lg" || fontSizeClass === "text-lg md:text-xl") {
    titleSizeClass = "text-base";
    dateSizeClass = "text-sm";
  }

  // Sort news items by order
  const sortedNews = [...newsItems].sort((a, b) => a.order - b.order);

  // Separate upcoming and past items
  const upcomingItems = sortedNews.filter((item) => item.isUpcoming);
  const pastItems = sortedNews.filter((item) => !item.isUpcoming);

  useEffect(() => {
    if (zoomedImageUrl) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [zoomedImageUrl]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoomedImageUrl(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <div className="w-full max-w-4xl mx-auto py-4 md:py-8 px-4 md:px-0">
      {/* Upcoming / Featured News Block */}
      {upcomingItems.length > 0 && (
        <div className="mb-20 md:mb-28" id="upcoming-news-section">
          <h2 className="font-display text-xs uppercase tracking-[0.2em] text-neutral-900 font-bold mb-8 border-b border-neutral-100 pb-3">
            {language === "en" ? "Current & Upcoming Exhibition" : "Exposition Actuelle & À Venir"}
          </h2>
          <div className="flex flex-col md:flex-row gap-10 md:gap-16 items-center md:items-start">
            {/* Featured Image - No shadows, plain white container, larger size */}
            <motion.div 
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: "easeOut" }}
              className="w-full md:w-[50%] aspect-[3/4] max-h-[500px] sm:max-h-[600px] md:max-h-[680px] relative bg-neutral-50/50 overflow-hidden cursor-zoom-in border border-neutral-100/50"
              onClick={() => {
                setZoomedImageUrl(upcomingItems[0].imageUrl);
                setZoomedImageTitle(language === "en" ? upcomingItems[0].titleEn : upcomingItems[0].titleFr);
              }}
            >
              <img
                src={upcomingItems[0].imageUrl}
                alt={language === "en" ? upcomingItems[0].titleEn : upcomingItems[0].titleFr}
                className="absolute inset-0 w-full h-full object-cover bg-white hover:scale-[1.01] duration-500 transition-transform"
                referrerPolicy="no-referrer"
              />
            </motion.div>
 
            {/* Info Panel */}
            <motion.div 
              initial={{ opacity: 0, x: 15 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.15, ease: "easeOut" }}
              className="w-full md:w-[50%] flex flex-col justify-center py-2 md:py-6 text-left"
            >
              <div className="font-mono text-xs md:text-sm tracking-[0.25em] text-neutral-500 uppercase mb-3 md:mb-4">
                {language === "en" ? upcomingItems[0].dateTextEn : upcomingItems[0].dateTextFr}
              </div>
              <h3 className="font-display text-3xl md:text-4xl lg:text-5xl font-light tracking-tight text-neutral-900 mb-6 uppercase leading-tight">
                {language === "en" ? upcomingItems[0].titleEn : upcomingItems[0].titleFr}
              </h3>
              <p className={`text-neutral-600 ${fontSizeClass === "text-xs" ? "text-sm" : fontSizeClass === "text-xs md:text-sm" ? "text-sm md:text-base" : "text-base md:text-lg"} font-sans leading-relaxed whitespace-pre-line font-light`}>
                {language === "en" 
                  ? (upcomingItems[0].descriptionEn || "Jihyun Seo presents a new body of work exploring silent intervals and physical resonances in this solo exhibition. The show features brand new monumental installations and raw volcanic stone structures juxtaposed with mirrored steel.")
                  : (upcomingItems[0].descriptionFr || "Jihyun Seo présente un nouvel ensemble d'œuvres explorant les intervalles silencieux et les résonances physiques dans cette exposition personnelle. L'exposition présente de toutes nouvelles installations monumentales et des structures de pierre volcanique brute juxtaposées à de l'acier miroir.")}
              </p>
            </motion.div>
          </div>
        </div>
      )}

      {/* Past News Block - side by side format */}
      {pastItems.length > 0 && (
        <div id="past-news-section">
          <h2 className="font-display text-xs uppercase tracking-[0.2em] text-neutral-900 font-bold mb-8 border-b border-neutral-100 pb-2">
            {language === "en" ? "Past Exhibitions" : "Expositions Passées"}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
            {pastItems.map((item, index) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1, ease: "easeOut" }}
                className="flex flex-col bg-white"
              >
                {/* Image Container - No shadows, plain white, bounded aspect ratio and size */}
                <div 
                  className="w-full aspect-[3/4] max-h-[320px] sm:max-h-[380px] relative bg-neutral-50/50 overflow-hidden mb-4 cursor-zoom-in border border-neutral-100/50"
                  onClick={() => {
                    setZoomedImageUrl(item.imageUrl);
                    setZoomedImageTitle(language === "en" ? item.titleEn : item.titleFr);
                  }}
                >
                  <img
                    src={item.imageUrl}
                    alt={language === "en" ? item.titleEn : item.titleFr}
                    className="absolute inset-0 w-full h-full object-cover bg-white hover:scale-[1.01] duration-500 transition-transform"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="text-left">
                  <div className={`font-mono ${dateSizeClass} tracking-widest text-neutral-400 uppercase mb-1`}>
                    {language === "en" ? item.dateTextEn : item.dateTextFr}
                  </div>
                  <h3 className={`font-sans ${titleSizeClass} uppercase tracking-[0.15em] font-medium text-neutral-800`}>
                    {language === "en" ? item.titleEn : item.titleFr}
                  </h3>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Lightbox / Zoomed image Modal */}
      <AnimatePresence>
        {zoomedImageUrl && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-10 select-none">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              onClick={() => setZoomedImageUrl(null)}
              className="absolute inset-0 bg-neutral-950/80 backdrop-blur-md cursor-zoom-out"
            />

            {/* Lightbox container */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className="relative max-w-[96vw] max-h-[92vh] z-10 flex flex-col items-center"
            >
              <button
                onClick={() => setZoomedImageUrl(null)}
                className="absolute -top-12 right-0 p-2 text-white/70 hover:text-white transition-colors cursor-pointer focus:outline-none"
                title={language === "en" ? "Close" : "Fermer"}
              >
                <X className="w-6 h-6" />
              </button>

              <div className="overflow-hidden flex items-center justify-center">
                <img
                  src={zoomedImageUrl}
                  alt={zoomedImageTitle}
                  className="max-w-[92vw] max-h-[82vh] object-contain shadow-2xl rounded-none"
                  referrerPolicy="no-referrer"
                />
              </div>

              {zoomedImageTitle && (
                <div className="mt-4 text-center">
                  <span className="font-sans text-xs tracking-widest text-white/80 uppercase">
                    {zoomedImageTitle}
                  </span>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
