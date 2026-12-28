import { watchGlows } from './components/Depth/depth';
import { initHeader } from './components/Header/header';
import { playEntrance } from './components/Hero/entrance';
import { initProcess } from './components/Process/process';
import { initDashboardDialog } from './components/Work/dashboard-dialog';
import { initPanning } from './components/Work/panning';
import { initViewerVideo } from './components/Work/viewer-video';
import { initNavigation } from './navigation';
import { initWarm } from './warm';

watchGlows();
const header = initHeader();
let hero: ReturnType<typeof import('./components/Hero/hero').initHero>;
if (header)
  initNavigation(
    header.requestSection,
    (hash, scroll) => hero?.startPassage(hash, scroll) ?? false
  );
initWarm();
initViewerVideo();
initPanning();
initProcess();
const heroScript = import('./components/Hero/hero').then(({ initHero }) => {
  if (header) hero = initHero(header.placeControls);
});
playEntrance(heroScript)
  .then(() => heroScript)
  .then(() => hero?.startStars());
initDashboardDialog();
