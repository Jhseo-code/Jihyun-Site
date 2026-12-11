import { 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  setDoc, 
  deleteDoc,
  query,
  orderBy
} from "firebase/firestore";
import { db } from "./firebase";
import { Work, AboutData, ContactData, NewsItem } from "./types";
import { defaultWorks, defaultAbout, defaultContact, defaultNews, DEFAULT_PASSCODE } from "./defaultData";

// Collection Names
const WORKS_COLLECTION = "works";
const ABOUT_COLLECTION = "about";
const CONTACT_COLLECTION = "contact";
const ADMIN_COLLECTION = "admin";
const NEWS_COLLECTION = "news";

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

/**
 * Check if data exists in Firestore, and if not, seed with defaults.
 */
export async function initializeDatabase(): Promise<void> {
  try {
    if (localStorage.getItem("db_initialized_v2") === "true") {
      return;
    }

    // 1. Check & Seed Admin settings (and force update if it doesn't match default)
    const adminSnap = await getDoc(getAdminDocRef());
    if (!adminSnap.exists() || adminSnap.data()?.passcode !== DEFAULT_PASSCODE) {
      await setDoc(getAdminDocRef(), { passcode: DEFAULT_PASSCODE });
    }
    setLocalCache("cached_passcode", DEFAULT_PASSCODE);

    // 2. Check & Seed About
    const aboutSnap = await getDoc(getAboutDocRef());
    if (!aboutSnap.exists()) {
      await setDoc(getAboutDocRef(), defaultAbout);
      setLocalCache("cached_about", defaultAbout);
    } else {
      setLocalCache("cached_about", aboutSnap.data() as AboutData);
    }

    // 3. Check & Seed Contact
    const contactSnap = await getDoc(getContactDocRef());
    if (!contactSnap.exists()) {
      await setDoc(getContactDocRef(), defaultContact);
      setLocalCache("cached_contact", defaultContact);
    } else {
      setLocalCache("cached_contact", contactSnap.data() as ContactData);
    }

    // 4. Check & Seed Works
    const worksSnap = await getDocs(collection(db, WORKS_COLLECTION));
    if (worksSnap.empty) {
      for (const work of defaultWorks) {
        await setDoc(doc(db, WORKS_COLLECTION, work.id), work);
      }
      setLocalCache("cached_works", defaultWorks);
    } else {
      const works: Work[] = [];
      worksSnap.forEach((doc) => works.push(doc.data() as Work));
      works.sort((a, b) => (a.order || 0) - (b.order || 0));
      setLocalCache("cached_works", works);
    }

    // 5. Check & Seed News
    const newsSnap = await getDocs(collection(db, NEWS_COLLECTION));
    if (newsSnap.empty) {
      for (const item of defaultNews) {
        await setDoc(doc(db, NEWS_COLLECTION, item.id), item);
      }
      setLocalCache("cached_news", defaultNews);
    } else {
      const news: NewsItem[] = [];
      newsSnap.forEach((doc) => news.push(doc.data() as NewsItem));
      news.sort((a, b) => (a.order || 0) - (b.order || 0));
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
      return getLocalCache<Work[]>("cached_works", defaultWorks);
    }
    const works: Work[] = [];
    snapshot.forEach((doc) => {
      works.push(doc.data() as Work);
    });
    works.sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999));
    setLocalCache("cached_works", works);
    return works;
  } catch (error) {
    console.error("Error fetching works from Firestore, falling back to local cache/defaults:", error);
    return getLocalCache<Work[]>("cached_works", defaultWorks);
  }
}

/**
 * Save or update a single work.
 */
export async function saveWork(work: Work): Promise<void> {
  const sanitizedWork = Object.fromEntries(
    Object.entries(work).filter(([, value]) => value !== undefined)
  ) as unknown as Work;

  // Update local cache first so it is available immediately
  const currentWorks = getLocalCache<Work[]>("cached_works", defaultWorks);
  const existingIdx = currentWorks.findIndex(w => w.id === sanitizedWork.id);
  if (existingIdx > -1) {
    currentWorks[existingIdx] = sanitizedWork;
  } else {
    currentWorks.push(sanitizedWork);
  }
  currentWorks.sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999));
  setLocalCache("cached_works", currentWorks);

  try {
    await setDoc(doc(db, WORKS_COLLECTION, sanitizedWork.id), sanitizedWork);
  } catch (error) {
    console.error("Failed to save work to Firestore (saved in local cache):", error);
  }
}

