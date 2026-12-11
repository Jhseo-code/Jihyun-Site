import { Work, AboutData, ContactData, NewsItem } from "./types";
import workImg2026 from "./assets/images/jihyun_seo_2026_1782407852028.jpg";
import workImg2025 from "./assets/images/jihyun_seo_2025_1782407864193.jpg";
import workImg2024 from "./assets/images/text_installation_2024_1782407878242.jpg";
import posterUpcoming2026 from "./assets/images/poster_upcoming_2026_1782409347349.jpg";
import posterPast2025 from "./assets/images/poster_past_2025_1782409363351.jpg";
import posterPast2023 from "./assets/images/poster_past_2023_1782409377483.jpg";

const LEGACY_ASSET_MAP: Record<string, string> = {
  "/src/assets/images/jihyun_seo_2026_1782407852028.jpg": workImg2026,
  "/src/assets/images/jihyun_seo_2025_1782407864193.jpg": workImg2025,
  "/src/assets/images/text_installation_2024_1782407878242.jpg": workImg2024,
  "/src/assets/images/poster_upcoming_2026_1782409347349.jpg": posterUpcoming2026,
  "/src/assets/images/poster_past_2025_1782409363351.jpg": posterPast2025,
  "/src/assets/images/poster_past_2023_1782409377483.jpg": posterPast2023,
};

export function resolveLegacyAssetUrl(url: string): string {
  if (!url) return url;
  return LEGACY_ASSET_MAP[url] || url;
}

export const presetWorkImages: string[] = [
  workImg2026,
  workImg2025,
  workImg2024,
];

export const defaultWorks: Work[] = [
  {
    id: "work-2026-1",
    titleEn: "Silent Threshold",
    titleFr: "Seuil Silencieux",
    year: "2026",
    mediumEn: "Raw basalt stone, polished mirror stainless steel",
    mediumFr: "Pierre de basalte brut, acier inoxydable poli miroir",
    dimensions: "180 x 120 x 85 cm",
    descriptionEn: "An inquiry into the weight of time and reflection. The heavy, unyielding presence of raw basalt is bisected by a thin sheet of mirrored stainless steel, creating a dialog between geological permanence and the fleeting reflections of the viewer and environment.",
    descriptionFr: "Une exploration du poids du temps et de la réflexion. La présence lourde et immuable du basalte brut est divisée par une fine feuille d'acier inoxydable poli miroir, créant un dialogue entre la permanence géologique et les reflets éphémères du spectateur et de son environnement.",
    imageUrl: workImg2026,
    order: 1
  },
  {
    id: "work-2025-1",
    titleEn: "Circadian Echo",
    titleFr: "Écho Circadien",
    year: "2025",
    mediumEn: "Warm neon source, suspended aluminum ring, localized atmospheric haze",
    mediumFr: "Source néon chaude, anneau en aluminium suspendu, brume atmosphérique localisée",
    dimensions: "Dimensions variable (Ring diameter: 300 cm)",
    descriptionEn: "An immersive light installation examining space, perception, and circadian rhythms. A perfect geometric circle of warm neon light hangs suspended in an empty space, generating a subtle ambient mist that thickens and diffuses, challenging the physical boundaries of the architectural container.",
    descriptionFr: "Une installation lumineuse immersive interrogeant l'espace, la perception et les rythmes circadiens. Un cercle géométrique parfait de lumière néon chaude est suspendu dans un espace vide, générant une subtile brume ambiante qui s'épaissit et se diffuse, défiant les limites physiques du contenant architectural.",
    imageUrl: workImg2025,
    order: 2
  },
  {
    id: "work-2024-1",
    titleEn: "Stretched Horizon",
    titleFr: "Horizon Tendu",
    year: "2024",
    mediumEn: "Powder-coated steel rods, tension wires, projected shadows",
    mediumFr: "Tiges d'acier peintes par poudrage, fils de tension, ombres projetées",
    dimensions: "240 x 310 x 40 cm",
    descriptionEn: "A linear geometric study of spatial tension and shadow play. Extremely delicate black steel rods are held in place by absolute tension, drawing thin floating lines in the gallery air and casting calligraphic shadows that shift throughout the day with natural sunlight.",
    descriptionFr: "Une étude géométrique linéaire de la tension spatiale et des jeux d'ombres. Des tiges d'acier noir extrêmement délicates sont maintenues en place par une tension absolue, traçant de fines lignes flottantes dans l'air de la galerie et projetant des ombres calligraphiques qui évoluent tout au long de la journée avec la lumière naturelle du soleil.",
    imageUrl: workImg2024,
    order: 3
  }
];

