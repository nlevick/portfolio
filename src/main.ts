import { watchGlows } from './components/Depth/depth';
import { initHeader } from './components/Header/header';
import { playEntrance } from './components/Hero/entrance';
import { initProcess } from './components/Process/process';
import { initClipPlayers } from './components/Work/clip-player';
import { initPanning } from './components/Work/panning';
import { initNavigation } from './navigation';
import { initWarm } from './warm';

watchGlows();
const header = initHeader();
let hero: ReturnType<typeof import('./components/Hero/hero').initHero>;
let stories: ReturnType<typeof import('./components/Work/story').initStories>;
const panning = initPanning();
const navigation =
  header &&
  initNavigation(
    header.requestSection,
    (hash, scroll) => hero?.startPassage(hash, scroll) ?? false,
    (story, card) => {
      panning?.pausePanning();
      stories?.showStory(story, card);
      hero?.resumeStars();
    }
  );
initWarm();
initClipPlayers();
initProcess();
if (navigation)
  import('./components/Work/story')
    .then(({ initStories }) => {
      stories = initStories(navigation.closeStory);
      navigation.showAddress();
    })
    .catch(navigation.showFullStories);
const heroScript = import('./components/Hero/hero').then(({ initHero }) => {
  if (header) hero = initHero(header.placeControls);
});
playEntrance(heroScript)
  .then(() => heroScript)
  .then(() => hero?.startStars());
