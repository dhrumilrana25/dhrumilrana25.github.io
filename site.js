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
    alt: poster.alt
  },
  {
    id: 'mcp', camera: [.53,-.65,.282,2.3],
    alt: 'Four clients route requests to the permission check at the center of the MCP server'
  },
  {
    id: 'delivery', camera: [.46,.82,.276,.15],
    alt: 'Queued envelopes move through a delivery check and turn green after confirmation'
  }
];
let scene = 0, step = 0, changeModel = () => {}, requestDraw = () => {};
const expand=get('#expand');
const heads=['Conversation memory','MCP server','Message delivery'];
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


const lab=get('.lab'), reset=get('.reset'), actions=get('.lab-actions');
const buttons=document.querySelectorAll('[data-scene]');
const simulation=replyScenario();
const modelLink=get('.readout');
const inspect=get('.inspect');
const tryLabels=['Try memory','Review a draft','Test a retry'];
function example(){
  const {revision,preferred,edited,approved,declined,status,draft,sample}=simulation.state();
  const draftNo='Draft '+String(revision).padStart(2,'0');
  if(scene===0){
    const forgotten=preferred===null, changed=preferred==='Ari';
    return {
      phase:forgotten?2:changed?1:0,
      actor:'Customer',icon:'C',
      message:forgotten?'Please forget my name.':changed?'Actually, I go by Ari.':'Call me Sam.',
      check:'Memory lookup',
      evidence:forgotten?'Name excluded from recall. The reply uses a neutral greeting.':changed?'The newer source confirms Ari. The older match for Sam is out of date.':'Sam matches the latest message in this conversation.',
      label:draftNo, result:draft,
      options:[...(!changed&&!forgotten?[['correct','Correct name']]:[]),...(!forgotten?[['forget','Forget name']]:[]),['review','Review draft']]
    };
  }
  if(scene===1){
    return {
      phase:declined?2:approved?1:0,actor:draftNo,icon:'AI',message:draft,
      check:'MCP permission check',
      evidence:declined?'The reviewer declined this draft.':approved?'The reviewer approved this exact version.':edited||revision>1?'This version needs a new review. An earlier approval cannot carry over.':'The AI can draft a reply. Only a reviewer can authorize sending it.',
      label:'Decision',result:declined?'Send blocked':approved?'Ready for delivery':'Approval required',
      options:approved?[['deliver',status==='draft'?'Simulate timeout':'View delivery'],['edit','Edit draft']]:declined?[['edit','Revise draft']]:[['approve','Approve draft'],['decline','Decline'],['edit','Edit draft']]
    };
  }
  if (!approved || status==='draft') return {
    phase:declined?2:0, actor:draftNo,icon:'AI',message:draft,check:'Before delivery',
    evidence:approved?'The approved draft is ready to enter the delivery queue.':'The worker needs approval for this draft before it can start a delivery attempt.',
    label:'Worker',result:approved?'Ready for delivery':declined?'Send blocked':'Waiting for approval',
    options:approved?[['deliver','Simulate timeout']]:[['review','Review draft']]
  };
  const confirmed=status==='confirmed', missing=status==='waiting';
  return {
    phase:confirmed?1:missing?2:0,actor:sample?'Preapproved example · Worker timeout':'Worker timeout · '+draftNo,icon:'01',message:draft,
    check:'Receipt lookup',
    evidence:confirmed?'The provider confirmed the original message. The worker skipped the retry.':missing?'Still no receipt. The worker holds this job to avoid sending a second copy.':'The connection closed before the worker got a response. The provider may have accepted this message.',
    label:'Queue',result:confirmed?'Duplicate blocked':missing?'Retry on hold':'Waiting for evidence',
    options:confirmed?[['restart','Replay case']]:missing?[['receipt','Receipt arrives']]:[['missing','No receipt'],['receipt','Receipt found']]
  };
}
function updateExample(focus=false){
  const state=example();
  step=state.phase;
  const [top,bottom]=componentNames[scene];
  callouts[0].label.textContent=top[step];
  callouts[1].label.textContent=bottom;
  if(canvas.hidden){
    const [p,y,z,t]=systems[scene].camera;
    trackParts(p,y,scene===0?-.055:0,t,z,0,0,0);
  }
  get('.model-no').textContent='0'+(scene+1)+' / 03';
  get('#system-name').textContent=heads[scene];
  modelLink.href='#'+systems[scene].id;
  modelLink.querySelector('span').textContent=tryLabels[scene];
  get('#viewer').dataset.phase=lab.dataset.phase=String(step);
  requestDraw();
  const cells=['.ticket small','.avatar','.ticket p','.trace div:first-child b','.trace div:first-child span','.trace div:last-child b','.trace div:last-child span'];
  [state.actor,state.icon,state.message,state.check,state.evidence,state.label,state.result].forEach((t,i)=>lab.querySelector(cells[i]).textContent=t);
  actions.replaceChildren(...state.options.map(([key,text],i)=>{
    const b=document.createElement('button');
    b.type='button';
    b.textContent=text;
    b.dataset.event=key;
    if(!i)b.className='step';
    return b;
  }));
  if(focus) {
    actions.firstElementChild.focus({preventScroll:true});
    if(!reduce.matches&&lab.animate)lab.querySelector('.lab-story').animate(
      [{opacity:.35,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:270,easing:'ease-out'});
  }
}
function choose(id,focus=false){
  const switched=scene!==id;
  scene=id;
  buttons.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.scene===id)));
  systems.forEach((s,i)=>{get('#about-'+s.id).hidden=i!==id});
  poster.src='assets/'+systems[id].id+'.webp';
  poster.alt=systems[id].alt;
  canvas.setAttribute('aria-label',poster.alt+'. Drag or use arrows to rotate. Home resets the view.');
  updateExample(focus);
  if(switched)changeModel();
}
function chapter(id,focus=false){
  choose(id,focus);
  history.replaceState(null,'','#'+systems[id].id);
}
reset.onclick=()=>{simulation.act('reset');chapter(0)};
actions.onclick=e=>{
  const key=e.target.closest('button')?.dataset.event;
  if(!key)return;
  if(key==='restart'){simulation.act('reset');chapter(0,true)}
  else if(key==='review'){simulation.act('review');chapter(1,true)}
  else if(key==='deliver'){simulation.act('timeout');chapter(2,true)}
  else {simulation.act(key);updateExample(true)}
};
buttons.forEach(b=>b.onclick=()=>{
  const id=+b.dataset.scene;
  if(id===2)simulation.act('sample');
  if(b.closest('.system-nav')) chapter(id);
  else {
    choose(id);
    if(systems.some(s=>location.hash==='#'+s.id))history.replaceState(null,'','#viewer');
  }
});
get('.system-nav').hidden=caption.hidden=lab.hidden=false;
function fromHash(){
  const target=document.getElementById(location.hash.slice(1));
  if(target?.matches('details'))target.open=true;
  const id=systems.findIndex(s=>'#'+s.id===location.hash);
  if(id>=0){
    if(id===2)simulation.act('sample');
    choose(id);
  }
}
choose(0);
fromHash();
window.addEventListener('hashchange',fromHash);

