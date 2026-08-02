import React from "react";
import { Work, Language } from "../types";
import { motion } from "motion/react";

interface WorksListProps {
  works: Work[];
  onWorkSelect: (work: Work) => void;
  language: Language;
  fontSize?: string;
}

export default function WorksList({ works, onWorkSelect, language, fontSize }: WorksListProps) {
  const mainSizeClass = fontSize || "text-[13px]";
  
  // Compute sub-size class for details/year
  let subSizeClass = "text-[11px]";
  if (mainSizeClass === "text-[11px]") {
    subSizeClass = "text-[9px]";
  } else if (mainSizeClass === "text-[12px]") {
    subSizeClass = "text-[10px]";
  } else if (mainSizeClass === "text-sm") {
    subSizeClass = "text-[12px]";
  } else if (mainSizeClass === "text-base") {
    subSizeClass = "text-sm";
  }

  if (works.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-neutral-400 font-mono text-xs">
        <p>{language === "en" ? "No works found." : "Aucune œuvre trouvée."}</p>
      </div>
    );
  }

  return (
    <div className="space-y-16 sm:space-y-24 md:space-y-36 max-w-2xl mx-auto pb-24 select-none">
      {works.map((work, index) => {
        const title = language === "en" ? work.titleEn : work.titleFr;
        const medium = language === "en" ? work.mediumEn : work.mediumFr;
        
        return (
          <motion.div
            key={work.id}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="group cursor-zoom-in"
            onClick={() => onWorkSelect(work)}
            id={`work-item-${work.id}`}
          >
            {/* Image Wrapper with spacious margin - pure white background, no borders/shadows, larger size */}
            <div className="relative overflow-hidden bg-white flex items-center justify-center">
              {/* Overlay on hover for delicate cursor guide */}
              <div className="absolute inset-0 bg-neutral-900/[0.01] opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-10" />
              
              <img
                src={work.imageUrl}
                alt={title}
                referrerPolicy="no-referrer"
                style={{ width: work.imageWidthPercent || "100%" }}
                className="h-auto object-cover transition-transform duration-1000 ease-out group-hover:scale-[1.01] bg-white mx-auto"
              />
            </div>

            {/* Captions - Jil Sander style details beneath with narrower margin */}
            <div className={`mt-2 flex items-baseline space-x-2 font-mono ${subSizeClass} tracking-widest text-neutral-500 uppercase`}>
              <span className={`font-sans ${mainSizeClass} tracking-wider text-neutral-900 font-medium normal-case`}>
                {title}
              </span>
              <span className="text-neutral-400">{work.year}</span>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
