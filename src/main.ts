import { watchGlows } from './components/Depth/depth';
import { initHeader } from './components/Header/header';
import { initProcess } from './components/Process/process';
import { initDashboardDialog } from './components/Work/dashboard-dialog';
import { initPanning } from './components/Work/panning';
import { initViewerVideo } from './components/Work/viewer-video';
import { initNavigation } from './navigation';
import { initWarm } from './warm';

watchGlows();
const header = initHeader();
let startPassage: ReturnType<typeof import('./components/Hero/hero').initHero>;
if (header) initNavigation(header.requestSection, (hash, scroll) => startPassage?.(hash, scroll) ?? false);
initWarm();
initViewerVideo();
initPanning();
initProcess();
requestAnimationFrame(() => setTimeout(async () => {
  const { initHero } = await import('./components/Hero/hero');
  if (header) startPassage = initHero(header.placeControls);
}));
initDashboardDialog();