function startViewer() {
  const draw = renderer(canvas);
  if (!draw) return fallback();
  let playing = !reduce.matches, visible = true, drag = null;
  let frame = 0, prev = 0, elapsed = 0, pitch = 0, yaw = 0, vx = 0, vy = 0;
  let targetX=0, targetY=0, opened=0, held=0, detail=0, exploded=false;
  // Small camera movement follows the pointer. Keep a user's chosen orbit on drag.
  let lookX=0,lookY=0,aimX=0,aimY=0;
  const frameArea=get('#viewer');
  frameArea.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse' || drag || !playing || reduce.matches)return;
    const rect=frameArea.getBoundingClientRect();
    aimX=((e.clientY-rect.top)/rect.height-.5)*.17;
    aimY=(.5-(e.clientX-rect.left)/rect.width)*.29;
  });
  frameArea.addEventListener('pointerleave',()=>{aimX=aimY=0});
  let resolution=1.55, slow=0, loaded=0;
  const render = () => {
    const [x,y,s,offset] = systems[scene].camera;
    const reveal=playing && !reduce.matches ? Math.pow(Math.max(0,1-elapsed/1.08),3) : 0;
    const distance=1-.13*reveal-.14*detail;
    const tilt=x+lookX+pitch+.036*Math.sin(elapsed*.55)-.15*detail;
    const orbit=y+lookY+yaw+.195*Math.sin(elapsed*.31)-.40*reveal+.13*detail;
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
    if(playing && !drag){
      lookX=damp(lookX,aimX,4.8);
      lookY=damp(lookY,aimY,4.8);
    }
    pitch=damp(pitch,targetX,drag?42:16);
    yaw=damp(yaw,targetY,drag?42:16);
    opened=damp(opened,step===1?1:0,7);
    held=damp(held,step===2?1:0,7);
    detail=damp(detail,exploded?1:0,6);
    render();
    if(playing) schedule();
  }
  requestDraw=schedule;
  expand.hidden=false;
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
    if (!on) {
      vx=vy=aimX=aimY=0;
      if(reduce.matches)lookX=lookY=0;
    }
    get('#viewer').classList.toggle('still',!on);
    schedule();
  }
  function change() {
    aimX = aimY = lookX = lookY = elapsed = pitch = yaw = vx = vy = targetX = targetY = 0;
    opened=Number(step===1);
    held=Number(step===2);
    if (exploded) {
      exploded=false;
      expand.setAttribute('aria-pressed','false');
      expand.setAttribute('aria-label','Expand model');
      expand.title='Expand model';
    }
    detail=0;
    if (visible) {
      render();
      if(playing&&!reduce.matches && canvas.animate)
        canvas.animate([{opacity:.5,filter:'brightness(1.35)'},{opacity:1,filter:'brightness(1)'}],{duration:330,easing:'ease-out'});
    }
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
  canvas.hidden = motion.hidden = expand.hidden = get('.hint').hidden = true;
  changeModel=requestDraw=()=>{};
  updateExample();
  inspect.firstChild.textContent='Explore the diagram ';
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
