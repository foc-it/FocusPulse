import { useEffect, useState } from 'react';
import { HashRouter, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { HomePage } from '@/pages/HomePage';
import { DownloadPage } from '@/pages/DownloadPage';
import { ProjectsPage } from '@/pages/ProjectsPage';

export function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
  }, [theme]);

  return (
      <MotionConfig reducedMotion="user">
        <HashRouter>
          <div className="flex min-h-screen w-full max-w-full flex-col overflow-x-clip bg-[#efeff6] text-slate-900 transition-colors duration-300 dark:bg-[#0b0d17] dark:text-slate-100">
            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-full focus:bg-indigo-500 focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-slate-950"
            >
              Skip to main content
            </a>

            <Navbar
              theme={theme}
              onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
            />

            <main id="main-content" className="w-full min-w-0 flex-1">
              <Routes>
                <Route path="/" element={<HomePage theme={theme} />} />
                <Route path="/downloads" element={<DownloadPage />} />
                <Route path="/download" element={<DownloadPage />} />
                <Route path="/projects" element={<ProjectsPage />} />
                <Route path="*" element={<HomePage theme={theme} />} />
              </Routes>
            </main>

            <Footer />
          </div>
        </HashRouter>
      </MotionConfig>
  );
}

export default App;
