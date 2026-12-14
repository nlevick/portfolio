import { initDepth } from './components/Depth/depth';
import { initHeader } from './components/Header/header';
import { initHero } from './components/Hero/hero';
import { initProcess } from './components/Process/process';
import { initDashboardDialog } from './components/Work/dashboard-dialog';
import { initPanning } from './components/Work/panning';

async function initPage() {
  try {
    await document.fonts.ready;
    initHeader();
    initHero();
    initDepth();
    initPanning();
    initProcess();
    initDashboardDialog();
    // Apply the initial header styles before enabling its transitions.
    void document.body.offsetHeight;
  } finally {
    document.documentElement.setAttribute('data-page-ready', '');
  }
}

void initPage();
