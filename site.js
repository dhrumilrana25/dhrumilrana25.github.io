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
const systems = [
  {
    id: 'memory', camera: [.52,-.69,.271,1],
    alt: poster.alt,
    steps: [
      ['Source message','“Call me Sam.”','Memory check','The name matches the message.','Next reply','“Hi, Sam.”','Correct name','Forget name'],
      ['Newer message','“Actually, I go by Ari.”','Memory check','Ari replaces Sam for this person.','Next reply','“Hi, Ari.”','Forget name'],
      ['Newer message','“Please forget my name.”','Memory check','Neither name is available for recall.','Next reply','“Hi there.”']
    ]
  },
  {
    id: 'mcp', camera: [.53,-.65,.282,2.3],
    alt: 'Four clients route requests to the permission check at the center of the MCP server',
    steps: [
      ['Proposed action','“Your report is ready.”','Permission check','The client can draft a reply. Sending requires review.','Decision','Waiting for a person','Approve draft','Decline'],
      ['Reviewed draft','“Your report is ready.”','Permission check','Approval recorded for this draft.','Decision','Ready for delivery'],
      ['Reviewed draft','“Your report is ready.”','Permission check','The reviewer declined this draft.','Decision','Send blocked']
    ]
  },
  {
    id: 'delivery', camera: [.46,.82,.276,.15],
    alt: 'Queued envelopes move through a delivery check and turn green after confirmation',
    steps: [
      ['Message 024','The worker timed out.','Delivery check','The provider may have accepted the message.','Queue','Waiting for evidence','Check receipt','No receipt'],
      ['Message 024','The worker retries the job.','Delivery check','The provider already confirmed this message.','Queue','Duplicate blocked'],
      ['Message 024','The receipt is still missing.','Delivery check','A timeout alone cannot tell us whether it arrived.','Queue','Retry on hold','Check again']
    ]
  }
];
let scene = 0, step = 0, changeModel = () => {};
const lab=get('.lab'), primary=get('.step'), alternate=get('.alt'), reset=get('.reset');
const buttons = document.querySelectorAll('[data-scene]');
function updateExample(focus=false) {
  const state=systems[scene].steps[step];
  lab.querySelectorAll('.trace div').forEach((row,i)=>{
    row.firstChild.textContent=state[i*2];
    row.lastChild.textContent=state[i*2+1];
    if (!reduce.matches && row.animate && focus) row.animate(
      [{opacity:.25,transform:'translateY(7px)'},{opacity:1,transform:'none'}],
      {duration:300,delay:i*70,fill:'backwards',easing:'ease-out'}
    );
  });
  primary.hidden=!state[6];
  primary.textContent=state[6] || '';
  alternate.hidden=!state[7];
  alternate.textContent=state[7] || '';
  reset.hidden=!step;
  if (focus && (!lab.contains(document.activeElement) || document.activeElement.hidden))
    (primary.hidden ? reset : primary).focus({preventScroll:true});
}
function advance(next) {
  step=next;
  updateExample(true);
}
primary.onclick=()=>advance(scene===0 && step===1 ? 2 : 1);
alternate.onclick=()=>advance(2);
reset.onclick=()=>advance(0);
function choose(id) {
  scene=id;
  step=0;
  buttons.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.scene===id)));
  systems.forEach((s,i)=>{get('#about-'+s.id).hidden=i!==id});
  poster.src='assets/'+systems[id].id+'.webp';
  poster.alt=systems[id].alt;
  canvas.setAttribute('aria-label',poster.alt+'. Drag or use arrows to rotate. Home resets the view.');
  updateExample();
  changeModel();
}
buttons.forEach(b=>b.onclick=()=>{
  if (+b.dataset.scene===scene) return;
  choose(+b.dataset.scene);
  if (b.closest('.system-nav')) {
    history.replaceState(null,'','#'+systems[scene].id);
  } else if (systems.some(s=>location.hash==='#'+s.id)) {
    history.replaceState(null,'','#viewer');
  }
});
get('.system-nav').hidden=caption.hidden=lab.hidden=false;
function fromHash() {
  const id=systems.findIndex(s=>'#'+s.id===location.hash);
  if(id>=0) {
    choose(id);
    get('#work').scrollIntoView({behavior:'instant'});
  }
}
choose(0);
fromHash();
window.addEventListener('hashchange', fromHash);

function startViewer() {
  const draw = renderer(canvas);
  if (!draw) return fallback();
  let playing = !reduce.matches, visible = true, drag = null;
  let frame = 0, prev = 0, elapsed = 0, pitch = 0, yaw = 0, vx = 0, vy = 0;
  const render = () => {
    const [x,y,s,offset] = systems[scene].camera;
    const reveal=playing && !reduce.matches ? Math.pow(Math.max(0,1-elapsed/.98),3) : 0;
    draw(scene,x+pitch+.068*Math.sin(elapsed*.6),y+yaw+.235*Math.sin(elapsed*.39)-.27*reveal,
      .026*Math.sin(elapsed*.68),elapsed+offset,s*(1-.14*reveal),reveal);
  };
  function tick(now) {
    frame = 0;
    if (!visible || document.hidden || canvas.hidden) return;
    const dt = Math.min((now-prev)*.001,.05);
    if (playing && !drag && now-prev<1000/64) { schedule(); return; }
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
    const size = Math.min(1080,Math.round(get('.object').clientWidth * Math.min(2,Math.max(1.45, devicePixelRatio))));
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
  function change() {
    elapsed = pitch = yaw = vx = vy = 0;
    render();
    schedule();
  }
  changeModel=change;
  resize();
  canvas.hidden = motion.hidden = get('.hint').hidden = false;
  poster.hidden = true;
  motion.onclick = () => play(!playing);
  reduce.addEventListener('change', e => play(!e.matches));
  canvas.addEventListener('keydown', e => {
    switch (e.key) {
      case 'ArrowLeft': yaw += .17; break;
      case 'ArrowRight': yaw -= .17; break;
      case 'ArrowUp': pitch -= .17; break;
      case 'ArrowDown': pitch += .17; break;
      case 'Home': change(); break;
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
  canvas.hidden = motion.hidden = get('.hint').hidden = true;
  changeModel=()=>{};
  document.querySelectorAll('.inspect').forEach(a=>a.firstChild.textContent='View diagram ');
}
try { startViewer(); } catch { fallback(); }


// Reveal each project once as it comes into view.
if (!reduce.matches && 'IntersectionObserver' in window && Element.prototype.animate) {
  const once=new IntersectionObserver(entries=>{
    entries.forEach(({target,isIntersecting})=>{
      if(!isIntersecting) return;
      once.unobserve(target);
      target.animate([{opacity:0,transform:'translateY(25px)'},{opacity:1,transform:'none'}],
        {duration:650,easing:'cubic-bezier(.16,1,.3,1)'});
    });
  },{threshold:.08});
  document.querySelectorAll('.gallery article,.timeline li,.skills article,.panel .heading').forEach(el=>once.observe(el));
}
