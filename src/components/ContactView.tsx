import React from "react";
import { ContactData, Language } from "../types";
import { motion } from "motion/react";
import { Mail, Instagram, MapPin } from "lucide-react";

interface ContactViewProps {
  contactData: ContactData;
  language: Language;
}

export default function ContactView({ contactData, language }: ContactViewProps) {
  const studio = language === "en" ? contactData.studioEn : contactData.studioFr;
  const fontSizeClass = contactData.contactFontSize || "text-sm md:text-base";

  return (
    <div className="max-w-4xl mx-auto py-6 md:py-12 select-none">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="space-y-12 md:space-y-16"
      >
        {/* Title */}
        <div className="space-y-3">
          <h2 className="font-display text-xs uppercase tracking-[0.2em] text-neutral-900 font-bold">
            {language === "en" ? "Contact" : "Contact"}
          </h2>
          <p className="font-mono text-[10px] uppercase tracking-widest text-neutral-400">
            {language === "en" ? "Inquiries & Studio Visit" : "Demandes de Renseignements & Visite de l'Atelier"}
          </p>
        </div>

        {/* Big Contact Blocks */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16 pt-6 border-t border-neutral-100">
          {/* Email & Instagram (Direct Actions) */}
          <div className="space-y-8">
            {/* Email */}
            <div className="space-y-2 group">
              <span className="font-mono text-[9px] text-neutral-400 uppercase tracking-widest flex items-center gap-1.5">
                <Mail className="w-3 h-3 text-neutral-300" />
                Email
              </span>
              <div>
                <a
                  href={`mailto:${contactData.email}`}
                  id="contact-email-link"
                  className={`font-sans ${fontSizeClass} font-light text-neutral-800 hover:text-neutral-500 transition-colors underline underline-offset-8 decoration-neutral-100 group-hover:decoration-neutral-300 duration-500`}
                >
                  {contactData.email}
                </a>
              </div>
            </div>

            {/* Instagram */}
            <div className="space-y-2 group">
              <span className="font-mono text-[9px] text-neutral-400 uppercase tracking-widest flex items-center gap-1.5">
                <Instagram className="w-3 h-3 text-neutral-300" />
                Instagram
              </span>
              <div>
                <a
                  href={`https://instagram.com/${contactData.instagram}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  id="contact-instagram-link"
                  className={`font-sans ${fontSizeClass} font-light text-neutral-800 hover:text-neutral-500 transition-colors underline underline-offset-8 decoration-neutral-100 group-hover:decoration-neutral-300 duration-500`}
                >
                  @{contactData.instagram}
                </a>
              </div>
            </div>
          </div>

          {/* Studio Location (Physical presence) */}
          <div className="space-y-4">
            <div className="space-y-2">
              <span className="font-mono text-[9px] text-neutral-400 uppercase tracking-widest flex items-center gap-1.5">
                <MapPin className="w-3 h-3 text-neutral-300" />
                {language === "en" ? "Studio Address" : "Adresse de l'Atelier"}
              </span>
              <p className={`font-sans ${fontSizeClass} text-neutral-700 font-light leading-relaxed whitespace-pre-line`}>
                {studio}
              </p>
            </div>
            
            <div className="pt-2">
              <span className="inline-block font-mono text-[8px] uppercase tracking-widest text-neutral-500 bg-neutral-50 border border-neutral-100/80 px-2.5 py-1 rounded">
                {language === "en" ? "By Appointment Only" : "Uniquement sur Rendez-vous"}
              </span>
            </div>
          </div>
        </div>

        {/* Minimal Footer Signature (Olafur Eliasson & Jil Sander styled empty footer) */}
        <div className="pt-20 text-center md:text-left">
          <p className="font-mono text-[9px] tracking-[0.25em] uppercase text-neutral-300">
            © {new Date().getFullYear()} Jihyun Seo. All Rights Reserved.
          </p>
        </div>
      </motion.div>
    </div>
  );
}
