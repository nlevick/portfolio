import { initDepth } from './components/Depth/depth';
import { initHeader } from './components/Header/header';
import { initHero } from './components/Hero/hero';
import { initProcessComparison } from './components/Process/process-comparison';
import { initProjectVideo } from './components/Work/project-video';

async function initPage() {
  try {
    await document.fonts.ready;
    initHeader();
    initHero();
    initDepth();
    initProjectVideo();
    initProcessComparison();
    // Apply the initial header styles before enabling its transitions.
    void document.body.offsetHeight;
  } finally {
    document.documentElement.setAttribute('data-page-ready', '');
  }
}

void initPage();
