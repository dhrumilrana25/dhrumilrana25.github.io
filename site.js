'use strict';
const get = selector => document.querySelector(selector);
const menu = get('#menu'), nav = get('#navigation');
const mobile = matchMedia('(max-width:780px)');

function setMenu(open = false) {
  menu.hidden = !mobile.matches;
  nav.hidden = mobile.matches && !open;
  menu.setAttribute('aria-expanded', String(open));
}
setMenu();
mobile.addEventListener('change', () => setMenu());
menu.onclick = () => setMenu(nav.hidden);
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) setMenu();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && mobile.matches && !nav.hidden) {
    setMenu();
    menu.focus();
  }
});
const central = new Intl.DateTimeFormat('en-US', {timeZone:'America/Chicago',hour:'numeric',minute:'2-digit',timeZoneName:'short'});
function clock() { get('time').textContent = central.format(new Date()); }
clock();
setInterval(clock, 15000);

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const canvas = get('canvas'), poster = get('.object img'), caption = get('figcaption');
const motion = get('#motion');
function startViewer() {
  const draw = renderer(canvas);
  if (!draw) return;
  const models = [
    ['01 / Trefoil', -.34,.4,-.34,.236],
    ['02 / Infinity', .4,.27,.57,.26],
    ['03 / Rosette', .75,-.3,.4,.257]
  ];
  let id = 0, playing = !reduce.matches, visible = true, drag = null;
  let frame = 0, prev = 0, elapsed = 0, pitch = 0, yaw = 0, vx = 0, vy = 0;
  const render = () => {
    const [,x,y,z,s] = models[id];
    draw(id, x+pitch+.22*sin(elapsed*.42), y+yaw+.42*sin(elapsed*.30), z+.18*sin(elapsed*.46), s);
  };
  function tick(now) {
    frame = 0;
    if (!visible || document.hidden || canvas.hidden) return;
    const dt = Math.min((now-prev)*.001,.05);
    if (!drag && playing) {
      elapsed += dt;
      pitch += vx*dt;
      yaw += vy*dt;
      vx *= Math.exp(-dt*5);
      vy *= Math.exp(-dt*5);
    }
    prev = now;
    render();
    if (playing && !drag) schedule();
  }
  function schedule() {
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function resize() {
    const size = Math.min(1300,Math.round(get('.object').clientWidth * Math.min(2,Math.max(1.45, devicePixelRatio))));
    if (size && canvas.width !== size) canvas.width = canvas.height = size;
    render();
  }
  function play(on) {
    playing = on;
    motion.setAttribute('aria-label', on ? 'Pause motion' : 'Play motion');
    motion.querySelector('use').setAttribute('href',on ? '#pause' : '#play');
    if (!on) vx = vy = 0;
    schedule();
  }
  function change(direction) {
    id = (id+direction+models.length)%models.length;
    elapsed = pitch = yaw = vx = vy = 0;
    get('.figure-name').textContent = models[id][0];
    render();
    if (!reduce.matches && direction && canvas.animate) {
      canvas.animate([{opacity:.3,transform:'scale(.94)'},{opacity:1,transform:'scale(1)'}],{duration:370,easing:'ease-out'});
    }
  }
  resize();
  canvas.hidden = false;
  poster.hidden = true;
  caption.hidden = false;
  get('#prev').onclick = () => change(-1);
  get('#nextShape').onclick = () => change(1);
  motion.onclick = () => play(!playing);
  reduce.addEventListener('change', e => play(!e.matches));
  canvas.addEventListener('keydown', e => {
    switch (e.key) {
      case 'ArrowLeft': yaw += .17; break;
      case 'ArrowRight': yaw -= .17; break;
      case 'ArrowUp': pitch -= .17; break;
      case 'ArrowDown': pitch += .17; break;
      case 'Home': change(0); break;
      default: return;
    }
    e.preventDefault();
    vx = vy = 0;
    schedule();
  });
  canvas.onpointerdown = e => {
    if (e.button || !e.isPrimary) return;
    canvas.setPointerCapture(e.pointerId);
    vx = vy = 0;
    drag = e;
  };
  canvas.onpointermove = e => {
    if (!drag || e.pointerId !== drag.pointerId) return;
    const speed = 4/canvas.clientWidth;
    const dx = (e.clientX-drag.clientX)*speed, dy = (e.clientY-drag.clientY)*speed;
    pitch += dy;
    yaw -= dx;
    if (playing && !reduce.matches) {
      const factor = Math.min(34,700/Math.max(1,e.timeStamp-drag.timeStamp));
      vx = dy*factor;
      vy = -dx*factor;
    }
    drag = e;
    schedule();
  };
  canvas.onlostpointercapture = e => {
    if (!drag || drag.pointerId !== e.pointerId) return;
    if (e.timeStamp - drag.timeStamp > 80) vx = vy = 0;
    drag = null;
    schedule();
  };
  document.addEventListener('visibilitychange',schedule);
  new ResizeObserver(resize).observe(get('.object'));
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }).observe(canvas);
  canvas.addEventListener('webglcontextlost',fallback);
  play(playing);
}
function fallback() {
  poster.hidden = false;
  canvas.hidden = caption.hidden = true;
}
try { startViewer(); } catch { fallback(); }

