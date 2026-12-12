import { useCallback, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  fetchLivePortfolio,
  getDefaultContent,
  supabase,
} from './lib/supabase';
import { useViewportMetrics } from './lib/viewport';
import {
  LIVE_VISITOR_CHANNEL,
  OWNER_EXCLUDE_EVENT,
  buildVisitorSnapshot,
  isOwnerDeviceExcluded,
  recordVisitToHistory,
} from './lib/visitorTracker';
import {
  HEADING_FONTS,
  THEMES,
  applyFontToDocument,
  applyThemeToDocument,
  type HeadingFontOption,
  type ThemeDefinition,
} from './data/themes';
import { mergeSiteCopy } from './data/defaultCopy';
import type { PortfolioContent, VideoItem } from './types/portfolio';
import { CuttingMatBackground, type MatMode } from './components/CuttingMatBackground';
import { IntroLoader } from './components/IntroLoader';
import { CustomCursor } from './components/CustomCursor';
import { FloatingHeader } from './components/FloatingHeader';
import { FullscreenMenu } from './components/FullscreenMenu';
import { HeroSection } from './components/HeroSection';
import { VideoStudioSection } from './components/VideoStudioSection';
import { EditingServicesSection } from './components/EditingServicesSection';
import { CadLabSection } from './components/CadLabSection';
import { ProjectsSection } from './components/ProjectsSection';
import { PhysicsSkills } from './components/PhysicsSkills';
import { TimelineAccordion } from './components/TimelineAccordion';
import { ContactFooter } from './components/ContactFooter';
import { BookEditModal } from './components/BookEditModal';
import { AdminPanel } from './components/AdminPanel';

gsap.registerPlugin(ScrollTrigger);

