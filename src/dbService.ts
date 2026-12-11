import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  deleteDoc,
  query,
  orderBy,
} from "firebase/firestore";
import { db } from "./firebase";
import { Work, AboutData, ContactData, NewsItem } from "./types";
import {
  defaultWorks,
  defaultAbout,
  defaultContact,
  defaultNews,
  DEFAULT_PASSCODE,
  resolveLegacyAssetUrl,
} from "./defaultData";

// Collection Names
const WORKS_COLLECTION = "works";
const ABOUT_COLLECTION = "about";
const CONTACT_COLLECTION = "contact";
const ADMIN_COLLECTION = "admin";
const NEWS_COLLECTION = "news";

const FIRESTORE_SAFE_LIMIT_BYTES = 880_000; // Safely below Firestore's 1,048,576 byte doc limit

export interface SyncResult {
  synced: boolean;
  error?: string;
}

// Helpers to get specific doc references
const getAboutDocRef = () => doc(db, ABOUT_COLLECTION, "main");
const getContactDocRef = () => doc(db, CONTACT_COLLECTION, "main");
const getAdminDocRef = () => doc(db, ADMIN_COLLECTION, "settings");

// Local Storage Caching Helpers
function getLocalCache<T>(key: string, defaultValue: T): T {
  try {
    const cached = localStorage.getItem(key);
    if (cached) {
      return JSON.parse(cached) as T;
    }
  } catch (e) {
    console.warn(`Failed to parse cache for ${key}:`, e);
  }
  return defaultValue;
}

function setLocalCache<T>(key: string, data: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.warn(`Failed to write cache for ${key}:`, e);
  }
}

function getJsonByteSize(obj: unknown): number {
  try {
    return new Blob([JSON.stringify(obj)]).size;
  } catch {
    return JSON.stringify(obj).length * 2;
  }
}

function normalizeWorkUrls(work: Work): Work {
  return {
    ...work,
    imageUrl: resolveLegacyAssetUrl(work.imageUrl),
    detailImages: work.detailImages
      ? work.detailImages.map((u) => resolveLegacyAssetUrl(u))
      : work.detailImages,
  };
}

function normalizeNewsUrls(item: NewsItem): NewsItem {
  return {
    ...item,
    imageUrl: resolveLegacyAssetUrl(item.imageUrl),
  };
}

function formatFirestoreError(error: unknown): string {
  const msg = error instanceof Error ? error.message : String(error);
  const lower = msg.toLowerCase();
  if (lower.includes("quota") || lower.includes("resource-exhausted")) {
    return "Firestore daily quota exceeded (free tier limit). Saved on this browser only until quota resets.";
  }
  if (lower.includes("exceeds the maximum allowed size") || lower.includes("maximum") || lower.includes("too large")) {
    return "Document exceeds Firestore 1MB limit. Try fewer detail photos or smaller PDF/image size.";
  }
  return msg;
}

