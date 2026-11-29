export function initDepth() {
  const about = document.getElementById('about');
  const aboutTitle = about?.querySelector('#about-title span');
  const depthTextures = document.querySelector('.depth-textures');
  const depthSvg = depthTextures?.querySelector<SVGSVGElement>('svg');
  const depthMotif = depthSvg?.querySelector('.depth-motif');

  if (!about || !aboutTitle || !depthTextures || !depthSvg || !depthMotif) return;

  const alignDepthToAbout = () => {
    const viewBox = depthSvg.viewBox.baseVal;
    const texture = depthTextures.getBoundingClientRect();
    const title = aboutTitle.getBoundingClientRect();
    if (!viewBox.width || !viewBox.height || !texture.width || !texture.height) return;

    // The band edge passes through this point in the motif's SVG path.
    const bandEdgeX = 220;
    const bandEdgeY = 920;
    const titleX = (title.left + title.width * 0.88 - texture.left) / texture.width;
    const titleY = (title.top + title.height * 0.55 - texture.top) / texture.height;
    const x = viewBox.x + titleX * viewBox.width - bandEdgeX;
    const y = viewBox.y + titleY * viewBox.height - bandEdgeY;
    depthMotif.setAttribute('transform', `translate(${x} ${y})`);
  };

  const observer = new ResizeObserver(alignDepthToAbout);
  observer.observe(depthTextures);
  observer.observe(about);
  observer.observe(aboutTitle);
  alignDepthToAbout();
}
