import { initHeader } from './components/Header/header';
import { initProcess } from './components/Process/process';
import { initDashboardDialog } from './components/Work/dashboard-dialog';
import { initPanning } from './components/Work/panning';
import { initNavigation } from './navigation';

const requestSection = initHeader();
if (requestSection) initNavigation(requestSection);
initPanning();
initProcess();
requestAnimationFrame(() => setTimeout(async () => {
  const { initHero } = await import('./components/Hero/hero');
  initHero();
}));
initDashboardDialog();
