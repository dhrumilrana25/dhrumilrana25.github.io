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
// Highlight the section crossing the reading line below the header.
if ('IntersectionObserver' in window) {
  const sections=new Map([...nav.querySelectorAll('a')].map(a=>[get(a.hash),a]));
  const active=new IntersectionObserver(entries=>{
    for (const {target,isIntersecting} of entries) {
      if (isIntersecting) sections.get(target).setAttribute('aria-current','location');
      else sections.get(target).removeAttribute('aria-current');
    }
  },{rootMargin:'-24% 0px -75% 0px'});
  sections.forEach((_,el)=>active.observe(el));
}
const central = new Intl.DateTimeFormat('en-US', {timeZone:'America/Chicago',hour:'numeric',minute:'2-digit',timeZoneName:'short'});
function clock() { get('time').textContent = central.format(new Date()); }
clock();
setInterval(clock, 15000);

const copyEmail = get('#copy-email'), copyStatus = get('#copied');
let clearCopyStatus;
copyEmail.hidden = false;
copyEmail.onclick = async () => {
  const address = get('.email');
  try {
    await navigator.clipboard.writeText(address.textContent.trim());
    copyStatus.textContent='Email copied';
  } catch {
    const range=document.createRange(), selection=window.getSelection();
    range.selectNodeContents(address.firstChild);
    selection.removeAllRanges();
    selection.addRange(range);
    copyStatus.textContent='Email selected. Copy it from the page.';
  }
  clearTimeout(clearCopyStatus);
  clearCopyStatus=setTimeout(()=>{copyStatus.textContent=''},3000);
};

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const canvas = get('canvas'), poster = get('.object img'), caption = get('figcaption');
const motion = get('#motion');
const systems = [
  {
    id: 'memory', camera: [.435,-.70,.278,1],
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
let scene = 0, step = 0, changeModel = () => {}, requestDraw = () => {};
const expand=get('#expand');
const heads=['Conversation memory','MCP server','Message delivery'];
const cues=[
  ['Source → Match → Verify','Correction applied','Name removed from recall'],
  ['Approval required','Approved · Gate open','Declined · Gate locked'],
  ['Check for a receipt','Receipt found · Retry blocked','Receipt missing · Queue held']
];
const lab=get('.lab'), primary=get('.step'), alternate=get('.alt'), reset=get('.reset');
const buttons = document.querySelectorAll('[data-scene]');
// Attach the two annotations to the same world coordinates as the WebGL geometry.
const callouts = [...document.querySelectorAll('.leaders g')].map(group => ({
  label: group.querySelector('text'), dot: group.querySelector('circle'), line: group.querySelector('path')
}));
const componentNames=[
  [['Verified fact','Corrected fact','Recall cleared'],'Message history'],
  [['Approval gate','Approved draft','Access denied'],'AI client'],
  [['Receipt check','Retry blocked','Awaiting receipt'],'Job queue']
];
function trackParts(pitch,yaw,roll,t,zoom,reveal,held,detail) {
  const turn=(u,v,a)=>[u*Math.cos(a)-v*Math.sin(a),u*Math.sin(a)+v*Math.cos(a)];
  function point(i,x,y,z) {
    [x,z]=turn(x,z,yaw);
    [y,z]=turn(y,z,pitch);
    [x,y]=turn(x,y,roll);
    const unit=300*zoom/(1-.024*z), part=callouts[i];
    const cx=(300+unit*x).toFixed(1),cy=(300-unit*y).toFixed(1);
    if (part.x===cx && part.y===cy) return;
    part.x=cx; part.y=cy;
    part.dot.setAttribute('cx',cx);
    part.dot.setAttribute('cy',cy);
    part.line.setAttribute('d','M'+cx+' '+cy+(i?' 163 530H12':' 396 60H570'));
  }
  if (scene===0) {
    const lift=.065*Math.sin(t*1.28)+.48*reveal+.78*detail;
    point(0,0,1.94+lift-.45*(.72+lift)*held,.06);
    point(1,-1.84,-1.58-lift,.86);
  } else if (scene===1) {
    point(0,0,1.19,.38);
    point(1,-2.54*(1+.12*reveal+.105*detail),.52+.08*Math.sin(t*1.6+7),0);
  } else {
    point(0,.84,1.835,0);
    point(1,-1.46,-.315,.77);
  }
}


function updateExample(focus=false) {
  const [top,bottom]=componentNames[scene];
  callouts[0].label.textContent=top[step];
  callouts[1].label.textContent=bottom;
  if (canvas.hidden) {
    const [p,y,z,t]=systems[scene].camera;
    trackParts(p,y,scene===0?-.055:0,t,z,0,0,0);
  }
  const state=systems[scene].steps[step];
  get('.model-no').textContent='0'+(scene+1)+' / 03';
  get('#system-name').textContent=heads[scene];
  get('.readout span').textContent=cues[scene][step];
  get('#viewer').dataset.phase=String(step);
  requestDraw();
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
  if (b.closest('.system-nav') || (!mobile.matches && get('#work').getBoundingClientRect().top < innerHeight*.5)) {
    history.replaceState(null,'','#'+systems[scene].id);
  } else if (systems.some(s=>location.hash==='#'+s.id)) {
    history.replaceState(null,'','#viewer');
  }
});
get('.system-nav').hidden=caption.hidden=lab.hidden=false;
function fromHash() {
  const target=document.getElementById(location.hash.slice(1));
  if (target && target.matches('details')) target.open=true;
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
  let targetX=0, targetY=0, opened=0, held=0, detail=0, exploded=false;
  let resolution=1.55, slow=0, loaded=0;
  const render = () => {
    const [x,y,s,offset] = systems[scene].camera;
    const reveal=playing && !reduce.matches ? Math.pow(Math.max(0,1-elapsed/1.08),3) : 0;
    const distance=1-.13*reveal-.14*detail;
    const tilt=x+pitch+.036*Math.sin(elapsed*.55)-.15*detail;
    const orbit=y+yaw+.195*Math.sin(elapsed*.31)-.40*reveal+.13*detail;
    const roll=(scene===0?-.055:0)+.015*Math.sin(elapsed*.53);
    draw(scene,tilt,orbit,roll,elapsed+offset,s*distance,reveal,opened,held,detail);
    trackParts(tilt,orbit,roll,elapsed+offset,s*distance,reveal,held,detail);
  };
  function tick(now) {
    frame=0;
    if (!visible || document.hidden || canvas.hidden) return;
    const dt=Math.min(Math.max(0,now-prev)*.001,.08);
    if (!drag && playing && dt<.010) {schedule();return}
    if(!drag && playing){
      elapsed+=dt;
      targetX+=vx*dt;
      targetY+=vy*dt;
      vx*=Math.exp(-dt*7);
      vy*=Math.exp(-dt*7);
      // Downshift on persistently slow devices without reallocating every frame.
      if (dt>.034) slow++;
      if (++loaded===50 && slow>18) { resolution=1; resize(); }
    }
    prev=now;
    const damp=(a,b,k)=>!playing||reduce.matches||Math.abs(a-b)<.0001 ? b : a+(b-a)*(1-Math.exp(-k*dt));
    pitch=damp(pitch,targetX,drag?42:16);
    yaw=damp(yaw,targetY,drag?42:16);
    opened=damp(opened,step===1?1:0,7);
    held=damp(held,step===2?1:0,7);
    detail=damp(detail,exploded?1:0,6);
    render();
    if(playing) schedule();
  }
  requestDraw=schedule;
  expand.hidden=get('.readout').hidden=false;
  expand.onclick=()=>{
    exploded=!exploded;
    expand.setAttribute('aria-pressed',String(exploded));
    expand.setAttribute('aria-label',exploded?'Collapse model':'Expand model');
    expand.title=expand.getAttribute('aria-label');
    schedule();
  };
  function schedule() {
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function resize() {
    const size = Math.min(1100,Math.round(get('.object').clientWidth * Math.min(resolution,Math.max(1.22,devicePixelRatio))));
    if (size && canvas.width !== size) canvas.width = canvas.height = size;
    render();
  }
  function play(on) {
    playing = on;
    motion.setAttribute('aria-label', on ? 'Pause motion' : 'Play motion');
    motion.querySelector('use').setAttribute('href',on ? '#pause' : '#play');
    if (!on) vx = vy = 0;
    get('#viewer').classList.toggle('still',!on);
    schedule();
  }
  function change() {
    elapsed = pitch = yaw = vx = vy = targetX = targetY = 0;
    opened=Number(step===1);
    held=Number(step===2);
    if (exploded) {
      exploded=false;
      expand.setAttribute('aria-pressed','false');
      expand.setAttribute('aria-label','Expand model');
      expand.title='Expand model';
    }
    detail=0;
    if (visible) render();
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
      case 'ArrowLeft': targetY += .17; break;
      case 'ArrowRight': targetY -= .17; break;
      case 'ArrowUp': targetX -= .17; break;
      case 'ArrowDown': targetX += .17; break;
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
    const speed = 3.45/canvas.clientWidth;
    const dx = (e.clientX-drag.clientX)*speed, dy = (e.clientY-drag.clientY)*speed;
    targetX += dy;
    targetY -= dx;
    if (playing && !reduce.matches) {
      const factor = Math.min(18,390/Math.max(1,e.timeStamp-drag.timeStamp));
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
  canvas.hidden = motion.hidden = expand.hidden = get('.readout').hidden = get('.hint').hidden = true;
  changeModel=requestDraw=()=>{};
  updateExample();
  document.querySelectorAll('.inspect').forEach(a=>a.firstChild.textContent='View diagram ');
}
try { startViewer(); } catch { fallback(); }


// Reveal each project once as it comes into view.
if (!reduce.matches && 'IntersectionObserver' in window && Element.prototype.animate) {
  const once=new IntersectionObserver(entries=>{
    entries.forEach(({target,isIntersecting})=>{
      if(!isIntersecting) return;
      once.unobserve(target);
      target.classList.add('arrived');
      target.animate([{opacity:0,transform:'translateY(25px)'},{opacity:1,transform:'none'}],
        {duration:650,easing:'cubic-bezier(.16,1,.3,1)'});
    });
  },{threshold:.08});
  document.querySelectorAll('.gallery article,.timeline > li,.skills article,.measurements article,.panel .heading').forEach(el=>once.observe(el));
}
