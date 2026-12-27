import { initHeader } from './components/Header/header';
import { initProcess } from './components/Process/process';
import { initDashboardDialog } from './components/Work/dashboard-dialog';
import { initPanning } from './components/Work/panning';

initHeader();
initPanning();
initProcess();
requestAnimationFrame(() => setTimeout(async () => {
  const { initHero } = await import('./components/Hero/hero');
  initHero();
}));
initDashboardDialog();
