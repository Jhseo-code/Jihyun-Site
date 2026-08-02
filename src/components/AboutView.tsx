import React from "react";
import { AboutData, Language } from "../types";
import { motion } from "motion/react";
import { Printer, Download } from "lucide-react";

interface AboutViewProps {
  aboutData: AboutData;
  language: Language;
}

export default function AboutView({ aboutData, language }: AboutViewProps) {
  const bio = language === "en" ? aboutData.bioEn : aboutData.bioFr;
  const fontSizeClass = aboutData.bioFontSize || "text-sm md:text-base";
  const cvFontSizeClass = aboutData.cvFontSize || "text-[11px] md:text-[12px]";

  const getCvText = (lang: Language): string => {
    if (lang === "en") {
      if (aboutData.cvTextEn) return aboutData.cvTextEn;
      // Fallback: format sections (excluding solo exhibitions)
      return aboutData.cvSections
        .filter(sec => sec.id !== "solo" && !sec.titleEn.toLowerCase().includes("solo"))
        .map(sec => {
          const itemsStr = sec.items.map(item => `${item.year}   ${item.titleEn}`).join("\n");
          return `${sec.titleEn.toUpperCase()}\n${itemsStr}`;
        })
        .join("\n\n");
    } else {
      if (aboutData.cvTextFr) return aboutData.cvTextFr;
      // Fallback: format sections (excluding solo exhibitions)
      return aboutData.cvSections
        .filter(sec => sec.id !== "solo" && !sec.titleFr.toLowerCase().includes("personnelle"))
        .map(sec => {
          const itemsStr = sec.items.map(item => `${item.year}   ${item.titleFr}`).join("\n");
          return `${sec.titleFr.toUpperCase()}\n${itemsStr}`;
        })
        .join("\n\n");
    }
  };

  const cvText = getCvText(language);
  
  // Custom print function
  const handlePrint = () => {
    window.print();
  };

  // Helper to trigger plain-text CV download as backup
  const handleDownloadTxt = () => {
    let text = `JIHYUN SEO - CURRICULUM VITAE\n`;
    text += `==================================\n\n`;
    text += `Biography:\n${bio}\n\n`;
    text += `CV:\n${cvText}\n\n`;
    text += `Contact:\n`;
    text += `Instagram: @${aboutData.instagram}\n`;

    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `jihyun_seo_cv_${language}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-16 pb-24 md:py-6 select-none">
      
      {/* 1. Biography Section */}
      <motion.section
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="space-y-6"
      >
        <h2 className="font-display text-xs uppercase tracking-[0.2em] text-neutral-900 font-bold">
          {language === "en" ? "Biography" : "Biographie"}
        </h2>
        <div className="border border-neutral-200/60 bg-white p-6 md:p-10 shadow-[0_2px_8px_rgba(0,0,0,0.015)] rounded-none max-w-3xl">
          <div className={`font-sans ${fontSizeClass} text-neutral-700 leading-relaxed font-light space-y-6 whitespace-pre-line text-justify`}>
            {bio}
          </div>
        </div>
      </motion.section>

      {/* Divider */}
      <div className="h-[1px] bg-neutral-100" />

      {/* 2. CV Section */}
      <motion.section
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.1 }}
        className="space-y-8"
      >
        <div className="flex justify-between items-center no-print">
          <h2 className="font-display text-xs uppercase tracking-[0.2em] text-neutral-900 font-bold">
            Curriculum Vitae
          </h2>
          
          {/* CV Actions */}
          <div className="flex items-center space-x-4">
            <button
              onClick={handlePrint}
              id="cv-print-btn"
              className="font-mono text-[10px] tracking-widest text-neutral-400 hover:text-neutral-900 transition-colors uppercase flex items-center gap-1.5 focus:outline-none cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{language === "en" ? "Print / Save PDF" : "Imprimer / PDF"}</span>
            </button>
            <span className="text-neutral-200">|</span>
            <button
              onClick={handleDownloadTxt}
              id="cv-download-btn"
              className="font-mono text-[10px] tracking-widest text-neutral-400 hover:text-neutral-900 transition-colors uppercase flex items-center gap-1.5 focus:outline-none cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{language === "en" ? "Download .TXT" : "Télécharger .TXT"}</span>
            </button>
          </div>
        </div>

        {/* CV Text Area - with smaller, tighter styling */}
        <div className={`pt-6 border-t border-neutral-100/70 font-sans ${cvFontSizeClass} tracking-wide text-neutral-600 leading-[1.8] max-w-3xl space-y-1`}>
          {cvText.split("\n").map((line, idx) => {
            const trimmed = line.trim();
            if (!trimmed) {
              return <div key={idx} className="h-4" />;
            }

            // A header line: must be in all caps, containing alphabetical letters
            const hasLetters = /[a-zA-Z\u00C0-\u00FF]/.test(trimmed);
            const isHeader = hasLetters && trimmed === trimmed.toUpperCase();

            if (isHeader) {
              return (
                <div
                  key={idx}
                  className="font-display text-xs md:text-[13px] font-bold text-neutral-900 tracking-wider uppercase pt-5 pb-1.5 first:pt-0"
                >
                  {line}
                </div>
              );
            }

            return (
              <div key={idx} className="text-neutral-600 font-light whitespace-pre-wrap">
                {line}
              </div>
            );
          })}
        </div>
      </motion.section>
    </div>
  );
}