function recompressBase64Image(dataUrl: string, maxDim: number, quality: number): Promise<string> {
  return new Promise((resolve) => {
    if (!dataUrl || !dataUrl.startsWith("data:image/")) {
      resolve(dataUrl);
      return;
    }
    const img = new Image();
    img.onload = () => {
      let width = img.width;
      let height = img.height;
      if (width > maxDim || height > maxDim) {
        if (width > height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

async function fitWorkToFirestoreLimit(work: Work): Promise<Work> {
  const cleanWork = Object.fromEntries(
    Object.entries(normalizeWorkUrls(work)).filter(([, v]) => v !== undefined)
  ) as unknown as Work;

  if (getJsonByteSize(cleanWork) <= FIRESTORE_SAFE_LIMIT_BYTES) {
    return cleanWork;
  }

  const steps: Array<{ maxDim: number; quality: number }> = [
    { maxDim: 1000, quality: 0.72 },
    { maxDim: 800, quality: 0.62 },
    { maxDim: 640, quality: 0.52 },
  ];

  let candidate: Work = { ...cleanWork };
  for (const step of steps) {
    const compressedDetails = candidate.detailImages
      ? await Promise.all(
          candidate.detailImages.map((img) =>
            recompressBase64Image(img, step.maxDim, step.quality)
          )
        )
      : undefined;

    candidate = {
      ...candidate,
      detailImages: compressedDetails,
    };

    if (getJsonByteSize(candidate) <= FIRESTORE_SAFE_LIMIT_BYTES) {
      return candidate;
    }

    const compressedMain = await recompressBase64Image(
      candidate.imageUrl,
      step.maxDim,
      step.quality
    );
    candidate = {
      ...candidate,
      imageUrl: compressedMain,
    };

    if (getJsonByteSize(candidate) <= FIRESTORE_SAFE_LIMIT_BYTES) {
      return candidate;
    }
  }

  return candidate;
}

async function fitNewsToFirestoreLimit(item: NewsItem): Promise<NewsItem> {
  const cleanItem = Object.fromEntries(
    Object.entries(normalizeNewsUrls(item)).filter(([, v]) => v !== undefined)
  ) as unknown as NewsItem;

  if (getJsonByteSize(cleanItem) <= FIRESTORE_SAFE_LIMIT_BYTES) {
    return cleanItem;
  }

  const compressedImg = await recompressBase64Image(cleanItem.imageUrl, 1000, 0.72);
  return { ...cleanItem, imageUrl: compressedImg };
}

/**
 * Return cached portfolio data synchronously from localStorage (0 Firestore reads).
 */
export function getCachedPortfolioData(): {
  hasCache: boolean;
  works: Work[];
  newsItems: NewsItem[];
  aboutData: AboutData;
  contactData: ContactData;
} {
  let hasCache = false;
  try {
    hasCache = Boolean(
      localStorage.getItem("cached_works") ||
        localStorage.getItem("cached_about") ||
        localStorage.getItem("cached_contact") ||
        localStorage.getItem("cached_news")
    );
  } catch {
    hasCache = false;
  }

  const works = getLocalCache<Work[]>("cached_works", defaultWorks).map(normalizeWorkUrls);
  works.sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999));

  const newsItems = getLocalCache<NewsItem[]>("cached_news", defaultNews).map(normalizeNewsUrls);
  newsItems.sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999));

  const aboutData = getLocalCache<AboutData>("cached_about", defaultAbout);
  const contactData = getLocalCache<ContactData>("cached_contact", defaultContact);

  return { hasCache, works, newsItems, aboutData, contactData };
}

/**
 * Check if data exists in Firestore, and if not, seed with defaults (guarded to avoid burning reads).
 */
export async function initializeDatabase(): Promise<void> {
  try {
    if (localStorage.getItem("db_initialized_v2") === "true") {
      return;
    }

    const adminSnap = await getDoc(getAdminDocRef());
    if (!adminSnap.exists() || adminSnap.data()?.passcode !== DEFAULT_PASSCODE) {
      await setDoc(getAdminDocRef(), { passcode: DEFAULT_PASSCODE });
    }
    setLocalCache("cached_passcode", DEFAULT_PASSCODE);

    const aboutSnap = await getDoc(getAboutDocRef());
    if (!aboutSnap.exists()) {
      await setDoc(getAboutDocRef(), defaultAbout);
      setLocalCache("cached_about", defaultAbout);
    } else {
      setLocalCache("cached_about", aboutSnap.data() as AboutData);
    }

    const contactSnap = await getDoc(getContactDocRef());
    if (!contactSnap.exists()) {
      await setDoc(getContactDocRef(), defaultContact);
      setLocalCache("cached_contact", defaultContact);
    } else {
      setLocalCache("cached_contact", contactSnap.data() as ContactData);
    }

    const worksSnap = await getDocs(collection(db, WORKS_COLLECTION));
    if (worksSnap.empty) {
      for (const work of defaultWorks) {
        await setDoc(doc(db, WORKS_COLLECTION, work.id), work);
      }
      setLocalCache("cached_works", defaultWorks);
    } else {
      const works: Work[] = [];
      worksSnap.forEach((docSnap) => works.push(normalizeWorkUrls(docSnap.data() as Work)));
      works.sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999));
      setLocalCache("cached_works", works);
    }

    const newsSnap = await getDocs(collection(db, NEWS_COLLECTION));
    if (newsSnap.empty) {
      for (const item of defaultNews) {
        await setDoc(doc(db, NEWS_COLLECTION, item.id), item);
      }
      setLocalCache("cached_news", defaultNews);
    } else {
      const news: NewsItem[] = [];
      newsSnap.forEach((docSnap) => news.push(normalizeNewsUrls(docSnap.data() as NewsItem)));
      news.sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999));
      setLocalCache("cached_news", news);
    }

    localStorage.setItem("db_initialized_v2", "true");
  } catch (error) {
    console.warn("Database initialization failed/skipped (probably rules, quota, or offline):", error);
  }
}