export const defaultAbout: AboutData = {
  bioEn: "Jihyun Seo (b. 1993, Seoul) is a contemporary sculptor and installation artist living and working between Paris and Seoul. Her work has been exhibited across Europe and East Asia, including solo presentations in Paris, Seoul, and Geneva, alongside residencies such as the Cité Internationale des Arts in Paris.",
  bioFr: "Jihyun Seo (née en 1993 à Séoul) est une sculptrice et artiste d'installation contemporaine vivant et travaillant entre Paris et Séoul. Son travail a été exposé en Europe et en Asie de l'Est, notamment lors d'expositions personnelles à Paris, Séoul et Genève, ainsi que dans le cadre de résidences telles que la Cité Internationale des Arts à Paris.",
  statementEn: "Her practice explores the dialogue between natural materiality and industrial geometry, investigating how light, gravity, and material weight shape our perception of architectural volume. By combining ancient elements like volcanic basalt with highly polished steel or light installations, she creates silent intervals inside exhibition spaces that prompt contemplation on time, space, and presence.\n\nSeeking to reduce visual elements to their essentials, she allows the inherent physical voice of each material to resonate directly with the viewer.",
  statementFr: "Sa pratique explore le dialogue entre la matérialité naturelle et la géométrie industrielle, étudiant comment la lumière, la gravité et le poids des matériaux façonnent notre perception du volume architectural. En associant des éléments anciens comme le basalte volcanique à de l'acier hautement poli ou à des installations lumineuses, elle crée des intervalles silencieux au sein des espaces d'exposition, invitant à une contemplation du temps, de l'espace et de la présence.\n\nCherchant à réduire les éléments visuels à l'essentiel, elle laisse la voix physique inhérente à chaque matériau résonner directement avec le spectateur.",
  instagram: "jihyun.seo.studio",
  cvSections: [
    {
      id: "edu",
      titleEn: "Education",
      titleFr: "Formation",
      items: [
        { id: "edu-1", year: "2019", titleEn: "MFA, École Nationale Supérieure des Beaux-Arts, Paris, France", titleFr: "DNSAP, École Nationale Supérieure des Beaux-Arts, Paris, France" },
        { id: "edu-2", year: "2016", titleEn: "BFA in Sculpture, Seoul National University, Seoul, South Korea", titleFr: "Licence en Sculpture, Université Nationale de Séoul, Séoul, Corée du Sud" }
      ]
    },
    {
      id: "solo",
      titleEn: "Selected Solo Exhibitions",
      titleFr: "Expositions Personnelles Sélectionnées",
      items: [
        { id: "solo-1", year: "2025", titleEn: "Silent Thresholds, Galerie Mercier, Paris, France", titleFr: "Seuils Silencieux, Galerie Mercier, Paris, France" },
        { id: "solo-2", year: "2023", titleEn: "Weight of Empty Space, Museum of Modern Art, Seoul, South Korea", titleFr: "Le Poids de l'Espace Vide, Musée d'Art Moderne, Séoul, Corée du Sud" },
        { id: "solo-3", year: "2021", titleEn: "Intervals, Espace Culturel, Geneva, Switzerland", titleFr: "Intervalles, Espace Culturel, Genève, Suisse" }
      ]
    },
    {
      id: "group",
      titleEn: "Selected Group Exhibitions",
      titleFr: "Expositions Collectives Sélectionnées",
      items: [
        { id: "group-1", year: "2026", titleEn: "Echoes of Basalt, Fondation d'Art Contemporain, Lyon, France", titleFr: "Échos du Basalte, Fondation d'Art Contemporain, Lyon, France" },
        { id: "group-2", year: "2024", titleEn: "Material Horizons, National Museum of Modern and Contemporary Art, Seoul, South Korea", titleFr: "Horizons Matériels, Musée National d'Art Moderne et Contemporain, Séoul, Corée du Sud" },
        { id: "group-3", year: "2022", titleEn: "Light and Silence, Kunstraum, Munich, Germany", titleFr: "Lumière et Silence, Kunstraum, Munich, Allemagne" }
      ]
    },
    {
      id: "grants",
      titleEn: "Grants & Residencies",
      titleFr: "Bourses & Résidences",
      items: [
        { id: "grant-1", year: "2025", titleEn: "Cité Internationale des Arts Residency, Paris, France", titleFr: "Résidence à la Cité Internationale des Arts, Paris, France" },
        { id: "grant-2", year: "2020", titleEn: "Young Artist Prize, Ministry of Culture, South Korea", titleFr: "Prix Jeune Artiste, Ministère de la Culture, Corée du Sud" }
      ]
    }
  ],
  cvTextEn: "EDUCATION\n2019   MFA, École Nationale Supérieure des Beaux-Arts, Paris, France\n2016   BFA in Sculpture, Seoul National University, Seoul, South Korea\n\nSELECTED GROUP EXHIBITIONS\n2026   Echoes of Basalt, Fondation d'Art Contemporain, Lyon, France\n2024   Material Horizons, National Museum of Modern and Contemporary Art, Seoul, South Korea\n2022   Light and Silence, Kunstraum, Munich, Germany\n\nGRANTS & RESIDENCIES\n2025   Cité Internationale des Arts Residency, Paris, France\n2020   Young Artist Prize, Ministry of Culture, South Korea",
  cvTextFr: "FORMATION\n2019   DNSAP, École Nationale Supérieure des Beaux-Arts, Paris, France\n2016   Licence en Sculpture, Université Nationale de Séoul, Séoul, Corée du Sud\n\nEXPOSITIONS COLLECTIVES SÉLECTIONNÉES\n2026   Échos du Basalte, Fondation d'Art Contemporain, Lyon, France\n2024   Horizons Matériels, Musée National d'Art Moderne et Contemporain, Séoul, Corée du Sud\n2022   Lumière et Silence, Kunstraum, Munich, Allemagne\n\nBOURSES & RÉSIDENCES\n2025   Résidence à la Cité Internationale des Arts, Paris, France\n2020   Prix Jeune Artiste, Ministère de la Culture, Corée du Sud",
  bioFontSize: "text-sm md:text-base",
  cvFontSize: "text-[11px] md:text-[12px]",
  newsFontSize: "text-sm",
  worksFontSize: "text-[13px]"
};

