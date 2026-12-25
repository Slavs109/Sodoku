// Compact read-only filmstrip. Project only visible information, never replay
// moves through a live engine (which could award a second completion).
window.PuzzleMoments = (() => {
  const es = new URLSearchParams(location.search).get('lang') === 'es';
  const t = (en, sp) => es ? sp : en;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const canMove = () => !document.documentElement.classList.contains('calm') && !reduced.matches && !document.hidden;
  function pop(node, index = 0, wrong = false) {
    if (!node?.animate || !canMove() || index > 24) return;
    const frames = wrong
      ? ['translateX(0)', 'translateX(-3px)', 'translateX(3px)', 'translateX(0)']
      : ['scale(.82)', 'scale(1.06)', 'scale(1)'];
    node.getAnimations().filter(a => a.id === 'paper').forEach(a => a.cancel());
    node.animate(frames.map(transform => ({transform})), {
      duration: 180, delay: index * 9, easing: 'ease-out', id: 'paper'
    });
  }

  function replay(getFrames) {
    const launch = document.createElement('button');
    launch.id = 'replay';
    launch.textContent = t('Move history', 'Historial de jugadas');
    launch.style.cssText = 'display:block;margin:12px auto;min-height:44px';
    (document.querySelector('main') || document.body).append(launch);
    launch.onclick = () => {
      const {frames, cols, project} = getFrames();
      if (!frames.length) return;
      const dialog = document.createElement('dialog');
      dialog.style.cssText = 'width:min(94vw,480px);max-height:88vh;background:#fff7e2;color:#373327;border:2px solid #ba9357;border-radius:20px;padding:14px';
      dialog.setAttribute('aria-label', launch.textContent);
      const add = (tag, label = '') => {
        const el = document.createElement(tag);
        el.textContent = label;
        dialog.append(el);
        return el;
      };
      const caption = add('strong');
      caption.setAttribute('role','status');
      const grid = add('div');
      grid.style.cssText = 'display:grid;gap:2px;margin:12px 0;max-height:51vh;overflow:auto;grid-template-columns:repeat('+cols+',minmax(0,1fr))';
      const scrub = add('input');
      scrub.type = 'range';
      scrub.setAttribute('aria-label', launch.textContent);
      scrub.min = 0;
      scrub.max = frames.length - 1;
      scrub.value = scrub.max;
      scrub.style.cssText = 'width:100%;height:44px;accent-color:#285843';
      const back = add('button','←'), next = add('button','→'), close = add('button',t('Close','Cerrar'));
      for (const button of [back,next,close]) button.style.cssText = 'min-width:44px;min-height:44px;margin:2px';
      back.setAttribute('aria-label',t('Previous','Anterior'));
      next.setAttribute('aria-label',t('Next','Siguiente'));
      function draw() {
        const i = Number(scrub.value);
        const prev = i ? project(frames[i-1]) : null;
        caption.textContent = launch.textContent + ' · ' + i + ' / ' + scrub.max;
        back.disabled = !i;
        next.disabled = i === frames.length-1;
        const cells = project(frames[i]);
        grid.replaceChildren();
        cells.forEach((value, k) => {
          const tile = document.createElement('span');
          tile.style.cssText = 'aspect-ratio:1;display:grid;place-items:center;border-radius:3px;font-weight:800;font-size:min(17px,'+(77/cols/Math.max(1,String(value).length))+'vw);background:#e9dec4';
          tile.textContent = value;
          if (prev && value !== prev[k]) {
            tile.style.background = '#245a47';
            tile.style.color = 'white';
          }
          grid.append(tile);
        });
      }
      back.onclick = () => {scrub.stepDown();draw()};
      next.onclick = () => {scrub.stepUp();draw()};
      close.onclick = () => dialog.close();
      scrub.oninput = draw;
      dialog.onclose = () => dialog.remove();
      document.body.append(dialog);
      draw();
      dialog.showModal();
    };
  }
  return {pop, replay, canMove};
})();