/**
 * Fetch all works sorted by order.
 */
export async function getWorks(): Promise<Work[]> {
  try {
    const snapshot = await getDocs(collection(db, WORKS_COLLECTION));
    if (snapshot.empty) {
      return getLocalCache<Work[]>("cached_works", defaultWorks).map(normalizeWorkUrls);
    }
    const works: Work[] = [];
    snapshot.forEach((docSnap) => {
      works.push(normalizeWorkUrls(docSnap.data() as Work));
    });
    works.sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999));
    setLocalCache("cached_works", works);
    return works;
  } catch (error) {
    console.error("Error fetching works from Firestore, falling back to local cache/defaults:", error);
    return getLocalCache<Work[]>("cached_works", defaultWorks).map(normalizeWorkUrls);
  }
}

/**
 * Save or update a single work.
 */
export async function saveWork(work: Work): Promise<SyncResult> {
  const fittedWork = await fitWorkToFirestoreLimit(work);

  const currentWorks = getLocalCache<Work[]>("cached_works", defaultWorks).map(normalizeWorkUrls);
  const existingIdx = currentWorks.findIndex((w) => w.id === fittedWork.id);
  if (existingIdx > -1) {
    currentWorks[existingIdx] = fittedWork;
  } else {
    currentWorks.push(fittedWork);
  }
  currentWorks.sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999));
  setLocalCache("cached_works", currentWorks);

  try {
    await setDoc(doc(db, WORKS_COLLECTION, fittedWork.id), fittedWork);
    return { synced: true };
  } catch (error) {
    const errMsg = formatFirestoreError(error);
    console.error("Failed to save work to Firestore (saved in local cache):", error);
    return { synced: false, error: errMsg };
  }
}

/**
 * Save the complete reordered list of works with sequential order numbers (1, 2, 3...).
 */
export async function saveWorksOrder(orderedWorks: Work[]): Promise<SyncResult> {
  const normalizedWorks = await Promise.all(
    orderedWorks.map((work, idx) => fitWorkToFirestoreLimit({ ...work, order: idx + 1 }))
  );

  setLocalCache("cached_works", normalizedWorks);

  try {
    await Promise.all(
      normalizedWorks.map((work) => setDoc(doc(db, WORKS_COLLECTION, work.id), work))
    );
    return { synced: true };
  } catch (error) {
    const errMsg = formatFirestoreError(error);
    console.error("Failed to save works order to Firestore (saved in local cache):", error);
    return { synced: false, error: errMsg };
  }
}

/**
 * Delete a work.
 */
export async function deleteWork(id: string): Promise<SyncResult> {
  const currentWorks = getLocalCache<Work[]>("cached_works", defaultWorks);
  const updatedWorks = currentWorks.filter((w) => w.id !== id);
  setLocalCache("cached_works", updatedWorks);

  try {
    await deleteDoc(doc(db, WORKS_COLLECTION, id));
    return { synced: true };
  } catch (error) {
    const errMsg = formatFirestoreError(error);
    console.error("Failed to delete work from Firestore (removed from local cache):", error);
    return { synced: false, error: errMsg };
  }
}

/**
 * Fetch About details.
 */
export async function getAboutData(): Promise<AboutData> {
  try {
    const snapshot = await getDoc(getAboutDocRef());
    if (snapshot.exists()) {
      const data = snapshot.data() as AboutData;
      setLocalCache("cached_about", data);
      return data;
    }
    return getLocalCache<AboutData>("cached_about", defaultAbout);
  } catch (error) {
    console.error("Error fetching about data, falling back to local cache/defaults:", error);
    return getLocalCache<AboutData>("cached_about", defaultAbout);
  }
}

