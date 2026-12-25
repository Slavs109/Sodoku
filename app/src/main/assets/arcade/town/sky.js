// Local clock and calendar only. Town camera never replaces the native scroll gesture.
(() => {
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = new URL('sky.css', document.currentScript.src).href;
  document.head.append(css);
  const root = document.documentElement;
  const map = document.querySelector('.paper-town');
  const menu = document.getElementById('arcade-menu');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const es = document.documentElement.lang === 'es' || localStorage.getItem('puzzle-arcade-language') === 'es';
  function forecast() {
    const date = new Date(), hour = date.getHours(), season = Math.floor(((date.getMonth()+1)%12)/3);
    root.dataset.light = hour < 6 || hour >= 20 ? 'night' : hour < 8 || hour >= 17 ? 'dusk' : 'day';
    root.dataset.season = ['winter','spring','summer','autumn'][season];
    const wet = (date.getDate()+date.getMonth()+Math.floor(hour/3)) % 4 === 1;
    root.dataset.weather = wet ? season ? 'rain' : 'snow' : 'fair';
    if (map) {
      const icon = root.dataset.light === 'night' ? '☾' : '☀';
      label.textContent = (wet ? '☂' : icon)+'  '+(es ? ['Invierno','Primavera','Verano','Otoño'] : ['Winter','Spring','Summer','Autumn'])[season];
    }
  }
  const label = document.createElement('strong');
  forecast();
  setInterval(forecast, 180000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) forecast() });
  if (!map) return;
  const controls = document.createElement('div');
  controls.className = 'sky-controls';
  controls.append(label);
  for (const [step, glyph, name] of [[-1,'↑',es?'Distrito anterior':'Previous district'],[1,'↓',es?'Distrito siguiente':'Next district']]) {
    const button = document.createElement('button');
    button.type='button';
    button.setAttribute('aria-label', name);
    button.textContent = glyph;
    button.onclick = () => {
      const buildings = [...map.querySelectorAll('.paper-building')];
      if (!buildings.length) return;
      const index = buildings.indexOf(map.querySelector('[data-current]'));
      const target = buildings[(index < 0 ? step > 0 ? 0 : buildings.length-1 : index+step+buildings.length)%buildings.length];
      buildings.forEach(b=>b.removeAttribute('data-current'));
      target.dataset.current = 'true';
      target.scrollIntoView({block:'center',behavior: reduced.matches || root.classList.contains('calm') ? 'instant':'smooth'});
      target.focus({preventScroll:true});
    };
    controls.append(button);
  }
  map.before(controls);
  let pending = false;
  menu.addEventListener('scroll', () => {
    if (pending || map.hidden || reduced.matches || root.classList.contains('calm')) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      map.style.setProperty('--depth', Math.min(24,menu.scrollTop*.04)+'px');
    });
  }, {passive:true});
})();