export const defaultContact: ContactData = {
  email: "studio@jihyunseo.com",
  instagram: "jihyun.seo.studio",
  studioEn: "18 Rue Saint-Gilles, 75003 Paris, France",
  studioFr: "18 Rue Saint-Gilles, 75003 Paris, France",
  contactFontSize: "text-sm md:text-base"
};

export const defaultNews: NewsItem[] = [
  {
    id: "news-upcoming-2026",
    titleEn: "Silent Thresholds (Solo Exhibition)",
    titleFr: "Seuils Silencieux (Exposition Personnelle)",
    dateTextEn: "Upcoming: September 12 – October 24, 2026",
    dateTextFr: "À venir : 12 septembre – 24 octobre 2026",
    imageUrl: posterUpcoming2026,
    isUpcoming: true,
    order: 1,
    descriptionEn: "Jihyun Seo presents a new body of work exploring silent intervals and physical resonances in this solo exhibition. The show features brand new monumental installations and raw volcanic stone structures juxtaposed with mirrored steel.",
    descriptionFr: "Jihyun Seo présente un nouvel ensemble d'œuvres explorant les intervalles silencieux et les résonances physiques dans cette exposition personnelle. L'exposition présente de toutes nouvelles installations monumentales et des structures de pierre volcanique brute juxtaposées à de l'acier miroir."
  },
  {
    id: "news-past-2025",
    titleEn: "Cognitive Shadows (Group Exhibition)",
    titleFr: "Ombres Cognitives (Exposition Collective)",
    dateTextEn: "Paris, June 2025",
    dateTextFr: "Paris, juin 2025",
    imageUrl: posterPast2025,
    isUpcoming: false,
    order: 2
  },
  {
    id: "news-past-2023",
    titleEn: "Solidified Void (Solo Exhibition)",
    titleFr: "Le Vide Solidifié (Exposition Personnelle)",
    dateTextEn: "Seoul, November 2023",
    dateTextFr: "Séoul, novembre 2023",
    imageUrl: posterPast2023,
    isUpcoming: false,
    order: 3
  }
];

export const DEFAULT_PASSCODE = "2311";