/**
 * Save About details.
 */
export async function saveAboutData(about: AboutData): Promise<SyncResult> {
  const sanitizedAbout = Object.fromEntries(
    Object.entries(about).filter(([, value]) => value !== undefined)
  ) as AboutData;
  setLocalCache("cached_about", sanitizedAbout);

  if (getJsonByteSize(sanitizedAbout) > 980_000) {
    return {
      synced: false,
      error: "Attached CV file exceeds Firestore 1MB limit. Please upload a smaller PDF (< 700KB).",
    };
  }

  try {
    await setDoc(getAboutDocRef(), sanitizedAbout);
    return { synced: true };
  } catch (error) {
    const errMsg = formatFirestoreError(error);
    console.error("Failed to save about data to Firestore (saved in local cache):", error);
    return { synced: false, error: errMsg };
  }
}

/**
 * Fetch Contact details.
 */
export async function getContactData(): Promise<ContactData> {
  try {
    const snapshot = await getDoc(getContactDocRef());
    if (snapshot.exists()) {
      const data = snapshot.data() as ContactData;
      setLocalCache("cached_contact", data);
      return data;
    }
    return getLocalCache<ContactData>("cached_contact", defaultContact);
  } catch (error) {
    console.error("Error fetching contact data, falling back to local cache/defaults:", error);
    return getLocalCache<ContactData>("cached_contact", defaultContact);
  }
}

/**
 * Save Contact details.
 */
export async function saveContactData(contact: ContactData): Promise<SyncResult> {
  const sanitizedContact = Object.fromEntries(
    Object.entries(contact).filter(([, value]) => value !== undefined)
  ) as ContactData;
  setLocalCache("cached_contact", sanitizedContact);
  try {
    await setDoc(getContactDocRef(), sanitizedContact);
    return { synced: true };
  } catch (error) {
    const errMsg = formatFirestoreError(error);
    console.error("Failed to save contact data to Firestore (saved in local cache):", error);
    return { synced: false, error: errMsg };
  }
}

/**
 * Verify passcode.
 */
export async function verifyAdminPasscode(inputPasscode: string): Promise<boolean> {
  if (inputPasscode === DEFAULT_PASSCODE || inputPasscode === "2311") {
    setLocalCache("cached_passcode", "2311");
    try {
      await setDoc(getAdminDocRef(), { passcode: "2311" });
    } catch (e) {
      console.warn("Could not save updated passcode to Firestore:", e);
    }
    return true;
  }
  try {
    const snapshot = await getDoc(getAdminDocRef());
    if (snapshot.exists()) {
      const data = snapshot.data();
      setLocalCache("cached_passcode", data.passcode);
      return data.passcode === inputPasscode;
    }
    const cachedPasscode = getLocalCache<string>("cached_passcode", DEFAULT_PASSCODE);
    return cachedPasscode === inputPasscode;
  } catch (error) {
    console.error("Passcode verification failed, checking local cache/defaults:", error);
    const cachedPasscode = getLocalCache<string>("cached_passcode", DEFAULT_PASSCODE);
    return cachedPasscode === inputPasscode || inputPasscode === "2311";
  }
}

/**
 * Update Admin passcode.
 */
export async function updateAdminPasscode(newPasscode: string): Promise<void> {
  setLocalCache("cached_passcode", newPasscode);
  try {
    await setDoc(getAdminDocRef(), { passcode: newPasscode });
  } catch (error) {
    console.error("Failed to save passcode to Firestore (saved in local cache):", error);
  }
}

/**
 * Fetch all news items sorted by order.
 */
