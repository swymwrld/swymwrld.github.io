export interface ProfileData {
  name: string;
  brandInitials: string;
  title: string;
  location: string;
  email: string;
  github: string;
  linkedin: string;
  resumeUrl: string;
  avatarUrl: string;
  logoUrl?: string;
  intro: string;
  about: string;
  contactLine: string;
}

export interface HeroData {
  eyebrow: string;
  panelLabel: string;
  panelValue: string;
  cta1Label: string;
  cta1Href: string;
  cta2Label: string;
  cta2Href: string;
}

export interface StatItem {
  label: string;
  value: string;
}

export interface TimelineItem {
  id: string;
  title: string;
  meta: string;
  text: string;
}

export interface ProjectItem {
  id: string;
  title: string;
  category: string;
  highlight: string;
  description: string;
  tools: string[];
  status: string;
  featured: boolean;
  url: string;
  thumbnail: string;
}

export interface VideoItem {
  id: string;
  title: string;
  type: string;
  url: string;
  aspectRatio?: 'auto' | 'vertical' | 'horizontal';
  fileUrl: string;
  thumbnail: string;
  description: string;
}

export interface ModelItem {
  id: string;
  title: string;
  format: string;
  url: string;
  fileUrl: string;
  thumbnail: string;
  description: string;
}

export interface TrackItem {
  id: string;
  title: string;
  url: string;
  fileUrl: string;
  description: string;
}

export interface LyricItem {
  id: string;
  title: string;
  mood: string;
  text: string;
}

export interface ServiceCardItem {
  id: string;
  num: string;
  icon: 'gauge' | 'film' | 'sparkles' | 'layers';
  tag: string;
  title: string;
  desc: string;
  tools: string[];
}

export interface SiteCopy {
  header: {
    brandName: string;
    navStudio: string;
    navServices: string;
    navLab: string;
    navWork: string;
    navAbout: string;
  };
  hero: {
    topRoleBadge: string;
    availabilityBadge: string;
    eyebrow: string;
    headline: string;
    subheadline: string;
    primaryCta: string;
    secondaryCta: string;
    featuredBadge: string;
    featuredSublink: string;
    scrollPromptPrefix: string;
    scrollPromptSuffix: string;
    toolStrip: string[];
  };
  studio: {
    eyebrow: string;
    heading: string;
    subtitle: string;
    boardLabel: string;
    bookingTileEyebrow: string;
    bookingTileHeading: string;
    bookingTileDesc: string;
    bookingTileCta: string;
  };
  services: {
    eyebrow: string;
    heading: string;
    subtitle: string;
    cards: ServiceCardItem[];
  };
  lab: {
    dividerLeft: string;
    dividerRight: string;
    eyebrow: string;
    heading: string;
    hint: string;
  };
  work: {
    eyebrow: string;
    heading: string;
    subtitle: string;
  };
  skills: {
    eyebrow: string;
    heading: string;
    subtitle: string;
  };
  about: {
    eyebrow: string;
    heading: string;
    lyricsEyebrow: string;
    lyricsHeading: string;
  };
  footer: {
    marqueeWords: string[];
    eyebrow: string;
    heading: string;
    subtitle: string;
    primaryCta: string;
    fourthLinkLabel: string;
  };
}

export type VideoBlockSpan =
  | 'compact'
  | 'wide4'
  | 'wide'
  | 'wide9'
  | 'banner'
  | 'tall'
  | 'square'
  | 'hero'
  | 'feature9'
  | 'full';
export type CadBlockSpan = 'hero' | 'tall' | 'compact' | 'wide';

export interface PortfolioContent {
  profile: ProfileData;
  hero: HeroData;
  nav: Record<string, string>;
  siteCopy?: SiteCopy;
  videoLayoutMode?: 'auto' | 'manual';
  cadLayoutMode?: 'auto' | 'manual';
  videoLayoutSpans?: Record<string, VideoBlockSpan>;
  cadLayoutSpans?: Record<string, CadBlockSpan>;
  videoBoardOrder?: string[];
  mergedMigrations?: string[];
  sectionVisibility?: Record<string, boolean>;
  navVisibility?: Record<string, boolean>;
  awwwardsTheme?: string;
  awwwardsFont?: string;
  featuredVideoId?: string;
  stats: StatItem[];
  tags: string[];
  marqueeItems: string[];
  skills: string[];
  timeline: TimelineItem[];
  projects: ProjectItem[];
  videos: VideoItem[];
  models: ModelItem[];
  tracks: TrackItem[];
  lyrics: LyricItem[];
  sections?: Record<string, { eyebrow?: string; heading?: string; lead?: string }>;
}