export function App() {
  const [content, setContent] = useState<PortfolioContent>(getDefaultContent);
  const [activeTheme, setActiveTheme] = useState<ThemeDefinition>(() => {
    const saved = localStorage.getItem('swayam-mat-theme');
    return THEMES.find((t) => t.id === saved) || THEMES[0];
  });
  const [activeFont, setActiveFont] = useState<HeadingFontOption>(() => {
    const saved = localStorage.getItem('swayam-mat-font');
    return HEADING_FONTS.find((f) => f.id === saved) || HEADING_FONTS[0];
  });
  const [matMode, setMatMode] = useState<MatMode>('PROTRACTOR');
  const [introDone, setIntroDone] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(() => window.location.hash === '#admin');
  const [activeVideo, setActiveVideo] = useState<VideoItem | null>(null);
  const [transitionMsg, setTransitionMsg] = useState('');
  const [ownerExcluded, setOwnerExcluded] = useState(() => isOwnerDeviceExcluded());
  const lenisRef = useRef<Lenis | null>(null);
  const visitorChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  const handleViewportReflow = useCallback(() => {
    window.requestAnimationFrame(() => {
      lenisRef.current?.resize();
      ScrollTrigger.refresh();
    });
  }, []);

  const viewport = useViewportMetrics(handleViewportReflow);

  useEffect(() => {
    applyThemeToDocument(activeTheme);
    localStorage.setItem('swayam-mat-theme', activeTheme.id);
  }, [activeTheme]);

  useEffect(() => {
    applyFontToDocument(activeFont);
    localStorage.setItem('swayam-mat-font', activeFont.id);
  }, [activeFont]);

  useEffect(() => {
    fetchLivePortfolio().then((live) => {
      setContent(live);
      if (live.awwwardsTheme && !localStorage.getItem('swayam-mat-theme')) {
        const found = THEMES.find((t) => t.id === live.awwwardsTheme);
        if (found) setActiveTheme(found);
      }
      if (live.awwwardsFont && !localStorage.getItem('swayam-mat-font')) {
        const foundF = HEADING_FONTS.find((f) => f.id === live.awwwardsFont);
        if (foundF) setActiveFont(foundF);
      }
    });
  }, []);

  useEffect(() => {
    const onHash = () => setAdminOpen(window.location.hash === '#admin');
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    const syncExclude = () => setOwnerExcluded(isOwnerDeviceExcluded());
    window.addEventListener(OWNER_EXCLUDE_EVENT, syncExclude);
    return () => window.removeEventListener(OWNER_EXCLUDE_EVENT, syncExclude);
  }, []);

  // Track live visitors & device ratios when viewing the public portfolio (skips owner/admin devices)
  useEffect(() => {
    if (adminOpen || ownerExcluded) {
      if (visitorChannelRef.current) {
        supabase.removeChannel(visitorChannelRef.current);
        visitorChannelRef.current = null;
      }
      return;
    }

    const snap = buildVisitorSnapshot();
    recordVisitToHistory(snap);

    const channel = supabase.channel(LIVE_VISITOR_CHANNEL, {
      config: { presence: { key: snap.sessionId } },
    });
    visitorChannelRef.current = channel;

    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        channel.track(buildVisitorSnapshot()).catch(() => {});
      }
    });

    const heartbeat = window.setInterval(() => {
      channel.track(buildVisitorSnapshot()).catch(() => {});
    }, 25000);

    return () => {
      window.clearInterval(heartbeat);
      supabase.removeChannel(channel);
      visitorChannelRef.current = null;
    };
  }, [adminOpen, ownerExcluded]);

  // Immediately push updated device dimensions/orientation on rotate or tab resize
  useEffect(() => {
    if (!adminOpen && !ownerExcluded && visitorChannelRef.current) {
      visitorChannelRef.current.track(buildVisitorSnapshot()).catch(() => {});
    }
  }, [adminOpen, ownerExcluded, viewport.width, viewport.height, viewport.orientation]);

  useEffect(() => {
    const lenis = new Lenis({
      lerp: 0.085,
      smoothWheel: true,
    });
    lenisRef.current = lenis;
    lenis.on('scroll', ScrollTrigger.update);

    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!lenisRef.current) return;
    if (menuOpen || adminOpen || activeVideo || bookingOpen) lenisRef.current.stop();
    else lenisRef.current.start();
  }, [menuOpen, adminOpen, activeVideo, bookingOpen]);

  const handleNavigate = useCallback((id: string, label: string) => {
    setTransitionMsg(label);
    const scrollToTarget = () => {
      const el = document.getElementById(id);
      if (!el) return;
      if (lenisRef.current) {
        lenisRef.current.start();
        lenisRef.current.scrollTo(el, { duration: 1.05, offset: -40, force: true });
      } else {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    };
    window.requestAnimationFrame(scrollToTarget);
    window.setTimeout(() => setTransitionMsg(''), 950);
  }, []);

  const toggleMatMode = () => {
    setMatMode((m) => (m === 'PROTRACTOR' ? 'CLEAN GRID' : 'PROTRACTOR'));
  };

  const vis = content.sectionVisibility || {};
  const siteCopy = mergeSiteCopy(content.siteCopy);

  return (
    <div className="relative min-h-screen overflow-x-clip selection:bg-[var(--accent)] selection:text-[var(--accent-text)]">
      <CuttingMatBackground mode={matMode} />
      <div className="mat-grain" aria-hidden="true" />
      <CustomCursor />

      {!introDone && <IntroLoader onComplete={() => setIntroDone(true)} />}

      {transitionMsg && (
        <div className="pointer-events-none fixed inset-0 z-[85] flex items-center justify-center">
          <div
            className="rounded-full border px-5 py-2.5 font-mono text-xs uppercase tracking-widest shadow-2xl backdrop-blur-xl"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--accent)',
              color: 'var(--accent)',
            }}
          >
            {transitionMsg}
          </div>
        </div>
      )}

      <FloatingHeader
        brandLogoUrl={content.profile.logoUrl}
        brandInitials={content.profile.brandInitials}
        activeTheme={activeTheme}
        onSelectTheme={setActiveTheme}
        activeFont={activeFont}
        onSelectFont={setActiveFont}
        matMode={matMode}
        onToggleMatMode={toggleMatMode}
        onOpenMenu={() => setMenuOpen(true)}
        navVisibility={content.navVisibility}
        sectionVisibility={vis}
        duckAudio={Boolean(activeVideo)}
        onNavigateSection={handleNavigate}
        headerCopy={siteCopy.header}
      />

      <FullscreenMenu
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        onNavigate={handleNavigate}
        onOpenBooking={() => setBookingOpen(true)}
        profile={content.profile}
        siteCopy={siteCopy}
      />

      <main className="relative z-10">
        <HeroSection
          profile={content.profile}
          videos={content.videos}
          featuredVideoId={content.featuredVideoId}
          onNavigate={handleNavigate}
          onPlayVideo={(v) => setActiveVideo(v)}
          onOpenBooking={() => setBookingOpen(true)}
          copy={siteCopy.hero}
        />

        {vis.studio !== false && (
          <VideoStudioSection
            videos={content.videos}
            activeVideo={activeVideo}
            onSelectVideo={setActiveVideo}
            onOpenBooking={() => setBookingOpen(true)}
            copy={siteCopy.studio}
            layoutMode={content.videoLayoutMode || 'auto'}
            manualSpans={content.videoLayoutSpans}
            boardOrder={content.videoBoardOrder}
            showBookingTile={vis.bookingTile !== false}
          />
        )}

        {vis.services !== false && (
          <EditingServicesSection copy={siteCopy.services} />
        )}

        {vis.lab !== false && (
          <CadLabSection
            models={content.models}
            copy={siteCopy.lab}
            layoutMode={content.cadLayoutMode || 'auto'}
            manualSpans={content.cadLayoutSpans}
          />
        )}

        {vis.work !== false && (
          <ProjectsSection
            projects={content.projects}
            onNavigate={handleNavigate}
            copy={siteCopy.work}
          />
        )}

        <PhysicsSkills skills={content.skills} copy={siteCopy.skills} />

        {vis.about !== false && (
          <TimelineAccordion
            timeline={content.timeline}
            stats={content.stats}
            profile={content.profile}
            lyrics={content.lyrics}
            showLyrics={vis.lyrics !== false}
            copy={siteCopy.about}
          />
        )}

        <ContactFooter
          profile={content.profile}
          onOpenBooking={() => setBookingOpen(true)}
          copy={siteCopy.footer}
        />
      </main>

      <BookEditModal
        open={bookingOpen}
        onClose={() => setBookingOpen(false)}
        recipientEmail={content.profile.email}
      />

      {adminOpen && (
        <AdminPanel
          content={content}
          onUpdateContent={setContent}
          activeTheme={activeTheme}
          onSelectTheme={setActiveTheme}
          activeFont={activeFont}
          onSelectFont={setActiveFont}
          matMode={matMode}
          onSetMatMode={setMatMode}
          onClose={() => {
            if (window.location.hash === '#admin') {
              history.replaceState(null, '', window.location.pathname);
            }
            setAdminOpen(false);
          }}
        />
      )}
    </div>
  );
}

export default App;
