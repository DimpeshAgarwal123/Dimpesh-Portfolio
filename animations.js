(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const PINK = '#ff1493', EASE = 'cubic-bezier(.16,1,.3,1)';
  const fine = matchMedia('(pointer: fine)').matches;
  const add = (tag, cls, parent = document.body) =>
    parent.appendChild(Object.assign(document.createElement(tag), { className: cls }));

  add('style', '', document.head).textContent = `
    .fx-curtain{position:fixed;inset:0;background:#000;z-index:10001;display:grid;place-items:center;
      color:${PINK};font:700 clamp(32px,7vw,80px) sans-serif}
    .fx-canvas{position:fixed;inset:0;pointer-events:none;z-index:9998;mix-blend-mode:screen}
    .fx-bar{position:fixed;top:0;left:0;height:3px;width:100%;transform-origin:left;scale:0 1;
      background:linear-gradient(90deg,${PINK},#0a9bd0);z-index:10000}
    .fx-ring{position:fixed;left:0;top:0;width:36px;height:36px;margin:-18px;border:2px solid ${PINK};
      border-radius:50%;pointer-events:none;z-index:10000;transition:scale .25s,background .25s}
    .fx-ring.big{scale:1.8;background:rgba(255,20,147,.18)}
    .fx-ch,.fx-word{display:inline-block}
    .fx-hero{animation:fx-glow 4s ease-in-out infinite;transition:transform .2s ease-out}
    @keyframes fx-glow{0%,100%{filter:drop-shadow(0 0 20px rgba(255,20,147,.35))}
      50%{filter:drop-shadow(0 0 60px rgba(120,80,255,.75))}}`;

  // Deepest element that contains the given text
  const find = t => [...document.body.querySelectorAll('*:not(script):not(style)')]
    .filter(el => el.textContent.replace(/\s+/g, ' ').includes(t)).pop();

  // Wrap each word (and optionally each letter) in a span, keeping <br> tags
  function split(el, letters) {
    const out = [];
    if (!el) return out;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(node => {
      const frag = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach(part => {
        if (!part.trim()) return frag.append(part);
        const word = add('span', 'fx-word', frag);
        if (!letters) { word.textContent = part; out.push(word); return; }
        [...part].forEach(c => { const s = add('span', 'fx-ch', word); s.textContent = c; out.push(s); });
      });
      node.replaceWith(frag);
    });
    return out;
  }

  const show = (els, from, start = 0, gap = 0, time = 1000) => els.forEach((el, i) => el && el.animate(
    [from, { opacity: 1, translate: '0 0', scale: 1, rotate: '0deg', filter: 'blur(0)' }],
    { duration: time, delay: start + i * gap, easing: EASE, fill: 'backwards' }));

  // 1. Intro curtain
  const curtain = add('div', 'fx-curtain');
  curtain.textContent = 'Portfolio.';
  curtain.animate([{ translate: '0 0' }, { translate: '0 -100%' }],
    { duration: 900, delay: 900, easing: 'cubic-bezier(.76,0,.24,1)', fill: 'forwards' })
    .onfinish = () => curtain.remove();

  // 2. Hero: letters flip in, photo zooms out of blur
  const hero = document.querySelector('img');
  const hidden = { opacity: 0, translate: '0 60px', rotate: '12deg', filter: 'blur(12px)' };
  show(split(find('Hello'), true), hidden, 1500, 35);
  show(split(find('Dimpesh'), true), hidden, 1700, 60);
  show(split(find('Creative'), true), hidden, 2100, 35);
  show(split(find('Web Developer'), true), hidden, 2300, 55);
  show([hero], { opacity: 0, scale: 1.3, filter: 'blur(25px)' }, 1400, 0, 1600);
  setTimeout(() => hero?.classList.add('fx-hero'), 3000);

  // 3. 3D tilt on photos
  if (fine) document.querySelectorAll('img').forEach(img => {
    img.style.transition = 'transform .2s ease-out';
    img.addEventListener('pointermove', e => {
      const r = img.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      img.style.transform = `perspective(800px) rotateY(${x * 18}deg) rotateX(${-y * 18}deg) scale(1.04)`;
    });
    img.addEventListener('pointerleave', () => img.style.transform = '');
  });

  // 4. Scroll reveals: the About paragraph appears word by word
  const reveal = (els, from, gap, time) => {
    if (!els.length) return;
    els.forEach(el => el.style.opacity = 0);
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      els.forEach(el => el.style.opacity = '');
      show(els, from, 0, gap, time);
      io.disconnect();
    });
    io.observe(els[0]);
  };
  document.querySelectorAll('h2, h1').forEach(h => {
    if (h.getBoundingClientRect().top > innerHeight) reveal(split(h, true), hidden, 60, 900);
  });
  reveal(split(find("I'm an aspiring")?.closest('p, div'), false),
    { opacity: 0, translate: '0 20px', filter: 'blur(8px)' }, 18, 700);
  [...document.querySelectorAll('img')].slice(1).forEach(img =>
    reveal([img], { opacity: 0, translate: '-120px 0', rotate: '-8deg' }, 0, 1200));

  // 5. Particle network, scroll bar and cursor ring
  const canvas = add('canvas', 'fx-canvas'), ctx = canvas.getContext('2d');
  const bar = add('div', 'fx-bar'), ring = fine ? add('div', 'fx-ring') : null;
  const mouse = { x: -999, y: -999 }, pos = { x: -999, y: -999 };
  const resize = () => { canvas.width = innerWidth; canvas.height = innerHeight; };
  addEventListener('resize', resize); resize();
  addEventListener('pointermove', e => {
    mouse.x = e.clientX; mouse.y = e.clientY;
    ring?.classList.toggle('big', !!e.target.closest('a, button, img'));
  });
  const dots = Array.from({ length: fine ? 70 : 30 }, () => ({
    x: Math.random() * innerWidth, y: Math.random() * innerHeight,
    vx: Math.random() - .5, vy: Math.random() - .5 }));
  const line = (a, b, max) => {
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (d > max) return;
    ctx.strokeStyle = `rgba(255,20,147,${(1 - d / max) * .35})`;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  };
  (function frame() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(255,120,200,.6)';
    dots.forEach((p, i) => {
      p.x = (p.x + p.vx * .6 + canvas.width) % canvas.width;
      p.y = (p.y + p.vy * .6 + canvas.height) % canvas.height;
      ctx.beginPath(); ctx.arc(p.x, p.y, 1.8, 0, 7); ctx.fill();
      for (let j = i + 1; j < dots.length; j++) line(p, dots[j], 120);
      line(p, mouse, 180);
    });
    pos.x += (mouse.x - pos.x) * .18; pos.y += (mouse.y - pos.y) * .18;
    if (ring) ring.style.translate = `${pos.x}px ${pos.y}px`;
    bar.style.scale = `${scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)} 1`;
    requestAnimationFrame(frame);
  })();
})();s