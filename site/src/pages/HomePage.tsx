import { useMemo, useState } from 'react';
import { DocumentHead } from '@/components/DocumentHead';
import { Hero } from '@/components/Hero';
import { ModuleGrid } from '@/components/ModuleGrid';
import { KioskBoard } from '@/components/KioskBoard';
import { GallerySection } from '@/components/GallerySection';
import { DownloadBanner } from '@/components/DownloadBanner';
import { AboutAndProjects } from '@/components/AboutAndProjects';
import { FlexCarousel, type FlexCarouselItem } from '@/components/animations/FlexCarousel';
import { AnimatedContent } from '@/components/animations/AnimatedContent';
import { ModulePreview } from '@/components/previews/ModulePreviews';
import { FOCUS_MODULES } from '@/data/modules';

interface HomePageProps {
  theme: 'dark' | 'light';
}

export function HomePage({ theme }: HomePageProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const carouselItems: FlexCarouselItem[] = useMemo(
    () =>
      FOCUS_MODULES.slice(0, 5).map((mod) => ({
        id: mod.id,
        title: mod.title,
        subtitle: mod.category,
        alt: mod.summary,
        renderContent: () => <ModulePreview previewKey={mod.previewKey} />,
      })),
    []
  );

  return (
    <>
      <DocumentHead
        title={`FocusPulse — Pomodoro Timer, Habits, Tasks & Zenith AI`}
        description="FocusPulse is a calm, cross-platform focus, habit, task, and study-planning workspace by foc-it for Web, Windows, and Android."
      />

      <Hero searchQuery={searchQuery} onSearchChange={setSearchQuery} />

      <AnimatedContent distance={100} direction="vertical" duration={0.8} ease="power3.out" blur={0} stagger={0.08} threshold={0.1}>
        <section className="mx-auto w-full max-w-6xl min-w-0 px-4 pb-6" aria-label="Interactive UI highlights">
          <FlexCarousel
            items={carouselItems}
            preset="liquid"
            gap={14}
            radius={20}
            squeeze={0.2}
            focusOnClick
            autoplay
            interval={5}
            captions
          />
        </section>
      </AnimatedContent>

      <AnimatedContent distance={100} direction="vertical" duration={0.8} ease="power3.out" blur={0} stagger={0.08} threshold={0.1}>
        <ModuleGrid searchQuery={searchQuery} />
      </AnimatedContent>

      <AnimatedContent distance={100} direction="vertical" duration={0.8} ease="power3.out" blur={0} stagger={0.08} threshold={0.1}>
        <KioskBoard />
      </AnimatedContent>

      <AnimatedContent distance={100} direction="vertical" duration={0.8} ease="power3.out" blur={0} stagger={0.08} threshold={0.1}>
        <GallerySection theme={theme} />
      </AnimatedContent>

      <AnimatedContent distance={100} direction="vertical" duration={0.8} ease="power3.out" blur={0} stagger={0.08} threshold={0.1}>
        <DownloadBanner />
      </AnimatedContent>

      <AboutAndProjects />
    </>
  );
}
