import React, { useState, useEffect } from "react";
import { Work, AboutData, ContactData, NewsItem, Language } from "./types";
import {
  getWorks,
  getAboutData,
  getContactData,
  getNewsItems,
  getCachedPortfolioData
} from "./dbService";
import Navigation from "./components/Navigation";
import WorksList from "./components/WorksList";
import WorkDetailModal from "./components/WorkDetailModal";
import NewsView from "./components/NewsView";
import AboutView from "./components/AboutView";
import ContactView from "./components/ContactView";
import AdminPanel from "./components/AdminPanel";
import { defaultWorks, defaultAbout, defaultContact, defaultNews } from "./defaultData";
import { Loader2 } from "lucide-react";

export default function App() {
  // Application State
  const [currentTab, setCurrentTab] = useState<"works" | "news" | "about" | "contact" | "admin">("works");
  const [language, setLanguage] = useState<Language>("en");
  const [selectedWork, setSelectedWork] = useState<Work | null>(null);
  
  // Loaded Data States
  const [works, setWorks] = useState<Work[]>([]);
  const [newsItems, setNewsItems] = useState<NewsItem[]>([]);
  const [aboutData, setAboutData] = useState<AboutData>(defaultAbout);
  const [contactData, setContactData] = useState<ContactData>(defaultContact);
  const [isLoading, setIsLoading] = useState(true);

  // Auth state
  const [isAdmin, setIsAdmin] = useState(false);

  // ----------------------------------------------------
  // DATA LOAD & SYNC
  // ----------------------------------------------------
  const refreshFromCache = async () => {
    const cached = getCachedPortfolioData();
    setWorks(cached.works);
    setNewsItems(cached.newsItems);
    setAboutData(cached.aboutData);
    setContactData(cached.contactData);
  };

  const loadPortfolioData = async () => {
    try {
      const [worksList, newsList, about, contact] = await Promise.all([
        getWorks(),
        getNewsItems(),
        getAboutData(),
        getContactData(),
      ]);
      setWorks(worksList);
      setNewsItems(newsList);
      setAboutData(about);
      setContactData(contact);
    } catch (err) {
      console.error("Failed to load portfolio data, defaulting:", err);
      const cached = getCachedPortfolioData();
      setWorks(cached.hasCache ? cached.works : defaultWorks);
      setNewsItems(cached.hasCache ? cached.newsItems : defaultNews);
      setAboutData(cached.hasCache ? cached.aboutData : defaultAbout);
      setContactData(cached.hasCache ? cached.contactData : defaultContact);
    }
  };

  useEffect(() => {
    const startup = async () => {
      const cached = getCachedPortfolioData();
      if (cached.hasCache) {
        setWorks(cached.works);
        setNewsItems(cached.newsItems);
        setAboutData(cached.aboutData);
        setContactData(cached.contactData);
        setIsLoading(false);
        await loadPortfolioData();
      } else {
        setIsLoading(true);
        await loadPortfolioData();
        setIsLoading(false);
      }
    };
    startup();
  }, []);

  // ----------------------------------------------------
  // ADMIN STATUS PERSISTENCE
  // ----------------------------------------------------
  useEffect(() => {
    const authStatus = localStorage.getItem("jihyun_admin_authenticated");
    if (authStatus === "true") {
      setIsAdmin(true);
    }
  }, []);

  const handleLoginSuccess = () => {
    setIsAdmin(true);
    localStorage.setItem("jihyun_admin_authenticated", "true");
  };

  const handleLogout = () => {
    setIsAdmin(false);
    localStorage.removeItem("jihyun_admin_authenticated");
    if (currentTab === "admin") {
      setCurrentTab("works");
    }
  };

  // ----------------------------------------------------
  // PREVENT IMAGE SAVING / DRAGGING
  // ----------------------------------------------------
  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target && target.tagName === "IMG") {
        e.preventDefault();
      }
    };

    const handleDragStart = (e: DragEvent) => {
      const target = e.target as HTMLElement;
      if (target && target.tagName === "IMG") {
        e.preventDefault();
      }
    };

    document.addEventListener("contextmenu", handleContextMenu);
    document.addEventListener("dragstart", handleDragStart);

    return () => {
      document.removeEventListener("contextmenu", handleContextMenu);
      document.removeEventListener("dragstart", handleDragStart);
    };
  }, []);

  // ----------------------------------------------------
  // RENDER LOADING SCREEN
  // ----------------------------------------------------
  if (isLoading) {
    return (
      <div className="fixed inset-0 flex flex-col items-center justify-center bg-white space-y-3 z-50">
        <Loader2 className="w-4 h-4 text-neutral-400 animate-spin" />
        <span className="font-mono text-[9px] uppercase tracking-[0.3em] text-neutral-400 animate-pulse">
          Jihyun Seo
        </span>
      </div>
    );
  }

  // ----------------------------------------------------
  // MAIN PORTFOLIO CANVAS
  // ----------------------------------------------------
  return (
    <div className="min-h-screen bg-white text-neutral-800 font-sans antialiased selection:bg-neutral-900 selection:text-white flex flex-col md:flex-row relative">
      
      {/* 1. Sidebar Navigation (Left) */}
      <div className="no-print w-full md:w-64 flex-shrink-0">
        <Navigation
          currentTab={currentTab}
          onTabChange={(tab) => {
            setCurrentTab(tab);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          language={language}
          onLanguageChange={setLanguage}
          isAdmin={isAdmin}
          onLogout={handleLogout}
        />
      </div>

      {/* 2. Main Content Stage (Right) */}
      <main className="flex-1 p-6 sm:p-10 md:p-16 md:pl-10 relative overflow-hidden">
        
        {/* Tab views with fine animations */}
        <div className="w-full">
          {currentTab === "works" && (
            <div className="fade-in-entry">
              <WorksList
                works={works}
                onWorkSelect={setSelectedWork}
                language={language}
                fontSize={aboutData.worksFontSize}
              />
            </div>
          )}

          {currentTab === "news" && (
            <div className="fade-in-entry">
              <div className="mb-10 no-print">
                <h2 className="font-display text-xs uppercase tracking-[0.2em] text-neutral-900 font-bold">
                  {language === "en" ? "Exhibitions & News" : "Expositions & Actualités"}
                </h2>
              </div>
              <NewsView
                newsItems={newsItems}
                language={language}
                fontSize={aboutData.newsFontSize}
              />
            </div>
          )}

          {currentTab === "about" && (
            <div className="fade-in-entry">
              <AboutView
                aboutData={aboutData}
                language={language}
              />
            </div>
          )}

          {currentTab === "contact" && (
            <div className="fade-in-entry">
              <ContactView
                contactData={contactData}
                language={language}
                onTabChange={setCurrentTab}
                isAdmin={isAdmin}
                onLogout={handleLogout}
              />
            </div>
          )}

          {currentTab === "admin" && (
            <div className="fade-in-entry no-print">
              <AdminPanel
                works={works}
                newsItems={newsItems}
                aboutData={aboutData}
                contactData={contactData}
                language={language}
                onRefreshData={refreshFromCache}
                onLogout={handleLogout}
                isAdmin={isAdmin}
                onLoginSuccess={handleLoginSuccess}
              />
            </div>
          )}
        </div>
      </main>

      {/* 3. Lightbox Artwork Detail Overlay Modal (Option C) */}
      {selectedWork && (
        <WorkDetailModal
          work={selectedWork}
          onClose={() => setSelectedWork(null)}
          language={language}
        />
      )}
    </div>
  );
}
