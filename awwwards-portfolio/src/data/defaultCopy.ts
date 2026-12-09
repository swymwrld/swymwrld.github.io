import type { SiteCopy } from '../types/portfolio';

export const DEFAULT_SITE_COPY: SiteCopy = {
  header: {
    brandName: 'SWAYAM',
    navStudio: 'Selected Cuts',
    navServices: 'Editing',
    navLab: '3D CAD',
    navWork: 'Projects',
    navAbout: 'Background',
  },
  hero: {
    topRoleBadge: 'Video Editor & CAD Builder',
    availabilityBadge: 'Open for Commissions',
    eyebrow: 'Reels · Car Velocity · UGC · Commercial Motion',
    headline: 'Cuts that hit right on the beat.',
    subheadline:
      'I edit punchy vertical reels, beat-synced car showcases, snappy property tours, and AMVs that hold attention to the last frame. Outside the timeline, I build 3D CAD parts and robotics software.',
    primaryCta: 'Watch Selected Cuts',
    secondaryCta: 'Book an Edit',
    featuredBadge: 'Featured Cut',
    featuredSublink: 'Want to see more cuts? Scroll down ↓',
    scrollPromptPrefix: 'Browse All',
    scrollPromptSuffix: 'Cuts Below',
    toolStrip: ['PREMIERE PRO', 'ALIGHT MOTION', 'CAPCUT', 'FUSION 360'],
  },
  studio: {
    eyebrow: '01 · Selected Cuts',
    heading: 'Work straight off the timeline.',
    subtitle:
      'Client reels, beat-synced car edits, property tours, and stylized AMVs pinned onto the cutting mat. Click any block to play in 9:16 or 16:9.',
    boardLabel: 'MAT BENTO BOARD // 12-COL CUTTING GRID',
    bookingTileEyebrow: 'NEXT SLOT OPEN ON THE MAT',
    bookingTileHeading: 'Need a bespoke reel or motion edit?',
    bookingTileDesc:
      'Send a quick brief — Velocity Reels, Fast-Paced Cuts, or Motion Graphics tailored to your footage.',
    bookingTileCta: 'Book an Edit',
  },
  services: {
    eyebrow: '02 · What I Edit',
    heading: 'Fast pacing, clean audio, zero filler.',
    subtitle:
      'Freelancing since 2021 with fast turnarounds, clear communication, and revisions included.',
    cards: [
      {
        id: 'srv-1',
        num: '01',
        icon: 'gauge',
        tag: 'REELS & AUTOMOTIVE',
        title: 'Car Edits & Velocity Cuts',
        desc: 'Speed ramps locked to bass transients, smooth motion blur, camera momentum, and layered exhaust/riser SFX designed for high replay value on Instagram Reels & Shorts.',
        tools: ['Premiere Pro', 'Alight Motion', 'Speed Ramps', 'SFX'],
      },
      {
        id: 'srv-2',
        num: '02',
        icon: 'film',
        tag: 'COMMERCIAL & RETENTION',
        title: 'UGC & Real Estate Walkthroughs',
        desc: 'Snappy hook-first pacing in vertical 9:16 format. Clean match-cuts between rooms or product angles paired with sharp captions that keep watch-time high.',
        tools: ['9:16 Vertical', 'Kinetic Captions', 'Color Grade'],
      },
      {
        id: 'srv-3',
        num: '03',
        icon: 'sparkles',
        tag: 'STYLIZED MOTION',
        title: 'AMVs & Rhythm Storytelling',
        desc: 'Frame-accurate scene selection, custom flow transitions, shakes, glows, and audio ducking tailored for music-driven visuals.',
        tools: ['CapCut', 'Alight Motion', 'Flow Transitions'],
      },
      {
        id: 'srv-4',
        num: '04',
        icon: 'layers',
        tag: 'DESIGN & CLEAN GRAPHICS',
        title: 'Thumbnails, Posters & Simple Design',
        desc: 'Clean, straightforward Photoshop thumbnails, simple social graphics, and basic 3D models or layouts tailored to match your channel or brand.',
        tools: ['Photoshop', 'Thumbnails', 'Simple CAD'],
      },
    ],
  },
  lab: {
    dividerLeft: 'Beyond the Timeline · Engineering & Hardware',
    dividerRight: 'CAD · ROS2 · Python',
    eyebrow: '03 · 3D CAD Bench',
    heading: 'Parts, mechanisms & 3D prints.',
    hint: 'Drag to orbit · Scroll to zoom',
  },
  work: {
    eyebrow: '04 · Projects',
    heading: 'Personal builds & engineering projects.',
    subtitle: 'Robotics simulations, coursework, and software projects I have worked on.',
  },
  skills: {
    eyebrow: '05 · Tools & Skills',
    heading: 'Tools I work with daily',
    subtitle: 'Grab and drag tokens across the cutting mat tray',
  },
  about: {
    eyebrow: '06 · Background',
    heading: 'A bit about who is cutting your footage.',
    lyricsEyebrow: 'WRITING & LYRICS',
    lyricsHeading: 'Verses & Hooks',
  },
  footer: {
    marqueeWords: [
      'PREMIERE PRO',
      'ALIGHT MOTION',
      'CAPCUT',
      'PHOTOSHOP',
      'VELOCITY REELS',
      'FUSION 360',
      'SOLIDWORKS',
      'ROS2',
      'PYTHON',
    ],
    eyebrow: '07 · Contact',
    heading: "Need a sharp cut?\nLet's work together.",
    subtitle:
      'Open for freelance video editing & simple design commissions, as well as robotics, CAD, and engineering roles.',
    primaryCta: 'Book an Edit',
    fourthLinkLabel: 'Get in Touch',
  },
};

export function mergeSiteCopy(partial?: Partial<SiteCopy>): SiteCopy {
  const p = partial || {};
  return {
    header: { ...DEFAULT_SITE_COPY.header, ...(p.header || {}) },
    hero: {
      ...DEFAULT_SITE_COPY.hero,
      ...(p.hero || {}),
      toolStrip:
        Array.isArray(p.hero?.toolStrip) && p.hero.toolStrip.length > 0
          ? p.hero.toolStrip
          : DEFAULT_SITE_COPY.hero.toolStrip,
    },
    studio: { ...DEFAULT_SITE_COPY.studio, ...(p.studio || {}) },
    services: {
      ...DEFAULT_SITE_COPY.services,
      ...(p.services || {}),
      cards:
        Array.isArray(p.services?.cards) && p.services.cards.length > 0
          ? p.services.cards
          : DEFAULT_SITE_COPY.services.cards,
    },
    lab: { ...DEFAULT_SITE_COPY.lab, ...(p.lab || {}) },
    work: { ...DEFAULT_SITE_COPY.work, ...(p.work || {}) },
    skills: { ...DEFAULT_SITE_COPY.skills, ...(p.skills || {}) },
    about: { ...DEFAULT_SITE_COPY.about, ...(p.about || {}) },
    footer: {
      ...DEFAULT_SITE_COPY.footer,
      ...(p.footer || {}),
      marqueeWords:
        Array.isArray(p.footer?.marqueeWords) && p.footer.marqueeWords.length > 0
          ? p.footer.marqueeWords
          : DEFAULT_SITE_COPY.footer.marqueeWords,
    },
  };
}
