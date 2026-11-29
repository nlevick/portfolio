export function initDepth() {
  const about = document.getElementById('about');
  const aboutTitle = about?.querySelector('#about-title span');
  const depthTextures = document.querySelector('.depth-textures');
  const depthMotif = depthTextures?.querySelector('.depth-motif');

  if (!about || !aboutTitle || !depthTextures || !depthMotif) return;

  const alignDepthToAbout = () => {
    const texture = depthTextures.getBoundingClientRect();
    const title = aboutTitle.getBoundingClientRect();
    if (!texture.width || !texture.height) return;

    // The band edge passes through (220, 920) in the motif's 1440 by 1320 viewBox.
    const x =
      ((title.left + title.width * 0.88 - texture.left) / texture.width) *
        1440 -
      220;
    const y =
      ((title.top + title.height * 0.55 - texture.top) / texture.height) *
        1320 -
      920;
    depthMotif.setAttribute('transform', `translate(${x} ${y})`);
  };

  const observer = new ResizeObserver(alignDepthToAbout);
  observer.observe(depthTextures);
  observer.observe(about);
  observer.observe(aboutTitle);
  alignDepthToAbout();
}
