import React from "react";
import { AboutData, Language } from "../types";
import { motion } from "motion/react";
import { Download } from "lucide-react";
import { jsPDF } from "jspdf";

interface AboutViewProps {
  aboutData: AboutData;
  language: Language;
}

export default function AboutView({ aboutData, language }: AboutViewProps) {
  const bio = (language === "en" ? aboutData.bioEn : aboutData.bioFr) || "";
  const statement = (language === "en" ? aboutData.statementEn : aboutData.statementFr) || "";
  const fontSizeClass = aboutData.bioFontSize || "text-sm md:text-base";

  const getCvText = (lang: Language): string => {
    if (lang === "en") {
      if (aboutData.cvTextEn) return aboutData.cvTextEn;
      return (aboutData.cvSections || [])
        .filter(sec => sec.id !== "solo" && !sec.titleEn.toLowerCase().includes("solo"))
        .map(sec => {
          const itemsStr = sec.items.map(item => `${item.year}   ${item.titleEn}`).join("\n");
          return `${sec.titleEn.toUpperCase()}\n${itemsStr}`;
        })
        .join("\n\n");
    } else {
      if (aboutData.cvTextFr) return aboutData.cvTextFr;
      return (aboutData.cvSections || [])
        .filter(sec => sec.id !== "solo" && !sec.titleFr.toLowerCase().includes("personnelle"))
        .map(sec => {
          const itemsStr = sec.items.map(item => `${item.year}   ${item.titleFr}`).join("\n");
          return `${sec.titleFr.toUpperCase()}\n${itemsStr}`;
        })
        .join("\n\n");
    }
  };

  const cvText = getCvText(language);
  const customFileUrl = language === "en" ? aboutData.cvFileUrlEn : aboutData.cvFileUrlFr;
  const customFileName = language === "en" ? aboutData.cvFileNameEn : aboutData.cvFileNameFr;

  // Generate and download a clean A4 PDF directly
  const generateCvPdf = () => {
    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    const pageWidth = 210;
    const pageHeight = 297;
    const margin = 20;
    const contentWidth = pageWidth - margin * 2;
    let y = 25;

    const checkAddPage = (neededSpace: number) => {
      if (y + neededSpace > pageHeight - margin) {
        doc.addPage();
        y = margin;
      }
    };

    // Header: Artist Name
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.setTextColor(20, 20, 20);
    doc.text("JIHYUN SEO", margin, y);
    y += 6;

    // Subtitle
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(110, 110, 110);
    doc.text(language === "en" ? "Visual Artist & Sculptor" : "Artiste Plasticienne & Sculptrice", margin, y);
    y += 5;

    // Divider Line
    doc.setDrawColor(215, 215, 215);
    doc.setLineWidth(0.3);
    doc.line(margin, y, pageWidth - margin, y);
    y += 9;

    // Biography section in PDF
    if (bio.trim().length > 0) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(30, 30, 30);
      doc.text(language === "en" ? "BIOGRAPHY" : "BIOGRAPHIE", margin, y);
      y += 5.5;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(60, 60, 60);
      const bioLines = doc.splitTextToSize(bio, contentWidth);
      for (const line of bioLines) {
        checkAddPage(5);
        doc.text(line, margin, y);
        y += 4.3;
      }

      y += 7;
    }

    // Artist Statement / Démarche in PDF
    if (statement.trim().length > 0) {
      checkAddPage(15);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(30, 30, 30);
      doc.text(language === "en" ? "ARTIST STATEMENT" : "DÉMARCHE", margin, y);
      y += 5.5;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(60, 60, 60);
      const statementLines = doc.splitTextToSize(statement, contentWidth);
      for (const line of statementLines) {
        checkAddPage(5);
        doc.text(line, margin, y);
        y += 4.3;
      }

      y += 7;
    }

    // CV Section Header
    if (cvText.trim().length > 0) {
      checkAddPage(15);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(30, 30, 30);
      doc.text("CURRICULUM VITAE", margin, y);
      y += 6;

      const lines = cvText.split("\n");
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) {
          y += 3;
          continue;
        }

        const hasLetters = /[a-zA-Z\u00C0-\u00FF]/.test(trimmed);
        const isHeader = hasLetters && trimmed === trimmed.toUpperCase();

        if (isHeader) {
          checkAddPage(12);
          y += 2.5;
          doc.setFont("helvetica", "bold");
          doc.setFontSize(9);
          doc.setTextColor(30, 30, 30);
          doc.text(trimmed, margin, y);
          y += 4.8;
        } else {
          doc.setFont("helvetica", "normal");
          doc.setFontSize(8);
          doc.setTextColor(70, 70, 70);
          const split = doc.splitTextToSize(trimmed, contentWidth);
          for (const s of split) {
            checkAddPage(4.5);
            doc.text(s, margin, y);
            y += 3.8;
          }
        }
      }
    }

    // Footer
    checkAddPage(15);
    y += 6;
    doc.setDrawColor(230, 230, 230);
    doc.setLineWidth(0.2);
    doc.line(margin, y, pageWidth - margin, y);
    y += 5.5;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(140, 140, 140);
    doc.text(
      `Jihyun Seo  |  Instagram: @${aboutData.instagram || "jihyunseo"}  |  Paris / Seoul`,
      margin,
      y
    );

    doc.save(`Jihyun_Seo_CV_${language.toUpperCase()}.pdf`);
  };

  // Direct file download (never displays CV inline)
  const handleDownloadCv = () => {
    if (customFileUrl) {
      const link = document.createElement("a");
      link.href = customFileUrl;
      link.download = customFileName || `Jihyun_Seo_CV_${language.toUpperCase()}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      generateCvPdf();
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-14 pb-24 md:py-6 select-none">
      
      {/* 1. Bio / Démarche Section(s) */}
      {bio.trim().length > 0 && (
        <motion.section
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="space-y-5"
        >
          <h2 className="font-display text-xs uppercase tracking-[0.2em] text-neutral-900 font-bold">
            {statement.trim().length > 0 ? "Bio" : "Bio / Démarche"}
          </h2>
          <div className="border border-neutral-200/60 bg-white p-6 md:p-10 shadow-[0_2px_8px_rgba(0,0,0,0.015)] rounded-none max-w-3xl">
            <div className={`font-sans ${fontSizeClass} text-neutral-700 leading-relaxed font-light space-y-6 whitespace-pre-line text-justify`}>
              {bio}
            </div>
          </div>
        </motion.section>
      )}

      {/* 2. Démarche Section */}
      {statement.trim().length > 0 && (
        <motion.section
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.08 }}
          className="space-y-5"
        >
          <h2 className="font-display text-xs uppercase tracking-[0.2em] text-neutral-900 font-bold">
            Démarche
          </h2>
          <div className="border border-neutral-200/60 bg-white p-6 md:p-10 shadow-[0_2px_8px_rgba(0,0,0,0.015)] rounded-none max-w-3xl">
            <div className={`font-sans ${fontSizeClass} text-neutral-700 leading-relaxed font-light space-y-6 whitespace-pre-line text-justify`}>
              {statement}
            </div>
          </div>
        </motion.section>
      )}

      {/* 3. CV Download Only (no visible CV contents on screen) */}
      <motion.section
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.14 }}
        className="pt-8 border-t border-neutral-100 max-w-3xl flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="space-y-1">
          <h2 className="font-display text-xs uppercase tracking-[0.2em] text-neutral-900 font-bold">
            Curriculum Vitae
          </h2>
          <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-400">
            {language === "en"
              ? "Available via file download only"
              : "Disponible uniquement par téléchargement"}
          </p>
        </div>

        <button
          onClick={handleDownloadCv}
          id="cv-download-pdf-btn"
          className="px-5 py-2.5 bg-neutral-900 hover:bg-neutral-800 text-white font-mono text-[10px] uppercase tracking-widest transition-all duration-200 inline-flex items-center gap-2 focus:outline-none cursor-pointer group shrink-0 self-start sm:self-auto"
        >
          <Download className="w-3.5 h-3.5 transition-transform duration-200 group-hover:-translate-y-0.5" />
          <span>{language === "en" ? "Download CV" : "Télécharger le CV"}</span>
        </button>
      </motion.section>
    </div>
  );
}