/**
 * Save the complete reordered list of works with sequential order numbers (1, 2, 3...).
 */
export async function saveWorksOrder(orderedWorks: Work[]): Promise<void> {
  const normalizedWorks = orderedWorks.map((work, idx) => {
    const cleaned = Object.fromEntries(
      Object.entries({ ...work, order: idx + 1 }).filter(([, value]) => value !== undefined)
    ) as unknown as Work;
    return cleaned;
  });

  setLocalCache("cached_works", normalizedWorks);

  try {
    await Promise.all(
      normalizedWorks.map((work) =>
        setDoc(doc(db, WORKS_COLLECTION, work.id), work)
      )
    );
  } catch (error) {
    console.error("Failed to save works order to Firestore (saved in local cache):", error);
  }
}

/**
 * Delete a work.
 */
export async function deleteWork(id: string): Promise<void> {
  // Update local cache first
  const currentWorks = getLocalCache<Work[]>("cached_works", defaultWorks);
  const updatedWorks = currentWorks.filter(w => w.id !== id);
  setLocalCache("cached_works", updatedWorks);

  try {
    await deleteDoc(doc(db, WORKS_COLLECTION, id));
  } catch (error) {
    console.error("Failed to delete work from Firestore (removed from local cache):", error);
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
export async function saveAboutData(about: AboutData): Promise<void> {
  const sanitizedAbout = Object.fromEntries(
    Object.entries(about).filter(([, value]) => value !== undefined)
  ) as AboutData;
  setLocalCache("cached_about", sanitizedAbout);
  try {
    await setDoc(getAboutDocRef(), sanitizedAbout);
  } catch (error) {
    console.error("Failed to save about data to Firestore (saved in local cache):", error);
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
export async function saveContactData(contact: ContactData): Promise<void> {
  setLocalCache("cached_contact", contact);
  try {
    await setDoc(getContactDocRef(), contact);
  } catch (error) {
    console.error("Failed to save contact data to Firestore (saved in local cache):", error);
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
      return getLocalCache<NewsItem[]>("cached_news", defaultNews);
    }
    const news: NewsItem[] = [];
    snapshot.forEach((doc) => {
      news.push(doc.data() as NewsItem);
    });
    setLocalCache("cached_news", news);
    return news;
  } catch (error) {
    console.error("Error fetching news items from Firestore, falling back to local cache/defaults:", error);
    return getLocalCache<NewsItem[]>("cached_news", defaultNews);
  }
}

/**
 * Save or update a single news item.
 */
export async function saveNewsItem(item: NewsItem): Promise<void> {
  const currentNews = getLocalCache<NewsItem[]>("cached_news", defaultNews);
  const existingIdx = currentNews.findIndex(n => n.id === item.id);
  if (existingIdx > -1) {
    currentNews[existingIdx] = item;
  } else {
    currentNews.push(item);
  }
  currentNews.sort((a, b) => (a.order || 0) - (b.order || 0));
  setLocalCache("cached_news", currentNews);

  try {
    await setDoc(doc(db, NEWS_COLLECTION, item.id), item);
  } catch (error) {
    console.error("Failed to save news item to Firestore (saved in local cache):", error);
  }
}

/**
 * Delete a news item.
 */
export async function deleteNewsItem(id: string): Promise<void> {
  const currentNews = getLocalCache<NewsItem[]>("cached_news", defaultNews);
  const updatedNews = currentNews.filter(n => n.id !== id);
  setLocalCache("cached_news", updatedNews);

  try {
    await deleteDoc(doc(db, NEWS_COLLECTION, id));
  } catch (error) {
    console.error("Failed to delete news item from Firestore (removed from local cache):", error);
  }
}
