export type Language = "en" | "fr";

export interface Work {
  id: string;
  titleEn: string;
  titleFr: string;
  year: string; // e.g., "2026"
  mediumEn: string; // e.g., "Basalt, steel"
  mediumFr: string; // e.g., "Basalte, acier"
  dimensions: string; // e.g., "180 x 120 x 85 cm"
  descriptionEn: string;
  descriptionFr: string;
  imageUrl: string; // base64 or path or external URL
  detailImages?: string[]; // detail photos
  descriptionFontSize?: string; // custom font size style class
  order: number;
  imageWidthPercent?: string; // e.g. "100%", "80%", "65%", "50%"
}

export interface CvItem {
  id: string;
  year: string;
  titleEn: string;
  titleFr: string;
}

export interface CvSection {
  id: string;
  titleEn: string;
  titleFr: string;
  items: CvItem[];
}

export interface AboutData {
  bioEn: string;
  bioFr: string;
  statementEn?: string;
  statementFr?: string;
  instagram: string;
  cvSections: CvSection[];
  cvTextEn?: string;
  cvTextFr?: string;
  cvFileUrlEn?: string; // custom uploaded PDF/doc file or base64
  cvFileUrlFr?: string;
  cvFileNameEn?: string;
  cvFileNameFr?: string;
  bioFontSize?: string;
  cvFontSize?: string;
  newsFontSize?: string;
  worksFontSize?: string;
}

export interface ContactData {
  email: string;
  instagram: string;
  studioEn: string;
  studioFr: string;
  contactFontSize?: string;
}

export interface AdminSettings {
  passcode: string;
}

export interface NewsItem {
  id: string;
  titleEn: string;
  titleFr: string;
  dateTextEn: string; // e.g., "September 2026 - October 2026"
  dateTextFr: string;
  imageUrl: string;
  isUpcoming: boolean; // Determines if it's the main featured upcoming exhibition
  order: number;
  descriptionEn?: string;
  descriptionFr?: string;
}
