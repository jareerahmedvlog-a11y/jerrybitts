import { cookies } from "next/headers";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { IntroGate } from "@/components/site/IntroGate";
import { SelectionPanel } from "@/components/site/SelectionPanel";
import { SelectionToast } from "@/components/site/SelectionToast";
import { getSiteData } from "@/lib/menu";
import { ExperienceProvider } from "@/state/experience";
import { SelectionProvider } from "@/state/selection";
import { SiteDataProvider } from "@/state/site-data";

export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [{ menu, settings, branches }, jar] = await Promise.all([getSiteData(), cookies()]);
  const cookieMode = jar.get("jb_mode")?.value;
  const hasChosen = cookieMode === "3d" || cookieMode === "normal";
  let initialMode: "3d" | "normal" = cookieMode === "3d" ? "3d" : "normal";
  if (initialMode === "3d" && !settings.mode3dEnabled) initialMode = "normal";
  const headerHeight = settings.promoBannerActive && settings.promoBannerText ? 108 : 72;

  return (
    <SiteDataProvider menu={menu} settings={settings} branches={branches}>
      <ExperienceProvider
        initialMode={initialMode}
        hasChosen={hasChosen}
        mode3dEnabled={settings.mode3dEnabled}
        modeNormalEnabled={settings.modeNormalEnabled}
      >
        <SelectionProvider>
          <div style={{ "--header-h": `${headerHeight}px` } as React.CSSProperties} className="flex min-h-svh flex-col">
            <a
              href="#main"
              className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-ink"
            >
              Skip to content
            </a>
            <Header />
            <main id="main" className="flex-1">
              {children}
            </main>
            <Footer />
            <SelectionPanel />
            <SelectionToast />
            <IntroGate />
          </div>
        </SelectionProvider>
      </ExperienceProvider>
    </SiteDataProvider>
  );
}
