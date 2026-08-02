import React from "react";
import { Language } from "../types";
import { Lock, Unlock, Globe } from "lucide-react";

interface NavigationProps {
  currentTab: "works" | "news" | "about" | "contact" | "admin";
  onTabChange: (tab: "works" | "news" | "about" | "contact" | "admin") => void;
  language: Language;
  onLanguageChange: (lang: Language) => void;
  isAdmin: boolean;
  onLogout: () => void;
}

export default function Navigation({
  currentTab,
  onTabChange,
  language,
  onLanguageChange,
  isAdmin,
  onLogout
}: NavigationProps) {
  return (
    <nav className="w-full md:w-64 flex flex-col justify-between p-6 md:p-10 md:fixed md:h-screen bg-white md:border-r border-neutral-100/50 z-20 select-none">
      {/* Top Brand Block */}
      <div className="flex flex-col space-y-8 md:space-y-12">
        {/* Language Switcher - Repositioned to the top left */}
        <div className="flex items-center space-x-2 font-mono text-[11px] tracking-widest text-neutral-400">
          <Globe className="w-3.5 h-3.5 text-neutral-400" />
          <button
            onClick={() => onLanguageChange("en")}
            id="lang-en-btn"
            className={`transition-colors uppercase cursor-pointer focus:outline-none ${
              language === "en" ? "text-neutral-900 font-bold border-b border-neutral-900" : "hover:text-neutral-900"
            }`}
          >
            EN
          </button>
          <span>/</span>
          <button
            onClick={() => onLanguageChange("fr")}
            id="lang-fr-btn"
            className={`transition-colors uppercase cursor-pointer focus:outline-none ${
              language === "fr" ? "text-neutral-900 font-bold border-b border-neutral-900" : "hover:text-neutral-900"
            }`}
          >
            FR
          </button>
        </div>

        <div>
          <button
            onClick={() => onTabChange("works")}
            className="text-left group cursor-pointer focus:outline-none"
            id="nav-brand-btn"
          >
            <h1 className="font-display text-xl md:text-2xl font-normal tracking-[0.25em] text-neutral-900 transition-colors uppercase">
              Jihyun Seo
            </h1>
          </button>
        </div>

        {/* Menu Items */}
        <div className="flex flex-row md:flex-col flex-wrap gap-x-5 gap-y-2 md:gap-4 md:space-y-1">
          {(["works", "news", "about", "contact"] as const).map((tab) => {
            const isActive = currentTab === tab;
            const labels = {
              works: { en: "Works", fr: "Œuvres", code: "W" },
              news: { en: "News", fr: "Actualités", code: "N" },
              about: { en: "About", fr: "À Propos", code: "A" },
              contact: { en: "Contact", fr: "Contact", code: "C" }
            };

            return (
              <button
                key={tab}
                onClick={() => onTabChange(tab)}
                id={`nav-${tab}-btn`}
                className={`text-left font-sans text-xs sm:text-sm tracking-[0.15em] uppercase transition-all duration-300 relative py-1 focus:outline-none cursor-pointer whitespace-nowrap ${
                  isActive 
                    ? "text-neutral-900 font-medium" 
                    : "text-neutral-400 hover:text-neutral-900"
                }`}
              >
                {/* Show full name on all screens */}
                <span className="inline">{labels[tab][language]}</span>
                {isActive && (
                  <span className="absolute bottom-0 left-0 w-4 h-[1px] bg-neutral-900" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Block: Admin & Status */}
      <div className="flex md:flex-col justify-between items-center md:items-start pt-6 md:pt-0 mt-6 md:mt-0 border-t border-neutral-100 md:border-none gap-4">
        {/* Admin Access & Logout */}
        <div className="flex items-center gap-2">
          {isAdmin ? (
            <div className="flex items-center gap-2">
              <button
                onClick={() => onTabChange("admin")}
                id="nav-admin-active-btn"
                className={`font-mono text-[10px] tracking-widest uppercase transition-colors flex items-center gap-1 focus:outline-none cursor-pointer ${
                  currentTab === "admin" ? "text-neutral-900 font-bold" : "text-neutral-500 hover:text-neutral-900"
                }`}
              >
                <Unlock className="w-3 h-3 text-emerald-600 animate-pulse" />
                Admin
              </button>
              <span className="text-neutral-300">|</span>
              <button
                onClick={onLogout}
                id="nav-logout-btn"
                className="font-mono text-[9px] tracking-widest uppercase text-neutral-400 hover:text-red-500 transition-colors focus:outline-none cursor-pointer"
              >
                {language === "en" ? "Exit" : "Quitter"}
              </button>
            </div>
          ) : (
            <button
              onClick={() => onTabChange("admin")}
              id="nav-admin-login-btn"
              className={`font-mono text-[10px] tracking-widest uppercase transition-colors flex items-center gap-1 focus:outline-none cursor-pointer ${
                currentTab === "admin" ? "text-neutral-900 font-bold" : "text-neutral-300 hover:text-neutral-900"
              }`}
            >
              <Lock className="w-2.5 h-2.5" />
              Admin
            </button>
          )}
        </div>
      </div>
    </nav>

  );
}
