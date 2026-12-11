import React, { useState, useRef, useEffect } from "react";
import { Work, AboutData, ContactData, Language, CvItem, CvSection, NewsItem } from "../types";
import { 
  verifyAdminPasscode, 
  updateAdminPasscode,
  saveWork, 
  saveWorksOrder,
  deleteWork, 
  saveAboutData, 
  saveContactData,
  saveNewsItem,
  deleteNewsItem,
  syncAllLocalToCloud,
  SyncResult
} from "../dbService";
import { presetWorkImages } from "../defaultData";
import { 
  Eye, EyeOff, Save, Plus, Trash2, Edit3, ArrowUp, ArrowDown, LogOut, CheckCircle, Upload, Image as ImageIcon, X, FileText, Download, ChevronLeft, ChevronRight, GripVertical, RefreshCw
} from "lucide-react";

// Helpers to format old cvSections data to plain text on first load if cvText fields are empty
const getInitialCvText = (data: AboutData, lang: Language): string => {
  if (lang === "en") {
    if (data.cvTextEn) return data.cvTextEn;
    if (!data.cvSections) return "";
    return data.cvSections
      .filter(sec => sec.id !== "solo" && !sec.titleEn.toLowerCase().includes("solo"))
      .map(sec => {
        const itemsStr = sec.items.map(item => `${item.year}   ${item.titleEn}`).join("\n");
        return `${sec.titleEn.toUpperCase()}\n${itemsStr}`;
      })
      .join("\n\n");
  } else {
    if (data.cvTextFr) return data.cvTextFr;
    if (!data.cvSections) return "";
    return data.cvSections
      .filter(sec => sec.id !== "solo" && !sec.titleFr.toLowerCase().includes("personnelle"))
      .map(sec => {
        const itemsStr = sec.items.map(item => `${item.year}   ${item.titleFr}`).join("\n");
        return `${sec.titleFr.toUpperCase()}\n${itemsStr}`;
      })
      .join("\n\n");
  }
};

const prepareAboutForm = (data: AboutData): AboutData => {
  return {
    ...data,
    statementEn: data.statementEn ?? "",
    statementFr: data.statementFr ?? "",
    cvTextEn: data.cvTextEn || getInitialCvText(data, "en"),
    cvTextFr: data.cvTextFr || getInitialCvText(data, "fr"),
    bioFontSize: data.bioFontSize || "text-sm md:text-base",
    cvFontSize: data.cvFontSize || "text-[11px] md:text-[12px]",
    newsFontSize: data.newsFontSize || "text-sm",
    worksFontSize: data.worksFontSize || "text-[13px]"
  };
};

interface AdminPanelProps {
  works: Work[];
  newsItems: NewsItem[];
  aboutData: AboutData;
  contactData: ContactData;
  language: Language;
  onRefreshData: () => Promise<void>;
  onLogout: () => void;
  isAdmin: boolean;
  onLoginSuccess: () => void;
}