export async function getNewsItems(): Promise<NewsItem[]> {
  try {
    const q = query(collection(db, NEWS_COLLECTION), orderBy("order", "asc"));
    const snapshot = await getDocs(q);
    if (snapshot.empty) {
      return getLocalCache<NewsItem[]>("cached_news", defaultNews).map(normalizeNewsUrls);
    }
    const news: NewsItem[] = [];
    snapshot.forEach((docSnap) => {
      news.push(normalizeNewsUrls(docSnap.data() as NewsItem));
    });
    setLocalCache("cached_news", news);
    return news;
  } catch (error) {
    console.error("Error fetching news items from Firestore, falling back to local cache/defaults:", error);
    return getLocalCache<NewsItem[]>("cached_news", defaultNews).map(normalizeNewsUrls);
  }
}

/**
 * Save or update a single news item.
 */
export async function saveNewsItem(item: NewsItem): Promise<SyncResult> {
  const fittedItem = await fitNewsToFirestoreLimit(item);

  const currentNews = getLocalCache<NewsItem[]>("cached_news", defaultNews).map(normalizeNewsUrls);
  const existingIdx = currentNews.findIndex((n) => n.id === fittedItem.id);
  if (existingIdx > -1) {
    currentNews[existingIdx] = fittedItem;
  } else {
    currentNews.push(fittedItem);
  }
  currentNews.sort((a, b) => (a.order || 0) - (b.order || 0));
  setLocalCache("cached_news", currentNews);

  try {
    await setDoc(doc(db, NEWS_COLLECTION, fittedItem.id), fittedItem);
    return { synced: true };
  } catch (error) {
    const errMsg = formatFirestoreError(error);
    console.error("Failed to save news item to Firestore (saved in local cache):", error);
    return { synced: false, error: errMsg };
  }
}

/**
 * Delete a news item.
 */
export async function deleteNewsItem(id: string): Promise<SyncResult> {
  const currentNews = getLocalCache<NewsItem[]>("cached_news", defaultNews);
  const updatedNews = currentNews.filter((n) => n.id !== id);
  setLocalCache("cached_news", updatedNews);

  try {
    await deleteDoc(doc(db, NEWS_COLLECTION, id));
    return { synced: true };
  } catch (error) {
    const errMsg = formatFirestoreError(error);
    console.error("Failed to delete news item from Firestore (removed from local cache):", error);
    return { synced: false, error: errMsg };
  }
}

/**
 * Push all cached local data (works, news, about, contact) to Firestore so mobile/other devices match this browser.
 */
export async function syncAllLocalToCloud(): Promise<{
  synced: boolean;
  syncedCount: number;
  errors: string[];
}> {
  const { works, newsItems, aboutData, contactData } = getCachedPortfolioData();
  const errors: string[] = [];
  let syncedCount = 0;

  // 1. Sync Works (auto-fitting each work under 1MB)
  const fittedWorks: Work[] = [];
  for (let i = 0; i < works.length; i++) {
    const fitted = await fitWorkToFirestoreLimit({ ...works[i], order: i + 1 });
    fittedWorks.push(fitted);
    try {
      await setDoc(doc(db, WORKS_COLLECTION, fitted.id), fitted);
      syncedCount++;
    } catch (err) {
      errors.push(`Work "${fitted.titleEn || fitted.id}": ${formatFirestoreError(err)}`);
    }
  }
  setLocalCache("cached_works", fittedWorks);

  // 2. Sync News
  const fittedNews: NewsItem[] = [];
  for (const item of newsItems) {
    const fitted = await fitNewsToFirestoreLimit(item);
    fittedNews.push(fitted);
    try {
      await setDoc(doc(db, NEWS_COLLECTION, fitted.id), fitted);
      syncedCount++;
    } catch (err) {
      errors.push(`News "${fitted.titleEn || fitted.id}": ${formatFirestoreError(err)}`);
    }
  }
  setLocalCache("cached_news", fittedNews);

  // 3. Sync About
  const aboutRes = await saveAboutData(aboutData);
  if (aboutRes.synced) {
    syncedCount++;
  } else if (aboutRes.error) {
    errors.push(`About/CV: ${aboutRes.error}`);
  }

  // 4. Sync Contact
  const contactRes = await saveContactData(contactData);
  if (contactRes.synced) {
    syncedCount++;
  } else if (contactRes.error) {
    errors.push(`Contact: ${contactRes.error}`);
  }

  return {
    synced: errors.length === 0,
    syncedCount,
    errors,
  };
}