export default function AdminPanel({
  works,
  newsItems,
  aboutData,
  contactData,
  language,
  onRefreshData,
  onLogout,
  isAdmin,
  onLoginSuccess
}: AdminPanelProps) {
  // Passcode login state
  const [passcode, setPasscode] = useState("");
  const [showPasscode, setShowPasscode] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Sub-tabs in Admin Control
  const [adminTab, setAdminTab] = useState<"works" | "news" | "about" | "cv" | "contact" | "settings">("works");
  
  // Feedback States
  const [saveStatus, setSaveStatus] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Image Upload / Drag State
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const newsFileInputRef = useRef<HTMLInputElement>(null);
  const detailFileInputRef = useRef<HTMLInputElement>(null);
  const cvFileInputRefEn = useRef<HTMLInputElement>(null);
  const cvFileInputRefFr = useRef<HTMLInputElement>(null);
  const [isDetailDragging, setIsDetailDragging] = useState(false);
  const [draggedDetailIdx, setDraggedDetailIdx] = useState<number | null>(null);
  const [dragOverDetailIdx, setDragOverDetailIdx] = useState<number | null>(null);
  const [localWorks, setLocalWorks] = useState<Work[]>(works);
  const [draggedWorkIdx, setDraggedWorkIdx] = useState<number | null>(null);
  const [dragOverWorkIdx, setDragOverWorkIdx] = useState<number | null>(null);

  useEffect(() => {
    setLocalWorks(works);
  }, [works]);

  // Image Upload Settings States
  const [uploadMaxDim, setUploadMaxDim] = useState<number>(1200);
  const [uploadQuality, setUploadQuality] = useState<number>(0.75);
  const [isSyncingAll, setIsSyncingAll] = useState(false);

  // Form State - Work Edit/Create
  const [editingWorkId, setEditingWorkId] = useState<string | null>(null);
  const [workForm, setWorkForm] = useState<Omit<Work, "id">>({
    titleEn: "",
    titleFr: "",
    year: String(new Date().getFullYear()),
    mediumEn: "",
    mediumFr: "",
    dimensions: "",
    descriptionEn: "",
    descriptionFr: "",
    imageUrl: "",
    detailImages: [],
    descriptionFontSize: "text-xs md:text-sm",
    order: works.reduce((max, w) => Math.max(max, w.order || 0), 0) + 1,
    imageWidthPercent: "100%"
  });

  // Form State - News Edit/Create
  const [editingNewsId, setEditingNewsId] = useState<string | null>(null);
  const [newsForm, setNewsForm] = useState<Omit<NewsItem, "id">>({
    titleEn: "",
    titleFr: "",
    dateTextEn: "",
    dateTextFr: "",
    imageUrl: "",
    isUpcoming: false,
    order: newsItems.length + 1,
    descriptionEn: "",
    descriptionFr: ""
  });

  // Preset Artwork Image Selection
  const presetImages = presetWorkImages;

  // Biography & CV Form States
  const [aboutForm, setAboutForm] = useState<AboutData>(() => prepareAboutForm(aboutData));
  
  // Contact Form State
  const [contactForm, setContactForm] = useState<ContactData>({ ...contactData });

  // Settings State - Passcode Change
  const [newPasscode, setNewPasscode] = useState("");
  const [confirmPasscode, setConfirmPasscode] = useState("");

  // Trigger feedback banner
  const triggerFeedback = (type: "success" | "error", message: string) => {
    setSaveStatus({ type, message });
    setTimeout(() => {
      setSaveStatus(null);
    }, 6000);
  };

  const reportSyncOutcome = (res: SyncResult, successMessage: string) => {
    if (res.synced) {
      triggerFeedback("success", successMessage);
    } else {
      triggerFeedback(
        "error",
        language === "en"
          ? `Saved locally on this browser only (Cloud sync failed: ${res.error || "Unknown error"})`
          : `Enregistré localement uniquement (Échec synchro serveur : ${res.error || "Erreur"})`
      );
    }
  };

  const handleSyncAllToCloud = async () => {
    setIsSyncingAll(true);
    try {
      const res = await syncAllLocalToCloud();
      await onRefreshData();
      if (res.synced) {
        triggerFeedback(
          "success",
          language === "en"
            ? `Synced ${res.syncedCount} items to server! Mobile & PC are now up to date.`
            : `${res.syncedCount} éléments synchronisés ! Mobile et PC sont à jour.`
        );
      } else {
        triggerFeedback(
          "error",
          language === "en"
            ? `Partial sync (${res.syncedCount} ok). Errors: ${res.errors[0]}`
            : `Synchro partielle (${res.syncedCount} ok). Erreur : ${res.errors[0]}`
        );
      }
    } finally {
      setIsSyncingAll(false);
    }
  };

  // ----------------------------------------------------
  // LOGIN SUBMIT
  // ----------------------------------------------------
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    setLoginError("");
    try {
      const isCorrect = await verifyAdminPasscode(passcode);
      if (isCorrect) {
        onLoginSuccess();
        // Initialize aboutForm and contactForm with the latest fetched props
        setAboutForm(prepareAboutForm(aboutData));
        setContactForm({ ...contactData });
      } else {
        setLoginError(
          language === "en" 
            ? "Incorrect passcode. Please try again." 
            : "Code d'accès incorrect. Veuillez réessayer."
        );
      }
    } catch (err) {
      setLoginError("Verification failed.");
    } finally {
      setIsLoggingIn(false);
    }
  };

  // ----------------------------------------------------
  // IMAGE COMPRESSION TO BASE64 (Legendary Canvas Resizer)
  // ----------------------------------------------------
  const processImageFile = (file: File, target: "work" | "news" | "detail") => {
    if (!file.type.startsWith("image/")) {
      triggerFeedback("error", language === "en" ? "Only image files are permitted" : "Seuls les fichiers image sont autorisés");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        // Dynamic Canvas Compression & Resize based on user-controlled settings
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;
        const maxDim = uploadMaxDim;

        if (maxDim < 9999 && (width > maxDim || height > maxDim)) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          // Compress to JPEG using user's desired quality
          const compressedBase64 = canvas.toDataURL("image/jpeg", uploadQuality);
          if (target === "work") {
            setWorkForm(prev => ({ ...prev, imageUrl: compressedBase64 }));
          } else if (target === "detail") {
            setWorkForm(prev => ({
              ...prev,
              detailImages: [...(prev.detailImages || []), compressedBase64]
            }));
          } else {
            setNewsForm(prev => ({ ...prev, imageUrl: compressedBase64 }));
          }
          triggerFeedback("success", language === "en" ? "Image optimized and loaded" : "Image optimisée et chargée");
        }
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processImageFile(e.dataTransfer.files[0], "work");
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processImageFile(e.target.files[0], "work");
    }
  };

  const handleDetailFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDetailDragging(false);
    if (e.dataTransfer.files) {
      for (let i = 0; i < e.dataTransfer.files.length; i++) {
        const file = e.dataTransfer.files[i];
        if (file) {
          processImageFile(file, "detail");
        }
      }
    }
  };

  const handleDetailFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      for (let i = 0; i < e.target.files.length; i++) {
        const file = e.target.files[i];
        if (file) {
          processImageFile(file, "detail");
        }
      }
    }
  };

  const moveDetailImage = (fromIdx: number, toIdx: number) => {
    setWorkForm(prev => {
      const list = [...(prev.detailImages || [])];
      if (fromIdx < 0 || fromIdx >= list.length || toIdx < 0 || toIdx >= list.length || fromIdx === toIdx) {
        return prev;
      }
      const [moved] = list.splice(fromIdx, 1);
      list.splice(toIdx, 0, moved);
      return { ...prev, detailImages: list };
    });
  };

  const handleNewsFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processImageFile(e.dataTransfer.files[0], "news");
    }
  };

  const handleNewsFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processImageFile(e.target.files[0], "news");
    }
  };

  const handleCvFileUpload = (file: File, lang: "en" | "fr") => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = e.target?.result as string;
      if (lang === "en") {
        setAboutForm(prev => ({
          ...prev,
          cvFileUrlEn: base64,
          cvFileNameEn: file.name
        }));
      } else {
        setAboutForm(prev => ({
          ...prev,
          cvFileUrlFr: base64,
          cvFileNameFr: file.name
        }));
      }
      triggerFeedback(
        "success", 
        language === "en" 
          ? `Document "${file.name}" attached successfully!` 
          : `Document "${file.name}" joint avec succès!`
      );
    };
    reader.readAsDataURL(file);
  };

  const handleCvFileRemove = (lang: "en" | "fr") => {
    if (lang === "en") {
      setAboutForm(prev => ({
        ...prev,
        cvFileUrlEn: "",
        cvFileNameEn: ""
      }));
    } else {
      setAboutForm(prev => ({
        ...prev,
        cvFileUrlFr: "",
        cvFileNameFr: ""
      }));
    }
    triggerFeedback(
      "success",
      language === "en" ? "Attached CV file removed." : "Fichier CV joint supprimé."
    );
  };


  // ----------------------------------------------------
  // WORKS OPERATIONS (CRUD)
  // ----------------------------------------------------
  const handleSaveWorkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workForm.imageUrl) {
      triggerFeedback("error", language === "en" ? "Please upload or select an artwork image" : "Veuillez télécharger ou sélectionner une image de l'œuvre");
      return;
    }
    setIsSaving(true);
    try {
      const newId = editingWorkId || `work-${Date.now()}`;
      const payload: Work = {
        id: newId,
        ...workForm
      };

      const syncRes = await saveWork(payload);
      await onRefreshData();
      
      // Clear Form
      setEditingWorkId(null);
      setWorkForm({
        titleEn: "",
        titleFr: "",
        year: String(new Date().getFullYear()),
        mediumEn: "",
        mediumFr: "",
        dimensions: "",
        descriptionEn: "",
        descriptionFr: "",
        imageUrl: "",
        detailImages: [],
        descriptionFontSize: "text-xs md:text-sm",
        order: works.reduce((max, w) => Math.max(max, w.order || 0), 0) + 1,
        imageWidthPercent: "100%"
      });

      reportSyncOutcome(
        syncRes,
        language === "en"
          ? "Artwork saved & synced to server!"
          : "Œuvre enregistrée et synchronisée !"
      );
    } catch (err) {
      triggerFeedback("error", "Failed to save work.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleEditWorkTrigger = (work: Work) => {
    setEditingWorkId(work.id);
    setWorkForm({
      titleEn: work.titleEn,
      titleFr: work.titleFr,
      year: work.year,
      mediumEn: work.mediumEn,
      mediumFr: work.mediumFr,
      dimensions: work.dimensions,
      descriptionEn: work.descriptionEn,
      descriptionFr: work.descriptionFr,
      imageUrl: work.imageUrl,
      detailImages: work.detailImages || [],
      descriptionFontSize: work.descriptionFontSize || "text-xs md:text-sm",
      order: work.order,
      imageWidthPercent: work.imageWidthPercent || "100%"
    });
    // Scroll to form
    document.getElementById("work-form-anchor")?.scrollIntoView({ behavior: "smooth" });
  };

  const handleDeleteWorkTrigger = async (id: string) => {
    if (!confirm(language === "en" ? "Are you sure you want to delete this artwork?" : "Voulez-vous vraiment supprimer cette œuvre?")) return;
    try {
      const syncRes = await deleteWork(id);
      await onRefreshData();
      reportSyncOutcome(syncRes, language === "en" ? "Artwork deleted." : "Œuvre supprimée.");
    } catch (err) {
      triggerFeedback("error", "Delete failed.");
    }
  };

  const moveWork = async (fromIdx: number, toIdx: number) => {
    if (
      fromIdx < 0 ||
      fromIdx >= localWorks.length ||
      toIdx < 0 ||
      toIdx >= localWorks.length ||
      fromIdx === toIdx
    ) {
      return;
    }

    const reordered = [...localWorks];
    const [moved] = reordered.splice(fromIdx, 1);
    reordered.splice(toIdx, 0, moved);
    const normalized = reordered.map((w, idx) => ({ ...w, order: idx + 1 }));

    // Update UI immediately
    setLocalWorks(normalized);

    try {
      const syncRes = await saveWorksOrder(normalized);
      await onRefreshData();
      reportSyncOutcome(syncRes, language === "en" ? "Display order updated." : "Ordre d'affichage mis à jour.");
    } catch (err) {
      setLocalWorks(works);
      triggerFeedback("error", "Reordering failed.");
    }
  };

  // ----------------------------------------------------
  // NEWS OPERATIONS (CRUD)
  // ----------------------------------------------------
  const handleSaveNewsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsForm.imageUrl) {
      triggerFeedback("error", language === "en" ? "Please upload or select an exhibition poster image" : "Veuillez télécharger ou sélectionner une image d'affiche");
      return;
    }
    setIsSaving(true);
    try {
      const newId = editingNewsId || `news-${Date.now()}`;
      const payload: NewsItem = {
        id: newId,
        ...newsForm
      };

      const syncRes = await saveNewsItem(payload);
      await onRefreshData();
      
      // Clear Form
      setEditingNewsId(null);
      setNewsForm({
        titleEn: "",
        titleFr: "",
        dateTextEn: "",
        dateTextFr: "",
        imageUrl: "",
        isUpcoming: false,
        order: newsItems.length + 1,
        descriptionEn: "",
        descriptionFr: ""
      });

      reportSyncOutcome(
        syncRes,
        language === "en"
          ? "Exhibition poster saved & synced!"
          : "Affiche d'exposition enregistrée !"
      );
    } catch (err) {
      triggerFeedback("error", "Failed to save exhibition poster.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleEditNewsTrigger = (item: NewsItem) => {
    setEditingNewsId(item.id);
    setNewsForm({
      titleEn: item.titleEn,
      titleFr: item.titleFr,
      dateTextEn: item.dateTextEn,
      dateTextFr: item.dateTextFr,
      imageUrl: item.imageUrl,
      isUpcoming: item.isUpcoming,
      order: item.order,
      descriptionEn: item.descriptionEn || "",
      descriptionFr: item.descriptionFr || ""
    });
    // Scroll to form
    document.getElementById("news-form-anchor")?.scrollIntoView({ behavior: "smooth" });
  };

  const handleDeleteNewsTrigger = async (id: string) => {
    if (!confirm(language === "en" ? "Are you sure you want to delete this exhibition poster?" : "Voulez-vous vraiment supprimer cette affiche d'exposition?")) return;
    try {
      const syncRes = await deleteNewsItem(id);
      await onRefreshData();
      reportSyncOutcome(syncRes, language === "en" ? "Exhibition poster deleted." : "Affiche d'exposition supprimée.");
    } catch (err) {
      triggerFeedback("error", "Delete failed.");
    }
  };

  const handleReorderNews = async (index: number, direction: "up" | "down") => {
    if (direction === "up" && index === 0) return;
    if (direction === "down" && index === newsItems.length - 1) return;

    const targetIdx = direction === "up" ? index - 1 : index + 1;
    const currentItem = { ...newsItems[index] };
    const swapItem = { ...newsItems[targetIdx] };

    // Swap orders
    const tempOrder = currentItem.order;
    currentItem.order = swapItem.order;
    swapItem.order = tempOrder;

    try {
      const res1 = await saveNewsItem(currentItem);
      const res2 = await saveNewsItem(swapItem);
      await onRefreshData();
      reportSyncOutcome(res1.synced ? res2 : res1, language === "en" ? "Display order updated." : "Ordre d'affichage mis à jour.");
    } catch (err) {
      triggerFeedback("error", "Reordering failed.");
    }
  };

  // ----------------------------------------------------
  // ABOUT & CV OPERATIONS
  // ----------------------------------------------------
  const handleSaveAboutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const syncRes = await saveAboutData(aboutForm);
      await onRefreshData();
      reportSyncOutcome(syncRes, language === "en" ? "About details updated & synced!" : "À Propos mis à jour !");
    } catch (err) {
      triggerFeedback("error", "Failed to update About data.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveCvSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const syncRes = await saveAboutData(aboutForm);
      await onRefreshData();
      reportSyncOutcome(syncRes, language === "en" ? "CV details updated & synced!" : "Curriculum Vitae mis à jour !");
    } catch (err) {
      triggerFeedback("error", "Failed to save CV sections.");
    } finally {
      setIsSaving(false);
    }
  };

  // ----------------------------------------------------
  // CONTACT OPERATIONS
  // ----------------------------------------------------
  const handleSaveContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const syncRes = await saveContactData(contactForm);
      await onRefreshData();
      reportSyncOutcome(syncRes, language === "en" ? "Contact coordinates updated & synced!" : "Coordonnées de contact mises à jour !");
    } catch (err) {
      triggerFeedback("error", "Failed to save Contact coordinates.");
    } finally {
      setIsSaving(false);
    }
  };

  // ----------------------------------------------------
  // SETTINGS (Passcode) OPERATIONS
  // ----------------------------------------------------
  const handlePasscodeChangeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPasscode) {
      triggerFeedback("error", language === "en" ? "Passcode cannot be empty" : "Le code d'accès ne peut pas être vide");
      return;
    }
    if (newPasscode !== confirmPasscode) {
      triggerFeedback("error", language === "en" ? "Passcodes do not match" : "Les codes d'accès ne correspondent pas");
      return;
    }

    setIsSaving(true);
    try {
      await updateAdminPasscode(newPasscode);
      setNewPasscode("");
      setConfirmPasscode("");
      triggerFeedback("success", language === "en" ? "Passcode changed successfully!" : "Code d'accès modifié avec succès!");
    } catch (err) {
      triggerFeedback("error", "Passcode change failed.");
    } finally {
      setIsSaving(false);
    }
  };

  // ----------------------------------------------------
  // RENDER LOGIN SCREEN (Locked)
  // ----------------------------------------------------
  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto py-12 md:py-24 select-none">
        <div className="border border-neutral-100 bg-white p-8 space-y-6">
          <div className="text-center space-y-2">
            <h2 className="font-display text-base tracking-[0.2em] text-neutral-800 uppercase font-light">
              {language === "en" ? "Administration Login" : "Connexion Administration"}
            </h2>
            <p className="font-mono text-[9px] text-neutral-400 tracking-widest uppercase">
              {language === "en" ? "Restricted access to portfolio management" : "Accès restreint à la gestion du portfolio"}
            </p>
          </div>

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div className="space-y-2 relative">
              <label className="block font-mono text-[9px] uppercase tracking-wider text-neutral-400">
                {language === "en" ? "Security Passcode" : "Code de Sécurité"}
              </label>
              <div className="relative">
                <input
                  type={showPasscode ? "text" : "password"}
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  className="w-full p-2.5 font-mono text-xs border border-neutral-100 bg-neutral-50/50 text-neutral-800 focus:outline-none focus:border-neutral-900 duration-300"
                  placeholder="••••••••"
                  id="admin-passcode-input"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPasscode(!showPasscode)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 cursor-pointer focus:outline-none"
                >
                  {showPasscode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {loginError && (
              <p className="font-mono text-[9px] text-red-500 uppercase tracking-wide leading-relaxed">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={isLoggingIn}
              id="admin-login-submit-btn"
              className="w-full py-2.5 bg-neutral-900 hover:bg-neutral-800 text-white font-mono text-[10px] uppercase tracking-widest transition-colors focus:outline-none cursor-pointer disabled:bg-neutral-300"
            >
              {isLoggingIn 
                ? (language === "en" ? "Verifying..." : "Vérification...") 
                : (language === "en" ? "Enter Dashboard" : "Accéder")}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // RENDER ADMIN DESK (Unlocked)
  // ----------------------------------------------------
  return (
    <div className="max-w-5xl mx-auto pb-24 space-y-8 select-none">
      
      {/* Floating Success Notification Bar */}
      {saveStatus && (
        <div className={`fixed top-4 right-4 z-50 p-4 border flex items-center gap-3 shadow-lg bg-white ${
          saveStatus.type === "success" ? "border-emerald-100 text-emerald-800" : "border-red-100 text-red-800"
        }`} id="admin-toast">
          {saveStatus.type === "success" ? <CheckCircle className="w-4 h-4 text-emerald-500" /> : <Trash2 className="w-4 h-4 text-red-500" />}
          <span className="font-mono text-[11px] tracking-wide uppercase">{saveStatus.message}</span>
        </div>
      )}

      {/* Admin Title Block */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-6 border-b border-neutral-100">
        <div>
          <h2 className="font-display text-base tracking-[0.2em] text-neutral-800 uppercase font-light">
            {language === "en" ? "Portfolio Dashboard" : "Tableau de Bord du Portfolio"}
          </h2>
          <p className="font-mono text-[9px] text-neutral-400 tracking-widest uppercase mt-1">
            {language === "en" ? "Authorized Management Console" : "Console d'administration autorisée"}
          </p>
        </div>
        
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSyncAllToCloud}
            disabled={isSyncingAll}
            id="admin-sync-cloud-btn"
            className="font-mono text-[9px] tracking-widest uppercase py-2 px-4 bg-neutral-900 text-white hover:bg-neutral-800 transition-colors flex items-center gap-1.5 cursor-pointer focus:outline-none disabled:bg-neutral-400"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncingAll ? "animate-spin" : ""}`} />
            {isSyncingAll
              ? (language === "en" ? "Syncing..." : "Synchro...")
              : (language === "en" ? "Sync All to Cloud (Mobile)" : "Synchroniser (Mobile)")}
          </button>

          <button
            onClick={onLogout}
            id="admin-logout-btn"
            className="font-mono text-[9px] tracking-widest uppercase py-2 px-4 border border-red-100 text-red-500 hover:bg-red-50 transition-colors flex items-center gap-1.5 cursor-pointer focus:outline-none"
          >
            <LogOut className="w-3.5 h-3.5" />
            {language === "en" ? "Logout Session" : "Déconnexion"}
          </button>
        </div>
      </div>

      {/* Admin Nav Toggles */}
      <div className="flex flex-wrap gap-2 border-b border-neutral-100 pb-4">
        {([
          { key: "works", labelEn: "Works", labelFr: "Œuvres" },
          { key: "news", labelEn: "Exhibitions & News", labelFr: "Expositions & Actualités" },
          { key: "about", labelEn: "About (Bio / Démarche)", labelFr: "À Propos (Bio / Démarche)" },
          { key: "cv", labelEn: "CV (Download File)", labelFr: "CV (Téléchargement)" },
          { key: "contact", labelEn: "Contact info", labelFr: "Coordonnées" },
          { key: "settings", labelEn: "Access Settings", labelFr: "Réglages d'Accès" }
        ] as const).map((subTab) => (
          <button
            key={subTab.key}
            onClick={() => setAdminTab(subTab.key)}
            id={`admin-subtab-${subTab.key}`}
            className={`font-mono text-[10px] tracking-widest uppercase px-4 py-2 border transition-all cursor-pointer focus:outline-none ${
              adminTab === subTab.key
                ? "bg-neutral-900 border-neutral-900 text-white"
                : "bg-white border-neutral-100 text-neutral-400 hover:text-neutral-900 hover:border-neutral-300"
            }`}
          >
            {language === "en" ? subTab.labelEn : subTab.labelFr}
          </button>
        ))}
      </div>

      {/* ----------------------------------------------------
          TAB 1: WORKS MANAGER
          ---------------------------------------------------- */}
      {adminTab === "works" && (
        <div className="space-y-12">
          {/* Work Add/Edit Form */}
          <div id="work-form-anchor" className="border border-neutral-100 bg-white p-6 md:p-8 space-y-6">
            <div className="flex justify-between items-center pb-4 border-b border-neutral-100">
              <h3 className="font-mono text-xs uppercase tracking-widest text-neutral-700 font-medium">
                {editingWorkId 
                  ? (language === "en" ? `Edit Artwork Ref: ${editingWorkId}` : `Modifier l'œuvre: ${editingWorkId}`) 
                  : (language === "en" ? "Register New Sculpture/Installation" : "Enregistrer une Nouvelle Œuvre")}
              </h3>
              {editingWorkId && (
                <button
                  onClick={() => {
                    setEditingWorkId(null);
                    setWorkForm({
                      titleEn: "",
                      titleFr: "",
                      year: String(new Date().getFullYear()),
                      mediumEn: "",
                      mediumFr: "",
                      dimensions: "",
                      descriptionEn: "",
                      descriptionFr: "",
                      imageUrl: "",
                      order: works.length + 1
                    });
                  }}
                  className="font-mono text-[9px] text-neutral-400 hover:text-neutral-900 uppercase tracking-widest focus:outline-none cursor-pointer"
                >
                  {language === "en" ? "Cancel Edit" : "Annuler la modification"}
                </button>
              )}
            </div>

            <form onSubmit={handleSaveWorkSubmit} className="space-y-6">
              {/* Dual-Column Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* English Title */}
                <div className="space-y-1">
                  <label className="block font-mono text-[9px] uppercase tracking-wider text-neutral-400">
                    Title (English) *
                  </label>
                  <input
                    type="text"
                    value={workForm.titleEn}
                    onChange={(e) => setWorkForm(prev => ({ ...prev, titleEn: e.target.value }))}
                    className="w-full p-2 border border-neutral-100 text-xs font-sans text-neutral-800 bg-neutral-50/50 focus:outline-none focus:border-neutral-900"
                    placeholder="e.g. Silent Threshold"
                    required
                  />
                </div>

                {/* French Title */}
                <div className="space-y-1">
                  <label className="block font-mono text-[9px] uppercase tracking-wider text-neutral-400">
                    Titre (French) *
                  </label>
                  <input
                    type="text"
                    value={workForm.titleFr}
                    onChange={(e) => setWorkForm(prev => ({ ...prev, titleFr: e.target.value }))}
                    className="w-full p-2 border border-neutral-100 text-xs font-sans text-neutral-800 bg-neutral-50/50 focus:outline-none focus:border-neutral-900"
                    placeholder="e.g. Seuil Silencieux"
                    required
                  />
                </div>

                {/* Production Year */}
                <div className="space-y-1">
                  <label className="block font-mono text-[9px] uppercase tracking-wider text-neutral-400">
                    Production Year *
                  </label>
                  <input
                    type="text"
                    value={workForm.year}
                    onChange={(e) => setWorkForm(prev => ({ ...prev, year: e.target.value }))}
                    className="w-full p-2 border border-neutral-100 text-xs font-mono text-neutral-800 bg-neutral-50/50 focus:outline-none focus:border-neutral-900"
                    placeholder="e.g. 2026"
                    required
                  />
                </div>

                {/* Physical Dimensions */}
                <div className="space-y-1">
                  <label className="block font-mono text-[9px] uppercase tracking-wider text-neutral-400">
                    Physical Dimensions *
                  </label>
                  <input
                    type="text"
                    value={workForm.dimensions}
                    onChange={(e) => setWorkForm(prev => ({ ...prev, dimensions: e.target.value }))}
                    className="w-full p-2 border border-neutral-100 text-xs font-sans text-neutral-800 bg-neutral-50/50 focus:outline-none focus:border-neutral-900"
                    placeholder="e.g. 180 x 120 x 85 cm"
                    required
                  />
                </div>

                {/* Medium (EN) */}
                <div className="space-y-1">
                  <label className="block font-mono text-[9px] uppercase tracking-wider text-neutral-400">
                    Medium / Materials (English) *
                  </label>
                  <input
                    type="text"
                    value={workForm.mediumEn}
                    onChange={(e) => setWorkForm(prev => ({ ...prev, mediumEn: e.target.value }))}
                    className="w-full p-2 border border-neutral-100 text-xs font-sans text-neutral-800 bg-neutral-50/50 focus:outline-none focus:border-neutral-900"
                    placeholder="e.g. Raw basalt stone, polished mirror stainless steel"
                    required
                  />
                </div>

                {/* Medium (FR) */}
                <div className="space-y-1">
                  <label className="block font-mono text-[9px] uppercase tracking-wider text-neutral-400">
                    Matériaux (French) *
                  </label>
                  <input
                    type="text"
                    value={workForm.mediumFr}
                    onChange={(e) => setWorkForm(prev => ({ ...prev, mediumFr: e.target.value }))}
                    className="w-full p-2 border border-neutral-100 text-xs font-sans text-neutral-800 bg-neutral-50/50 focus:outline-none focus:border-neutral-900"
                    placeholder="e.g. Pierre de basalte brut, acier inoxydable poli miroir"
                    required
                  />
                </div>
              </div>

              {/* Artwork Description Statements */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1">
                  <label className="block font-mono text-[9px] uppercase tracking-wider text-neutral-400">
                    Description / Concept (English)
                  </label>
                  <textarea
                    rows={4}
                    value={workForm.descriptionEn}
                    onChange={(e) => setWorkForm(prev => ({ ...prev, descriptionEn: e.target.value }))}
                    className="w-full p-2 border border-neutral-100 text-xs font-sans text-neutral-800 bg-neutral-50/50 focus:outline-none focus:border-neutral-900 leading-relaxed font-light"
                    placeholder="An inquiry into the weight of time and reflection..."
                  />
                </div>

                <div className="space-y-1">
                  <label className="block font-mono text-[9px] uppercase tracking-wider text-neutral-400">
                    Description / Concept (French)
                  </label>
                  <textarea
                    rows={4}
                    value={workForm.descriptionFr}
                    onChange={(e) => setWorkForm(prev => ({ ...prev, descriptionFr: e.target.value }))}
                    className="w-full p-2 border border-neutral-100 text-xs font-sans text-neutral-800 bg-neutral-50/50 focus:outline-none focus:border-neutral-900 leading-relaxed font-light"
                    placeholder="Une exploration du poids du temps et de la réflexion..."
                  />
                </div>
              </div>

              {/* Description Font Size Selector */}
              <div className="space-y-2 border-t border-b border-neutral-50 py-4">
                <label className="block font-mono text-[9px] uppercase tracking-wider text-neutral-400">
                  {language === "en" ? "Description Font Size" : "Taille de police de la description"}
                </label>
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: language === "en" ? "XS (12px)" : "XS (12px)", value: "text-xs" },
                    { label: language === "en" ? "SM (14px - Default)" : "SM (14px - Par défaut)", value: "text-xs md:text-sm" },
                    { label: language === "en" ? "MD (16px)" : "MD (16px)", value: "text-sm md:text-base" },
                    { label: language === "en" ? "LG (18px)" : "LG (18px)", value: "text-base md:text-lg" },
                    { label: language === "en" ? "XL (20px)" : "XL (20px)", value: "text-lg md:text-xl" }
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setWorkForm(prev => ({ ...prev, descriptionFontSize: opt.value }))}
                      className={`px-3 py-1.5 border font-mono text-[10px] tracking-wider transition-all duration-200 cursor-pointer ${
                        (workForm.descriptionFontSize || "text-xs md:text-sm") === opt.value
                          ? "bg-neutral-900 border-neutral-900 text-white"
                          : "bg-white border-neutral-100 text-neutral-500 hover:text-neutral-950 hover:border-neutral-300"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Image Display Size / Width Selector */}
              <div className="space-y-2 border-b border-neutral-50 pb-4">
                <label className="block font-mono text-[9px] uppercase tracking-wider text-neutral-400">
                  {language === "en" ? "Image Display Width in Gallery" : "Largeur d'affichage de l'image dans la galerie"}
                </label>
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: language === "en" ? "100% (Full - Default)" : "100% (Plein - Par défaut)", value: "100%" },
                    { label: language === "en" ? "80% (Large)" : "80% (Grand)", value: "80%" },
                    { label: language === "en" ? "65% (Medium)" : "65% (Moyen)", value: "65%" },
                    { label: language === "en" ? "50% (Small / Half)" : "50% (Petit / Demi)", value: "50%" }
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setWorkForm(prev => ({ ...prev, imageWidthPercent: opt.value }))}
                      className={`px-3 py-1.5 border font-mono text-[10px] tracking-wider transition-all duration-200 cursor-pointer ${
                        (workForm.imageWidthPercent || "100%") === opt.value
                          ? "bg-neutral-900 border-neutral-900 text-white"
                          : "bg-white border-neutral-100 text-neutral-500 hover:text-neutral-950 hover:border-neutral-300"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Image Upload Quality & Size Presets Controls */}
              <div className="bg-neutral-50/50 border border-neutral-100 p-4 space-y-4 rounded-sm">
                <div className="flex items-center justify-between border-b border-neutral-100 pb-2">
                  <h4 className="font-mono text-[9px] uppercase tracking-widest text-neutral-800 font-bold">
                    {language === "en" ? "File Compression & Quality Settings (For upload)" : "Paramètres de Redimensionnement et Compression (Pour l'upload)"}
                  </h4>
                  <span className="text-[9px] font-mono text-neutral-400">
                    {language === "en" ? "Adjust before uploading photos" : "Ajuster avant de charger des photos"}
                  </span>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Maximum Dimension Selection */}
                  <div className="space-y-1.5">
                    <span className="block font-mono text-[9px] uppercase tracking-wider text-neutral-500">
                      {language === "en" ? "Max Photo Resolution (Pixels)" : "Résolution Maximale de l'Image (Pixels)"}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { label: "800px", value: 800 },
                        { label: "1200px", value: 1200 },
                        { label: "1600px", value: 1600 },
                        { label: "2000px", value: 2000 },
                        { label: "Original", value: 9999 }
                      ].map((dim) => (
                        <button
                          key={dim.value}
                          type="button"
                          onClick={() => setUploadMaxDim(dim.value)}
                          className={`px-2.5 py-1 border font-mono text-[9px] tracking-wider transition-all duration-200 cursor-pointer ${
                            uploadMaxDim === dim.value
                              ? "bg-neutral-900 border-neutral-900 text-white"
                              : "bg-white border-neutral-100 text-neutral-500 hover:text-neutral-950 hover:border-neutral-300"
                          }`}
                        >
                          {dim.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* JPEG Compression Quality Selection */}
                  <div className="space-y-1.5">
                    <span className="block font-mono text-[9px] uppercase tracking-wider text-neutral-500">
                      {language === "en" ? "Photo Compression Quality" : "Qualité de Compression de l'Image"}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { label: "Standard (60%)", value: 0.60 },
                        { label: "Balanced (75%)", value: 0.75 },
                        { label: "High (85%)", value: 0.85 },
                        { label: "Crisp (95%)", value: 0.95 }
                      ].map((qual) => (
                        <button
                          key={qual.value}
                          type="button"
                          onClick={() => setUploadQuality(qual.value)}
                          className={`px-2.5 py-1 border font-mono text-[9px] tracking-wider transition-all duration-200 cursor-pointer ${
                            uploadQuality === qual.value
                              ? "bg-neutral-900 border-neutral-900 text-white"
                              : "bg-white border-neutral-100 text-neutral-500 hover:text-neutral-950 hover:border-neutral-300"
                          }`}
                        >
                          {qual.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Artwork Image Integration */}
              <div className="space-y-3">
                <label className="block font-mono text-[9px] uppercase tracking-wider text-neutral-400">
                  Artwork Image Source *
                </label>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Left option: Drag / Drop Local File Upload */}
                  <div className="md:col-span-2">
                    <div
                      onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={handleFileDrop}
                      onClick={() => fileInputRef.current?.click()}
                      className={`h-40 border border-dashed rounded flex flex-col items-center justify-center cursor-pointer transition-colors p-4 text-center ${
                        isDragging ? "border-neutral-900 bg-neutral-50" : "border-neutral-200 bg-neutral-50/20 hover:bg-neutral-50/50"
                      }`}
                    >
                      <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileSelect}
                        className="hidden"
                        accept="image/*"
                      />
                      <Upload className="w-6 h-6 text-neutral-400 mb-2" />
                      <p className="font-mono text-[10px] uppercase text-neutral-600 tracking-wider">
                        {language === "en" ? "Drag & Drop Image or Click to Select" : "Glissez-Déposez une Image ou Cliquez"}
                      </p>
                      <p className="font-mono text-[8px] text-neutral-400 uppercase tracking-widest mt-1">
                        JPEG/PNG (Will resize & compress to save DB space)
                      </p>
                    </div>
                  </div>

                  {/* Right option: Preset selection & Custom URL */}
                  <div className="space-y-3 md:col-span-1">
                    {/* Preset Gallery */}
                    <div className="space-y-1">
                      <span className="block font-mono text-[8px] uppercase tracking-widest text-neutral-400">
                        Select from Presets
                      </span>
                      <div className="flex gap-2 flex-wrap">
                        {presetImages.map((pImg, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setWorkForm(prev => ({ ...prev, imageUrl: pImg }))}
                            className={`w-12 h-12 border overflow-hidden transition-all ${
                              workForm.imageUrl === pImg ? "border-neutral-900 ring-1 ring-neutral-900 scale-105" : "border-neutral-200"
                            }`}
                          >
                            <img src={pImg} alt="Preset" className="w-full h-full object-cover" />
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Custom Image URL text box */}
                    <div className="space-y-1">
                      <span className="block font-mono text-[8px] uppercase tracking-widest text-neutral-400">
                        Or enter direct Image URL
                      </span>
                      <input
                        type="text"
                        value={workForm.imageUrl.startsWith("data:") ? "" : workForm.imageUrl}
                        onChange={(e) => setWorkForm(prev => ({ ...prev, imageUrl: e.target.value }))}
                        placeholder="https://example.com/art.jpg"
                        className="w-full p-2 border border-neutral-100 text-[10px] font-mono text-neutral-800 bg-neutral-50/50 focus:outline-none focus:border-neutral-900"
                      />
                    </div>
                  </div>
                </div>

                {/* Selected Image Preview */}
                {workForm.imageUrl && (
                  <div className="flex items-center gap-4 p-3 bg-neutral-50 border border-neutral-100/70">
                    <div className="w-16 h-16 bg-white border border-neutral-200 overflow-hidden flex items-center justify-center">
                      <img src={workForm.imageUrl} alt="Selected" className="w-full h-full object-contain" />
                    </div>
                    <div>
                      <span className="font-mono text-[9px] uppercase tracking-widest text-neutral-400 flex items-center gap-1">
                        <ImageIcon className="w-3 h-3 text-neutral-400" />
                        Selected Image Source Loaded
                      </span>
                      <p className="font-mono text-[8px] text-neutral-500 truncate max-w-lg mt-1">
                        {workForm.imageUrl.substring(0, 80)}...
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Detail Images Integration */}
              <div className="space-y-3 pt-4 border-t border-neutral-100">
                <label className="block font-mono text-[9px] uppercase tracking-wider text-neutral-400">
                  {language === "en" ? "Detail / Additional Photos (Optional)" : "Photos de détail / Additionnelles (Optionnel)"}
                </label>
                
                <div
                  onDragOver={(e) => { e.preventDefault(); setIsDetailDragging(true); }}
                  onDragLeave={() => setIsDetailDragging(false)}
                  onDrop={handleDetailFileDrop}
                  onClick={() => detailFileInputRef.current?.click()}
                  className={`h-28 border border-dashed rounded flex flex-col items-center justify-center cursor-pointer transition-colors p-4 text-center ${
                    isDetailDragging ? "border-neutral-900 bg-neutral-50" : "border-neutral-200 bg-neutral-50/20 hover:bg-neutral-50/50"
                  }`}
                >
                  <input
                    type="file"
                    ref={detailFileInputRef}
                    onChange={handleDetailFileSelect}
                    className="hidden"
                    accept="image/*"
                    multiple
                  />
                  <Upload className="w-5 h-5 text-neutral-400 mb-1" />
                  <p className="font-mono text-[9px] uppercase text-neutral-600 tracking-wider">
                    {language === "en" ? "Drag & Drop Detail Images or Click (Select Multiple)" : "Glissez-Déposez des photos de détail ou Cliquez"}
                  </p>
                  <p className="font-mono text-[8px] text-neutral-400 uppercase tracking-widest mt-0.5">
                    JPEG/PNG (Will be compressed & saved with the artwork)
                  </p>
                </div>

                {/* Detail Images Preview & Reorder Grid */}
                {workForm.detailImages && workForm.detailImages.length > 0 && (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="block font-mono text-[8px] uppercase tracking-widest text-neutral-400">
                        {language === "en"
                          ? `Loaded Detail Images (${workForm.detailImages.length}) — Drag or use arrows to reorder`
                          : `Photos de détail (${workForm.detailImages.length}) — Glissez ou utilisez les flèches`}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
                      {workForm.detailImages.map((dImg, idx) => {
                        const total = workForm.detailImages?.length || 0;
                        const isBeingDragged = draggedDetailIdx === idx;
                        const isDropTarget = dragOverDetailIdx === idx && draggedDetailIdx !== idx;

                        return (
                          <div
                            key={`${idx}-${dImg.slice(0, 24)}`}
                            draggable
                            onDragStart={(e) => {
                              setDraggedDetailIdx(idx);
                              e.dataTransfer.effectAllowed = "move";
                            }}
                            onDragOver={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              if (draggedDetailIdx !== null && dragOverDetailIdx !== idx) {
                                setDragOverDetailIdx(idx);
                              }
                            }}
                            onDragLeave={() => {
                              if (dragOverDetailIdx === idx) {
                                setDragOverDetailIdx(null);
                              }
                            }}
                            onDrop={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              if (draggedDetailIdx !== null && draggedDetailIdx !== idx) {
                                moveDetailImage(draggedDetailIdx, idx);
                              }
                              setDraggedDetailIdx(null);
                              setDragOverDetailIdx(null);
                            }}
                            onDragEnd={() => {
                              setDraggedDetailIdx(null);
                              setDragOverDetailIdx(null);
                            }}
                            className={`relative group border bg-white p-1.5 transition-all cursor-grab active:cursor-grabbing ${
                              isDropTarget
                                ? "border-neutral-900 ring-1 ring-neutral-900 bg-neutral-50"
                                : "border-neutral-200/80 hover:border-neutral-400"
                            } ${isBeingDragged ? "opacity-40 scale-95" : ""}`}
                          >
                            {/* Order Index & Delete */}
                            <div className="flex items-center justify-between mb-1 px-0.5">
                              <span className="font-mono text-[9px] text-neutral-400 flex items-center gap-0.5">
                                <GripVertical className="w-2.5 h-2.5 text-neutral-300" />
                                {String(idx + 1).padStart(2, "0")}
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setWorkForm(prev => ({
                                    ...prev,
                                    detailImages: (prev.detailImages || []).filter((_, i) => i !== idx)
                                  }));
                                }}
                                title={language === "en" ? "Remove photo" : "Supprimer"}
                                className="text-neutral-400 hover:text-red-500 p-0.5 transition-colors focus:outline-none cursor-pointer"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>

                            {/* Thumbnail */}
                            <div className="aspect-square bg-neutral-50 overflow-hidden">
                              <img
                                src={dImg}
                                alt={`Detail ${idx + 1}`}
                                draggable={false}
                                className="w-full h-full object-cover pointer-events-none"
                              />
                            </div>

                            {/* Quick Left/Right Reorder Buttons */}
                            <div className="flex items-center justify-between mt-1.5 pt-1 border-t border-neutral-100">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  moveDetailImage(idx, idx - 1);
                                }}
                                title={language === "en" ? "Move earlier" : "Déplacer avant"}
                                className="flex-1 flex items-center justify-center py-0.5 text-neutral-500 hover:text-neutral-900 hover:bg-neutral-50 disabled:opacity-25 disabled:pointer-events-none cursor-pointer focus:outline-none"
                              >
                                <ChevronLeft className="w-3.5 h-3.5" />
                              </button>
                              <span className="w-[1px] h-3 bg-neutral-100" />
                              <button
                                type="button"
                                disabled={idx === total - 1}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  moveDetailImage(idx, idx + 1);
                                }}
                                title={language === "en" ? "Move later" : "Déplacer après"}
                                className="flex-1 flex items-center justify-center py-0.5 text-neutral-500 hover:text-neutral-900 hover:bg-neutral-50 disabled:opacity-25 disabled:pointer-events-none cursor-pointer focus:outline-none"
                              >
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Submit triggers */}
              <button
                type="submit"
                disabled={isSaving}
                className="py-2.5 px-6 bg-neutral-900 hover:bg-neutral-800 text-white font-mono text-[10px] uppercase tracking-widest transition-colors flex items-center gap-2 focus:outline-none cursor-pointer disabled:bg-neutral-300"
              >
                <Save className="w-3.5 h-3.5" />
                {isSaving 
                  ? (language === "en" ? "Saving..." : "Enregistrement...") 
                  : (language === "en" ? "Compile & Save Artwork" : "Enregistrer l'œuvre")}
              </button>
            </form>
          </div>

          {/* Global Works Caption Font Size Settings */}
          <div className="border border-neutral-100 bg-white p-6 md:p-8 space-y-4">
            <h3 className="font-mono text-xs uppercase tracking-widest text-neutral-700 font-medium pb-2 border-b border-neutral-100">
              {language === "en" ? "Global Works Font Size Settings" : "Réglages de la Taille de Police des Œuvres"}
            </h3>
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="block font-mono text-[9px] uppercase tracking-wider text-neutral-400">
                  {language === "en" ? "Works Caption Font Size" : "Taille de Police des Légendes d'Œuvres"}
                </label>
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: language === "en" ? "XS (11px)" : "XS (11px)", value: "text-[11px]" },
                    { label: language === "en" ? "SM (12px)" : "SM (12px)", value: "text-[12px]" },
                    { label: language === "en" ? "MD (13px - Default)" : "MD (13px - Par défaut)", value: "text-[13px]" },
                    { label: language === "en" ? "LG (14px)" : "LG (14px)", value: "text-sm" },
                    { label: language === "en" ? "XL (16px)" : "XL (16px)", value: "text-base" }
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setAboutForm(prev => ({ ...prev, worksFontSize: opt.value }))}
                      className={`px-3 py-1.5 border font-mono text-[10px] tracking-wider transition-all duration-200 cursor-pointer ${
                        (aboutForm.worksFontSize || "text-[13px]") === opt.value
                          ? "bg-neutral-900 border-neutral-900 text-white"
                          : "bg-white border-neutral-100 text-neutral-500 hover:text-neutral-950 hover:border-neutral-300"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  setIsSaving(true);
                  try {
                    await saveAboutData(aboutForm);
                    await onRefreshData();
                    triggerFeedback("success", language === "en" ? "Works Font Size saved successfully." : "Taille de police des œuvres enregistrée.");
                  } catch (e) {
                    triggerFeedback("error", language === "en" ? "Failed to save settings." : "Échec de l'enregistrement.");
                  } finally {
                    setIsSaving(false);
                  }
                }}
                disabled={isSaving}
                className="py-1.5 px-4 bg-neutral-900 hover:bg-neutral-800 text-white font-mono text-[9px] uppercase tracking-widest transition-colors flex items-center gap-2 focus:outline-none cursor-pointer disabled:bg-neutral-300"
              >
                <Save className="w-3 h-3" />
                {language === "en" ? "Save Font Size Setting" : "Enregistrer le réglage de police"}
              </button>
            </div>
          </div>

          {/* Current Works Inventory */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-neutral-100">
              <h3 className="font-mono text-xs uppercase tracking-widest text-neutral-700 font-medium">
                {language === "en" ? "Catalogued Sculptures & Installations" : "Inventaire des Sculptures & Installations"}
              </h3>
              <span className="font-mono text-[9px] uppercase tracking-widest text-neutral-400">
                {language === "en"
                  ? "Drag rows, pick order #, or use arrows"
                  : "Glissez, choisissez le N° ou utilisez les flèches"}
              </span>
            </div>

            <div className="space-y-2">
              {localWorks.map((work, idx) => {
                const isBeingDragged = draggedWorkIdx === idx;
                const isDropTarget = dragOverWorkIdx === idx && draggedWorkIdx !== idx;

                return (
                  <div
                    key={work.id}
                    draggable
                    onDragStart={(e) => {
                      setDraggedWorkIdx(idx);
                      e.dataTransfer.effectAllowed = "move";
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (draggedWorkIdx !== null && dragOverWorkIdx !== idx) {
                        setDragOverWorkIdx(idx);
                      }
                    }}
                    onDragLeave={() => {
                      if (dragOverWorkIdx === idx) {
                        setDragOverWorkIdx(null);
                      }
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (draggedWorkIdx !== null && draggedWorkIdx !== idx) {
                        moveWork(draggedWorkIdx, idx);
                      }
                      setDraggedWorkIdx(null);
                      setDragOverWorkIdx(null);
                    }}
                    onDragEnd={() => {
                      setDraggedWorkIdx(null);
                      setDragOverWorkIdx(null);
                    }}
                    className={`flex items-center justify-between p-3 border bg-white transition-all gap-4 cursor-grab active:cursor-grabbing ${
                      isDropTarget
                        ? "border-neutral-900 ring-1 ring-neutral-900 bg-neutral-50"
                        : "border-neutral-100 hover:border-neutral-300"
                    } ${isBeingDragged ? "opacity-40" : ""}`}
                  >
                    <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                      {/* Drag Handle & Direct Position Selector */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        <GripVertical className="w-3.5 h-3.5 text-neutral-300" />
                        <select
                          aria-label={language === "en" ? `Position for ${work.titleEn}` : `Position pour ${work.titleFr}`}
                          value={idx}
                          onChange={(e) => moveWork(idx, Number(e.target.value))}
                          onClick={(e) => e.stopPropagation()}
                          className="font-mono text-[10px] text-neutral-600 bg-neutral-50 border border-neutral-200 px-1.5 py-1 focus:outline-none focus:border-neutral-900 cursor-pointer"
                        >
                          {localWorks.map((_, posIdx) => (
                            <option key={posIdx} value={posIdx}>
                              {String(posIdx + 1).padStart(2, "0")}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Micro Image */}
                      <div className="w-10 h-10 bg-neutral-50 border border-neutral-100 overflow-hidden flex items-center justify-center shrink-0">
                        <img src={work.imageUrl} alt={work.titleEn} draggable={false} className="w-full h-full object-contain pointer-events-none" />
                      </div>
                      {/* Descriptions */}
                      <div className="min-w-0">
                        <h4 className="font-sans text-xs font-semibold text-neutral-800 truncate">
                          {work.titleEn} <span className="font-mono text-[10px] text-neutral-400 font-light">({work.year})</span>
                        </h4>
                        <p className="font-mono text-[8px] text-neutral-400 uppercase tracking-widest mt-0.5 truncate">
                          {work.dimensions} | {work.mediumEn}
                        </p>
                      </div>
                    </div>

                    {/* Actions (Reorder, Edit, Delete) */}
                    <div className="flex items-center gap-2 no-print shrink-0">
                      <button
                        type="button"
                        onClick={() => moveWork(idx, idx - 1)}
                        disabled={idx === 0}
                        className="p-1.5 border border-neutral-100 text-neutral-400 hover:text-neutral-900 disabled:opacity-30 focus:outline-none cursor-pointer"
                        title={language === "en" ? "Move Up" : "Monter"}
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveWork(idx, idx + 1)}
                        disabled={idx === localWorks.length - 1}
                        className="p-1.5 border border-neutral-100 text-neutral-400 hover:text-neutral-900 disabled:opacity-30 focus:outline-none cursor-pointer"
                        title={language === "en" ? "Move Down" : "Descendre"}
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEditWorkTrigger(work)}
                        className="p-1.5 border border-neutral-100 text-neutral-400 hover:text-neutral-900 focus:outline-none cursor-pointer"
                        title={language === "en" ? "Edit" : "Modifier"}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteWorkTrigger(work.id)}
                        className="p-1.5 border border-red-100 text-red-400 hover:text-red-600 hover:bg-red-50 focus:outline-none cursor-pointer"
                        title={language === "en" ? "Delete" : "Supprimer"}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------
          TAB 1.5: NEWS & EXHIBITIONS MANAGER
          ---------------------------------------------------- */}
      {adminTab === "news" && (
        <div className="space-y-12">
          {/* News Add/Edit Form */}
          <div id="news-form-anchor" className="border border-neutral-100 bg-white p-6 md:p-8 space-y-6">
            <div className="flex justify-between items-center pb-4 border-b border-neutral-100">
              <h3 className="font-mono text-xs uppercase tracking-widest text-neutral-700 font-medium">
                {editingNewsId 
                  ? (language === "en" ? `Edit Poster Ref: ${editingNewsId}` : `Modifier l'affiche: ${editingNewsId}`) 
                  : (language === "en" ? "Register New Exhibition Poster / News" : "Enregistrer une Nouvelle Affiche / Actualité")}
              </h3>
              {editingNewsId && (
                <button
                  onClick={() => {
                    setEditingNewsId(null);
                    setNewsForm({
                      titleEn: "",
                      titleFr: "",
                      dateTextEn: "",
                      dateTextFr: "",
                      imageUrl: "",
                      isUpcoming: false,
                      order: newsItems.length + 1,
                      descriptionEn: "",
                      descriptionFr: ""
                    });
                  }}
                  className="font-mono text-[9px] text-neutral-400 hover:text-neutral-900 uppercase tracking-widest focus:outline-none cursor-pointer"
                >
                  {language === "en" ? "Cancel Edit" : "Annuler la modification"}
                </button>
              )}
            </div>

            <form onSubmit={handleSaveNewsSubmit} className="space-y-6">
              {/* Dual-Column Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* English Title */}
                <div className="space-y-1">
                  <label className="block font-mono text-[9px] uppercase tracking-wider text-neutral-400">
                    Exhibition Title (English) *
                  </label>
                  <input
                    type="text"
                    value={newsForm.titleEn}
                    onChange={(e) => setNewsForm(prev => ({ ...prev, titleEn: e.target.value }))}
                    className="w-full p-2 border border-neutral-100 text-xs font-sans text-neutral-800 bg-neutral-50/50 focus:outline-none focus:border-neutral-900"
                    placeholder="e.g. Silent Thresholds (Solo Exhibition)"
                    required
                  />
                </div>

                {/* French Title */}
                <div className="space-y-1">
                  <label className="block font-mono text-[9px] uppercase tracking-wider text-neutral-400">
                    Titre de l'Exposition (French) *
                  </label>
                  <input
                    type="text"
                    value={newsForm.titleFr}
                    onChange={(e) => setNewsForm(prev => ({ ...prev, titleFr: e.target.value }))}
                    className="w-full p-2 border border-neutral-100 text-xs font-sans text-neutral-800 bg-neutral-50/50 focus:outline-none focus:border-neutral-900"
                    placeholder="e.g. Seuils Silencieux (Exposition Personnelle)"
                    required
                  />
                </div>

                {/* English Date/Location text */}
                <div className="space-y-1">
                  <label className="block font-mono text-[9px] uppercase tracking-wider text-neutral-400">
                    Date & Location Text (English) *
                  </label>
                  <input
                    type="text"
                    value={newsForm.dateTextEn}
                    onChange={(e) => setNewsForm(prev => ({ ...prev, dateTextEn: e.target.value }))}
                    className="w-full p-2 border border-neutral-100 text-xs font-mono text-neutral-800 bg-neutral-50/50 focus:outline-none focus:border-neutral-900"
                    placeholder="e.g. Upcoming: September 12 – October 24, 2026"
                    required
                  />
                </div>

                {/* French Date/Location text */}
                <div className="space-y-1">
                  <label className="block font-mono text-[9px] uppercase tracking-wider text-neutral-400">
                    Texte Date & Lieu (French) *
                  </label>
                  <input
                    type="text"
                    value={newsForm.dateTextFr}
                    onChange={(e) => setNewsForm(prev => ({ ...prev, dateTextFr: e.target.value }))}
                    className="w-full p-2 border border-neutral-100 text-xs font-mono text-neutral-800 bg-neutral-50/50 focus:outline-none focus:border-neutral-900"
                    placeholder="e.g. À venir : 12 septembre – 24 octobre 2026"
                    required
                  />
                </div>

                {/* English Description */}
                <div className="space-y-1 col-span-1">
                  <label className="block font-mono text-[9px] uppercase tracking-wider text-neutral-400">
                    Exhibition Description (English)
                  </label>
                  <textarea
                    value={newsForm.descriptionEn || ""}
                    onChange={(e) => setNewsForm(prev => ({ ...prev, descriptionEn: e.target.value }))}
                    className="w-full h-24 p-2 border border-neutral-100 text-xs font-sans text-neutral-800 bg-neutral-50/50 focus:outline-none focus:border-neutral-900 resize-y"
                    placeholder="Provide details about the exhibition (displayed on the News page when marked as Upcoming)..."
                  />
                </div>

                {/* French Description */}
                <div className="space-y-1 col-span-1">
                  <label className="block font-mono text-[9px] uppercase tracking-wider text-neutral-400">
                    Description de l'Exposition (French)
                  </label>
                  <textarea
                    value={newsForm.descriptionFr || ""}
                    onChange={(e) => setNewsForm(prev => ({ ...prev, descriptionFr: e.target.value }))}
                    className="w-full h-24 p-2 border border-neutral-100 text-xs font-sans text-neutral-800 bg-neutral-50/50 focus:outline-none focus:border-neutral-900 resize-y"
                    placeholder="Fournir des détails sur l'exposition (affiché sur la page Actualités si défini comme À venir)..."
                  />
                </div>

                {/* Is Upcoming Exhibition Toggle */}
                <div className="space-y-2 col-span-1 md:col-span-2">
                  <label className="flex items-center space-x-3 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={newsForm.isUpcoming}
                      onChange={(e) => setNewsForm(prev => ({ ...prev, isUpcoming: e.target.checked }))}
                      className="w-4 h-4 rounded border-neutral-200 text-neutral-900 focus:ring-neutral-900 cursor-pointer"
                    />
                    <span className="font-mono text-xs uppercase tracking-wider text-neutral-700">
                      {language === "en" ? "Mark as Upcoming / Main Featured Exhibition" : "Définir comme Exposition à venir / vedette principale"}
                    </span>
                  </label>
                  <p className="font-mono text-[9px] text-neutral-400 uppercase tracking-widest pl-7">
                    {language === "en" 
                      ? "Upcoming exhibitions are highlighted larger at the top of the News page." 
                      : "Les expositions à venir sont mises en valeur en grand format en haut de la page Actualités."}
                  </p>
                </div>
              </div>

              {/* Poster Image Integration */}
              <div className="space-y-3">
                <label className="block font-mono text-[9px] uppercase tracking-wider text-neutral-400">
                  Poster Image Source *
                </label>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Left option: Drag / Drop Local File Upload */}
                  <div className="md:col-span-2">
                    <div
                      onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={handleNewsFileDrop}
                      onClick={() => newsFileInputRef.current?.click()}
                      className={`h-40 border border-dashed rounded flex flex-col items-center justify-center cursor-pointer transition-colors p-4 text-center ${
                        isDragging ? "border-neutral-900 bg-neutral-50" : "border-neutral-200 bg-neutral-50/20 hover:bg-neutral-50/50"
                      }`}
                    >
                      <input
                        type="file"
                        ref={newsFileInputRef}
                        onChange={handleNewsFileSelect}
                        className="hidden"
                        accept="image/*"
                      />
                      <Upload className="w-6 h-6 text-neutral-400 mb-2" />
                      <p className="font-mono text-[10px] uppercase text-neutral-600 tracking-wider">
                        {language === "en" ? "Drag & Drop Poster Image or Click to Select" : "Glissez-Déposez l'Affiche ou Cliquez"}
                      </p>
                      <p className="font-mono text-[8px] text-neutral-400 uppercase tracking-widest mt-1">
                        JPEG/PNG (Will resize & compress to save DB space)
                      </p>
                    </div>
                  </div>

                  {/* Right option: Direct Image URL textbox */}
                  <div className="space-y-3 md:col-span-1">
                    <div className="space-y-1">
                      <span className="block font-mono text-[8px] uppercase tracking-widest text-neutral-400">
                        Enter Direct Image URL
                      </span>
                      <input
                        type="text"
                        value={newsForm.imageUrl.startsWith("data:") ? "" : newsForm.imageUrl}
                        onChange={(e) => setNewsForm(prev => ({ ...prev, imageUrl: e.target.value }))}
                        placeholder="https://example.com/poster.jpg"
                        className="w-full p-2 border border-neutral-100 text-[10px] font-mono text-neutral-800 bg-neutral-50/50 focus:outline-none focus:border-neutral-900"
                      />
                    </div>
                  </div>
                </div>

                {/* Selected Image Preview */}
                {newsForm.imageUrl && (
                  <div className="flex items-center gap-4 p-3 bg-neutral-50 border border-neutral-100/70">
                    <div className="w-16 h-16 bg-white border border-neutral-200 overflow-hidden flex items-center justify-center">
                      <img src={newsForm.imageUrl} alt="Selected" className="w-full h-full object-contain" />
                    </div>
                    <div>
                      <span className="font-mono text-[9px] uppercase tracking-widest text-neutral-400 flex items-center gap-1">
                        <ImageIcon className="w-3 h-3 text-neutral-400" />
                        Selected Poster Image Source Loaded
                      </span>
                      <p className="font-mono text-[8px] text-neutral-500 truncate max-w-lg mt-1">
                        {newsForm.imageUrl.substring(0, 80)}...
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Submit triggers */}
              <button
                type="submit"
                disabled={isSaving}
                className="py-2.5 px-6 bg-neutral-900 hover:bg-neutral-800 text-white font-mono text-[10px] uppercase tracking-widest transition-colors flex items-center gap-2 focus:outline-none cursor-pointer disabled:bg-neutral-300"
              >
                <Save className="w-3.5 h-3.5" />
                {isSaving 
                  ? (language === "en" ? "Saving Poster..." : "Enregistrement...") 
                  : (language === "en" ? "Compile & Save Exhibition Poster" : "Enregistrer l'Affiche d'Exposition")}
              </button>
            </form>
          </div>

          {/* Global News Description Font Size Settings */}
          <div className="border border-neutral-100 bg-white p-6 md:p-8 space-y-4">
            <h3 className="font-mono text-xs uppercase tracking-widest text-neutral-700 font-medium pb-2 border-b border-neutral-100">
              {language === "en" ? "Global News Font Size Settings" : "Réglages de la Taille de Police des Actualités"}
            </h3>
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="block font-mono text-[9px] uppercase tracking-wider text-neutral-400">
                  {language === "en" ? "Exhibitions/News Font Size" : "Taille de Police des Expositions/Actualités"}
                </label>
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: language === "en" ? "XS (12px)" : "XS (12px)", value: "text-xs" },
                    { label: language === "en" ? "SM (13px)" : "SM (13px)", value: "text-xs md:text-sm" },
                    { label: language === "en" ? "MD (14px - Default)" : "MD (14px - Par défaut)", value: "text-sm" },
                    { label: language === "en" ? "LG (16px)" : "LG (16px)", value: "text-base" },
                    { label: language === "en" ? "XL (18px)" : "XL (18px)", value: "text-lg" }
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setAboutForm(prev => ({ ...prev, newsFontSize: opt.value }))}
                      className={`px-3 py-1.5 border font-mono text-[10px] tracking-wider transition-all duration-200 cursor-pointer ${
                        (aboutForm.newsFontSize || "text-sm") === opt.value
                          ? "bg-neutral-900 border-neutral-900 text-white"
                          : "bg-white border-neutral-100 text-neutral-500 hover:text-neutral-950 hover:border-neutral-300"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  setIsSaving(true);
                  try {
                    await saveAboutData(aboutForm);
                    await onRefreshData();
                    triggerFeedback("success", language === "en" ? "News Font Size saved successfully." : "Taille de police des actualités enregistrée.");
                  } catch (e) {
                    triggerFeedback("error", language === "en" ? "Failed to save settings." : "Échec de l'enregistrement.");
                  } finally {
                    setIsSaving(false);
                  }
                }}
                disabled={isSaving}
                className="py-1.5 px-4 bg-neutral-900 hover:bg-neutral-800 text-white font-mono text-[9px] uppercase tracking-widest transition-colors flex items-center gap-2 focus:outline-none cursor-pointer disabled:bg-neutral-300"
              >
                <Save className="w-3 h-3" />
                {language === "en" ? "Save Font Size Setting" : "Enregistrer le réglage de police"}
              </button>
            </div>
          </div>

          {/* Current News Inventory */}
          <div className="space-y-4">
            <h3 className="font-mono text-xs uppercase tracking-widest text-neutral-700 font-medium pb-2 border-b border-neutral-100">
              {language === "en" ? "Catalogued Exhibition Posters & News" : "Inventaire des Affiches d'Exposition"}
            </h3>

            <div className="space-y-2">
              {newsItems.map((item, idx) => (
                <div 
                  key={item.id} 
                  className="flex items-center justify-between p-3 border border-neutral-100 bg-white hover:border-neutral-300 transition-colors gap-4"
                >
                  <div className="flex items-center gap-4">
                    {/* Index block */}
                    <span className="font-mono text-[10px] text-neutral-300">{String(idx + 1).padStart(2, "0")}</span>
                    {/* Micro Image */}
                    <div className="w-10 h-10 bg-neutral-50 border border-neutral-100 overflow-hidden flex items-center justify-center">
                      <img src={item.imageUrl} alt={item.titleEn} className="w-full h-full object-contain" />
                    </div>
                    {/* Descriptions */}
                    <div>
                      <h4 className="font-sans text-xs font-semibold text-neutral-800">
                        {item.titleEn}{" "}
                        {item.isUpcoming && (
                          <span className="ml-2 font-mono text-[8px] bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded uppercase tracking-wider font-semibold">
                            {language === "en" ? "Upcoming" : "À venir"}
                          </span>
                        )}
                      </h4>
                      <p className="font-mono text-[8px] text-neutral-400 uppercase tracking-widest mt-0.5">
                        {language === "en" ? item.dateTextEn : item.dateTextFr}
                      </p>
                    </div>
                  </div>

                  {/* Actions (Reorder, Edit, Delete) */}
                  <div className="flex items-center gap-2 no-print">
                    <button
                      onClick={() => handleReorderNews(idx, "up")}
                      disabled={idx === 0}
                      className="p-1.5 border border-neutral-100 text-neutral-400 hover:text-neutral-900 disabled:opacity-30 focus:outline-none cursor-pointer"
                      title={language === "en" ? "Move Up" : "Monter"}
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleReorderNews(idx, "down")}
                      disabled={idx === newsItems.length - 1}
                      className="p-1.5 border border-neutral-100 text-neutral-400 hover:text-neutral-900 disabled:opacity-30 focus:outline-none cursor-pointer"
                      title={language === "en" ? "Move Down" : "Descendre"}
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleEditNewsTrigger(item)}
                      className="p-1.5 border border-neutral-100 text-neutral-400 hover:text-neutral-900 focus:outline-none cursor-pointer"
                      title={language === "en" ? "Edit" : "Modifier"}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteNewsTrigger(item.id)}
                      className="p-1.5 border border-red-100 text-red-400 hover:text-red-600 hover:bg-red-50 focus:outline-none cursor-pointer"
                      title={language === "en" ? "Delete" : "Supprimer"}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------
          TAB 2: ABOUT MANAGER (BIOGRAPHY & ARTIST STATEMENT / DÉMARCHE)
          ---------------------------------------------------- */}
      {adminTab === "about" && (
        <form onSubmit={handleSaveAboutSubmit} className="border border-neutral-100 bg-white p-6 md:p-8 space-y-8">
          <div className="pb-2 border-b border-neutral-100">
            <h3 className="font-mono text-xs uppercase tracking-widest text-neutral-700 font-medium">
              {language === "en" ? "Edit About Page (Biography & Artist Statement)" : "Modifier À Propos (Biographie & Démarche)"}
            </h3>
          </div>

          {/* 1. Biography */}
          <div className="space-y-4">
            <h4 className="font-mono text-[10px] uppercase tracking-wider text-neutral-600 font-semibold">
              {language === "en" ? "1. Biography" : "1. Biographie"}
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1">
                <label className="block font-mono text-[9px] uppercase tracking-wider text-neutral-400">
                  Biography (English)
                </label>
                <textarea
                  rows={8}
                  value={aboutForm.bioEn}
                  onChange={(e) => setAboutForm(prev => ({ ...prev, bioEn: e.target.value }))}
                  className="w-full p-3 border border-neutral-100 text-xs font-sans text-neutral-800 bg-neutral-50/50 focus:outline-none focus:border-neutral-900 leading-relaxed font-light"
                />
              </div>

              <div className="space-y-1">
                <label className="block font-mono text-[9px] uppercase tracking-wider text-neutral-400">
                  Biographie (French)
                </label>
                <textarea
                  rows={8}
                  value={aboutForm.bioFr}
                  onChange={(e) => setAboutForm(prev => ({ ...prev, bioFr: e.target.value }))}
                  className="w-full p-3 border border-neutral-100 text-xs font-sans text-neutral-800 bg-neutral-50/50 focus:outline-none focus:border-neutral-900 leading-relaxed font-light"
                />
              </div>
            </div>
          </div>

          {/* 2. Artist Statement / Démarche */}
          <div className="space-y-4 pt-4 border-t border-neutral-100">
            <h4 className="font-mono text-[10px] uppercase tracking-wider text-neutral-600 font-semibold">
              {language === "en" ? "2. Artist Statement / Démarche" : "2. Démarche Artistique"}
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1">
                <label className="block font-mono text-[9px] uppercase tracking-wider text-neutral-400">
                  Artist Statement (English)
                </label>
                <textarea
                  rows={8}
                  value={aboutForm.statementEn || ""}
                  onChange={(e) => setAboutForm(prev => ({ ...prev, statementEn: e.target.value }))}
                  placeholder="Describe your artistic approach and methodology..."
                  className="w-full p-3 border border-neutral-100 text-xs font-sans text-neutral-800 bg-neutral-50/50 focus:outline-none focus:border-neutral-900 leading-relaxed font-light"
                />
              </div>

              <div className="space-y-1">
                <label className="block font-mono text-[9px] uppercase tracking-wider text-neutral-400">
                  Démarche (French)
                </label>
                <textarea
                  rows={8}
                  value={aboutForm.statementFr || ""}
                  onChange={(e) => setAboutForm(prev => ({ ...prev, statementFr: e.target.value }))}
                  placeholder="Décrivez votre démarche artistique..."
                  className="w-full p-3 border border-neutral-100 text-xs font-sans text-neutral-800 bg-neutral-50/50 focus:outline-none focus:border-neutral-900 leading-relaxed font-light"
                />
              </div>
            </div>
          </div>

          {/* Font Size Selector */}
          <div className="space-y-2 border-t border-b border-neutral-50 py-4">
            <label className="block font-mono text-[9px] uppercase tracking-wider text-neutral-400">
              {language === "en" ? "Biography & Statement Font Size" : "Taille de police (Biographie & Démarche)"}
            </label>
            <div className="flex flex-wrap gap-2">
              {[
                { label: language === "en" ? "XS (12px)" : "XS (12px)", value: "text-xs" },
                { label: language === "en" ? "SM (14px)" : "SM (14px)", value: "text-xs md:text-sm" },
                { label: language === "en" ? "MD (16px - Default)" : "MD (16px - Par défaut)", value: "text-sm md:text-base" },
                { label: language === "en" ? "LG (18px)" : "LG (18px)", value: "text-base md:text-lg" },
                { label: language === "en" ? "XL (20px)" : "XL (20px)", value: "text-lg md:text-xl" }
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setAboutForm(prev => ({ ...prev, bioFontSize: opt.value }))}
                  className={`px-3 py-1.5 border font-mono text-[10px] tracking-wider transition-all duration-200 cursor-pointer ${
                    (aboutForm.bioFontSize || "text-sm md:text-base") === opt.value
                      ? "bg-neutral-900 border-neutral-900 text-white"
                      : "bg-white border-neutral-100 text-neutral-500 hover:text-neutral-950 hover:border-neutral-300"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="py-2.5 px-6 bg-neutral-900 hover:bg-neutral-800 text-white font-mono text-[10px] uppercase tracking-widest transition-colors flex items-center gap-2 focus:outline-none cursor-pointer disabled:bg-neutral-300"
          >
            <Save className="w-3.5 h-3.5" />
            {isSaving 
              ? (language === "en" ? "Updating..." : "Mise à jour...") 
              : (language === "en" ? "Save About Details" : "Enregistrer À Propos")}
          </button>
        </form>
      )}

      {/* ----------------------------------------------------
          TAB 3: CV DOCUMENT & TEXT MANAGER
          ---------------------------------------------------- */}
      {adminTab === "cv" && (
        <form onSubmit={handleSaveCvSubmit} className="border border-neutral-100 bg-white p-6 md:p-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-neutral-100 gap-2">
            <div>
              <h3 className="font-mono text-xs uppercase tracking-widest text-neutral-800 font-medium">
                {language === "en" ? "Curriculum Vitae (Download Document Setup)" : "Gestion du Document Curriculum Vitae"}
              </h3>
              <p className="font-sans text-[11px] text-neutral-400 mt-0.5">
                {language === "en"
                  ? "Upload a custom PDF / document file, or edit the text to auto-generate downloadable CVs for visitors."
                  : "Téléversez un fichier PDF / document personnalisé ou modifiez le texte pour générer automatiquement les CV."}
              </p>
            </div>
          </div>

          {/* Section A: Custom Document Upload (PDF / Doc) */}
          <div className="space-y-4">
            <h4 className="font-mono text-[10px] uppercase tracking-wider text-neutral-600 font-semibold flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-neutral-500" />
              {language === "en" ? "1. Optional Custom CV File Attachments (PDF / DOC)" : "1. Fichiers CV Personnalisés (PDF / DOC)"}
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* English Document */}
              <div className="border border-neutral-200/70 p-4 bg-neutral-50/40 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[9px] uppercase tracking-wider text-neutral-500 font-medium">
                    {language === "en" ? "English CV Document (.pdf)" : "Document CV Anglais (.pdf)"}
                  </span>
                  {aboutForm.cvFileUrlEn && (
                    <span className="font-mono text-[8px] bg-emerald-50 text-emerald-700 px-1.5 py-0.5 uppercase tracking-wider font-semibold">
                      {language === "en" ? "File Attached" : "Fichier Joint"}
                    </span>
                  )}
                </div>

                {aboutForm.cvFileUrlEn ? (
                  <div className="flex items-center justify-between p-2.5 bg-white border border-neutral-200">
                    <div className="flex items-center gap-2 overflow-hidden">
                      <FileText className="w-4 h-4 text-neutral-600 shrink-0" />
                      <span className="font-sans text-xs text-neutral-800 truncate">
                        {aboutForm.cvFileNameEn || "Jihyun_Seo_CV_EN.pdf"}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 ml-2">
                      <a
                        href={aboutForm.cvFileUrlEn}
                        download={aboutForm.cvFileNameEn || "Jihyun_Seo_CV_EN.pdf"}
                        className="p-1.5 text-neutral-500 hover:text-neutral-900 border border-neutral-200 hover:border-neutral-400"
                        title={language === "en" ? "Test Download" : "Tester le téléchargement"}
                      >
                        <Download className="w-3.5 h-3.5" />
                      </a>
                      <button
                        type="button"
                        onClick={() => handleCvFileRemove("en")}
                        className="p-1.5 text-red-500 hover:text-red-700 border border-red-100 hover:border-red-300"
                        title={language === "en" ? "Remove File" : "Supprimer"}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <input
                      ref={cvFileInputRefEn}
                      type="file"
                      accept=".pdf,.doc,.docx,.txt"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          handleCvFileUpload(e.target.files[0], "en");
                        }
                      }}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => cvFileInputRefEn.current?.click()}
                      className="w-full py-4 px-3 border border-dashed border-neutral-300 hover:border-neutral-500 bg-white text-center cursor-pointer transition-colors space-y-1"
                    >
                      <Upload className="w-4 h-4 text-neutral-400 mx-auto" />
                      <div className="font-mono text-[9px] uppercase tracking-wider text-neutral-600">
                        {language === "en" ? "Upload English CV File" : "Téléverser le CV Anglais"}
                      </div>
                      <div className="font-mono text-[8px] text-neutral-400">PDF, DOC, DOCX, TXT</div>
                    </button>
                  </div>
                )}
              </div>

              {/* French Document */}
              <div className="border border-neutral-200/70 p-4 bg-neutral-50/40 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[9px] uppercase tracking-wider text-neutral-500 font-medium">
                    {language === "en" ? "French CV Document (.pdf)" : "Document CV Français (.pdf)"}
                  </span>
                  {aboutForm.cvFileUrlFr && (
                    <span className="font-mono text-[8px] bg-emerald-50 text-emerald-700 px-1.5 py-0.5 uppercase tracking-wider font-semibold">
                      {language === "en" ? "File Attached" : "Fichier Joint"}
                    </span>
                  )}
                </div>

                {aboutForm.cvFileUrlFr ? (
                  <div className="flex items-center justify-between p-2.5 bg-white border border-neutral-200">
                    <div className="flex items-center gap-2 overflow-hidden">
                      <FileText className="w-4 h-4 text-neutral-600 shrink-0" />
                      <span className="font-sans text-xs text-neutral-800 truncate">
                        {aboutForm.cvFileNameFr || "Jihyun_Seo_CV_FR.pdf"}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 ml-2">
                      <a
                        href={aboutForm.cvFileUrlFr}
                        download={aboutForm.cvFileNameFr || "Jihyun_Seo_CV_FR.pdf"}
                        className="p-1.5 text-neutral-500 hover:text-neutral-900 border border-neutral-200 hover:border-neutral-400"
                        title={language === "en" ? "Test Download" : "Tester le téléchargement"}
                      >
                        <Download className="w-3.5 h-3.5" />
                      </a>
                      <button
                        type="button"
                        onClick={() => handleCvFileRemove("fr")}
                        className="p-1.5 text-red-500 hover:text-red-700 border border-red-100 hover:border-red-300"
                        title={language === "en" ? "Remove File" : "Supprimer"}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <input
                      ref={cvFileInputRefFr}
                      type="file"
                      accept=".pdf,.doc,.docx,.txt"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          handleCvFileUpload(e.target.files[0], "fr");
                        }
                      }}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => cvFileInputRefFr.current?.click()}
                      className="w-full py-4 px-3 border border-dashed border-neutral-300 hover:border-neutral-500 bg-white text-center cursor-pointer transition-colors space-y-1"
                    >
                      <Upload className="w-4 h-4 text-neutral-400 mx-auto" />
                      <div className="font-mono text-[9px] uppercase tracking-wider text-neutral-600">
                        {language === "en" ? "Upload French CV File" : "Téléverser le CV Français"}
                      </div>
                      <div className="font-mono text-[8px] text-neutral-400">PDF, DOC, DOCX, TXT</div>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Section B: Plain Text / PDF Generation Source */}
          <div className="space-y-4 pt-4 border-t border-neutral-100">
            <div>
              <h4 className="font-mono text-[10px] uppercase tracking-wider text-neutral-600 font-semibold">
                {language === "en" ? "2. CV Content (Used for Auto-Generated PDF & Plain Text)" : "2. Contenu du CV (Utilisé pour le PDF auto-généré)"}
              </h4>
              <p className="font-sans text-[11px] text-neutral-400 mt-0.5">
                {language === "en"
                  ? "If no custom file is attached above, this text is compiled into a clean A4 PDF when visitors click 'Download PDF'."
                  : "Si aucun fichier n'est joint ci-dessus, ce texte est compilé dans un PDF A4 épuré lorsque les visiteurs cliquent sur 'Télécharger PDF'."}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1">
                <label className="block font-mono text-[9px] uppercase tracking-wider text-neutral-400">
                  Curriculum Vitae (English)
                </label>
                <textarea
                  rows={14}
                  value={aboutForm.cvTextEn || ""}
                  onChange={(e) => setAboutForm(prev => ({ ...prev, cvTextEn: e.target.value }))}
                  className="w-full p-3 border border-neutral-100 text-xs font-mono text-neutral-800 bg-neutral-50/50 focus:outline-none focus:border-neutral-900 leading-relaxed font-light"
                />
              </div>

              <div className="space-y-1">
                <label className="block font-mono text-[9px] uppercase tracking-wider text-neutral-400">
                  Curriculum Vitae (French)
                </label>
                <textarea
                  rows={14}
                  value={aboutForm.cvTextFr || ""}
                  onChange={(e) => setAboutForm(prev => ({ ...prev, cvTextFr: e.target.value }))}
                  className="w-full p-3 border border-neutral-100 text-xs font-mono text-neutral-800 bg-neutral-50/50 focus:outline-none focus:border-neutral-900 leading-relaxed font-light"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="py-2.5 px-6 bg-neutral-900 hover:bg-neutral-800 text-white font-mono text-[10px] uppercase tracking-widest transition-colors flex items-center gap-2 focus:outline-none cursor-pointer disabled:bg-neutral-300"
          >
            <Save className="w-3.5 h-3.5" />
            {isSaving 
              ? (language === "en" ? "Saving CV Settings..." : "Enregistrement du CV...") 
              : (language === "en" ? "Save & Apply CV Settings" : "Enregistrer les paramètres du CV")}
          </button>
        </form>
      )}

      {/* ----------------------------------------------------
          TAB 4: CONTACT INFO MANAGER
          ---------------------------------------------------- */}
      {adminTab === "contact" && (
        <form onSubmit={handleSaveContactSubmit} className="border border-neutral-100 bg-white p-6 md:p-8 space-y-6">
          <h3 className="font-mono text-xs uppercase tracking-widest text-neutral-700 font-medium pb-2 border-b border-neutral-100">
            {language === "en" ? "Edit Contact Details & coordinates" : "Modifier les Coordonnées de Contact"}
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Email */}
            <div className="space-y-1">
              <label className="block font-mono text-[9px] uppercase tracking-wider text-neutral-400">
                Public Studio Email *
              </label>
              <input
                type="email"
                value={contactForm.email}
                onChange={(e) => setContactForm(prev => ({ ...prev, email: e.target.value }))}
                className="w-full p-2 border border-neutral-100 text-xs font-mono text-neutral-800 bg-neutral-50/50 focus:outline-none focus:border-neutral-900"
                required
              />
            </div>

            {/* Instagram */}
            <div className="space-y-1">
              <label className="block font-mono text-[9px] uppercase tracking-wider text-neutral-400">
                Studio Instagram handle *
              </label>
              <input
                type="text"
                value={contactForm.instagram}
                onChange={(e) => {
                  let val = e.target.value;
                  if (val.startsWith("@")) val = val.substring(1);
                  setContactForm(prev => ({ ...prev, instagram: val }));
                  setAboutForm(prev => ({ ...prev, instagram: val })); // Sync across forms
                }}
                className="w-full p-2 border border-neutral-100 text-xs font-mono text-neutral-800 bg-neutral-50/50 focus:outline-none focus:border-neutral-900"
                placeholder="jihyun.seo.studio"
                required
              />
            </div>

            {/* Studio Address EN */}
            <div className="space-y-1">
              <label className="block font-mono text-[9px] uppercase tracking-wider text-neutral-400">
                Physical Studio Address (English)
              </label>
              <textarea
                rows={3}
                value={contactForm.studioEn}
                onChange={(e) => setContactForm(prev => ({ ...prev, studioEn: e.target.value }))}
                className="w-full p-2 border border-neutral-100 text-xs font-sans text-neutral-800 bg-neutral-50/50 focus:outline-none focus:border-neutral-900 font-light"
              />
            </div>

            {/* Studio Address FR */}
            <div className="space-y-1">
              <label className="block font-mono text-[9px] uppercase tracking-wider text-neutral-400">
                Physical Studio Address (French)
              </label>
              <textarea
                rows={3}
                value={contactForm.studioFr}
                onChange={(e) => setContactForm(prev => ({ ...prev, studioFr: e.target.value }))}
                className="w-full p-2 border border-neutral-100 text-xs font-sans text-neutral-800 bg-neutral-50/50 focus:outline-none focus:border-neutral-900 font-light"
              />
            </div>
          </div>

          {/* Contact Font Size selector */}
          <div className="space-y-2 pt-2 border-t border-neutral-100">
            <label className="block font-mono text-[9px] uppercase tracking-wider text-neutral-400">
              {language === "en" ? "Contact Info Font Size" : "Taille de Police des Infos de Contact"}
            </label>
            <div className="flex flex-wrap gap-2">
              {[
                { label: language === "en" ? "XS (12px)" : "XS (12px)", value: "text-xs" },
                { label: language === "en" ? "SM (13px)" : "SM (13px)", value: "text-xs md:text-sm" },
                { label: language === "en" ? "MD (15px/16px - Default)" : "MD (15px/16px - Par défaut)", value: "text-sm md:text-base" },
                { label: language === "en" ? "LG (18px)" : "LG (18px)", value: "text-base md:text-lg" },
                { label: language === "en" ? "XL (20px)" : "XL (20px)", value: "text-lg md:text-xl" }
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setContactForm(prev => ({ ...prev, contactFontSize: opt.value }))}
                  className={`px-3 py-1.5 border font-mono text-[10px] tracking-wider transition-all duration-200 cursor-pointer ${
                    (contactForm.contactFontSize || "text-sm md:text-base") === opt.value
                      ? "bg-neutral-900 border-neutral-900 text-white"
                      : "bg-white border-neutral-100 text-neutral-500 hover:text-neutral-950 hover:border-neutral-300"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="py-2.5 px-6 bg-neutral-900 hover:bg-neutral-800 text-white font-mono text-[10px] uppercase tracking-widest transition-colors flex items-center gap-2 focus:outline-none cursor-pointer disabled:bg-neutral-300"
          >
            <Save className="w-3.5 h-3.5" />
            {isSaving 
              ? (language === "en" ? "Updating Coordinates..." : "Enregistrement...") 
              : (language === "en" ? "Save Contact Details" : "Enregistrer les Coordonnées")}
          </button>
        </form>
      )}

      {/* ----------------------------------------------------
          TAB 5: ACCESS SETTINGS (Passcode)
          ---------------------------------------------------- */}
      {adminTab === "settings" && (
        <form onSubmit={handlePasscodeChangeSubmit} className="border border-neutral-100 bg-white p-6 md:p-8 space-y-6 max-w-md">
          <h3 className="font-mono text-xs uppercase tracking-widest text-neutral-700 font-medium pb-2 border-b border-neutral-100">
            {language === "en" ? "Modify Security Passcode" : "Modifier le Code de Sécurité"}
          </h3>

          <div className="space-y-4">
            <div className="space-y-1">
              <label className="block font-mono text-[9px] uppercase tracking-wider text-neutral-400">
                {language === "en" ? "New Passcode" : "Nouveau Code d'Accès"}
              </label>
              <input
                type="password"
                value={newPasscode}
                onChange={(e) => setNewPasscode(e.target.value)}
                className="w-full p-2 border border-neutral-100 font-mono text-xs text-neutral-800 bg-neutral-50/50 focus:outline-none focus:border-neutral-900"
                placeholder="••••••••"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="block font-mono text-[9px] uppercase tracking-wider text-neutral-400">
                {language === "en" ? "Confirm New Passcode" : "Confirmer le Nouveau Code d'Accès"}
              </label>
              <input
                type="password"
                value={confirmPasscode}
                onChange={(e) => setConfirmPasscode(e.target.value)}
                className="w-full p-2 border border-neutral-100 font-mono text-xs text-neutral-800 bg-neutral-50/50 focus:outline-none focus:border-neutral-900"
                placeholder="••••••••"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="py-2.5 px-6 bg-neutral-900 hover:bg-neutral-800 text-white font-mono text-[10px] uppercase tracking-widest transition-colors flex items-center gap-2 focus:outline-none cursor-pointer disabled:bg-neutral-300"
          >
            <Save className="w-3.5 h-3.5" />
            {isSaving 
              ? (language === "en" ? "Updating Passcode..." : "Mise à jour...") 
              : (language === "en" ? "Update Passcode" : "Mettre à Jour le Code")}
          </button>
        </form>
      )}

    </div>
  );
}
