// Three interactive diagrams. Units are local to each scene, with Y up.
const {sin, cos, PI, hypot, abs, min, max} = Math;
const TAU = 2*PI;
const norm = v => {const length = hypot(...v); return v.map(x=>x/length)};
const cross = ([a,b,c],[d,e,f]) => [b*f-c*e,c*d-a*f,a*e-b*d];
const [BLUE, GLASS, ALLOY, INK, LIGHT, SIGNAL, MINT, GRID, RIB, LINE] = [0,1,2,3,4,5,6,7,8,9];

function model(scene) {
  const data=[], triangles=[];
  let group=0;
  // Each row is a ring of vertices. Neighboring rows share an index strip.
  function surface(rows,columns,material,point) {
    let start=data.length/8;
    for(let i=0;i<=rows;i++) for(let j=0;j<=columns;j++){
      data.push(...point(i,j),material,group);
      const k=start+i*(columns+1)+j;
      if(i<rows && j<columns) triangles.push(k,k+1,k+columns+1,k+columns+1,k+1,k+columns+2);
    }
  }
  function plate(x,y,z,w,d,h,r,material) {
    const b=min(h*.29,r*.52,.05);
    const steps=r>.13?9:4;
    const rings = [[0,0,-1],[1,-1,-1],[1,-.35,-.82],[1,0,-.42],[1,0,.42],[1,-.35,.82],[1,-1,1],[0,0,1]];
    surface(7,(steps+1)*4,material,(i,j)=>{
      const [size,offset,side]=rings[i],corner=Math.floor(j/(steps+1))%4;
      const a=(corner+(j%(steps+1))/steps)*PI/2, X=cos(a),Z=sin(a);
      const nx=corner===0||corner===3?1:-1,nz=corner<2?1:-1;
      const tilt=[0,0,.78,1,1,.78,0,0][i];
      const y0=side*(h/2-b)+Math.sign(side)*b*([1,1,.69,0,0,.69,1,1][i]);
      return [x+size*(nx*(w/2-r)+X*(r+b*offset)), y+y0, z+size*(nz*(d/2-r)+Z*(r+b*offset)), X*tilt,Math.sign(side)*Math.sqrt(1-tilt*tilt),Z*tilt];
    });
  }
  function sphere([x,y,z],r,material) {
    const n=r>.12?16:7;
    surface(n,2*n,material,(i,j)=>{
      const phi=PI*i/n,a=PI*j/n;
      const X=sin(phi)*cos(a),Y=cos(phi),Z=sin(phi)*sin(a);
      return [x+r*X,y+r*Y,z+r*Z,X,Y,Z];
    });
  }
  function rod(a,b,r,material) {
    const axis=norm(b.map((n,i)=>n-a[i]));
    const U=norm(cross(axis,abs(axis[1])>.97?[1,0,0]:[0,1,0])),V=cross(axis,U);
    surface(1,r>.05?16:7,material,(i,j)=>{
      const angle=j*TAU/(r>.05?16:7);
      const N=U.map((v,k)=>v*cos(angle)+V[k]*sin(angle));
      return [...N.map((v,k)=>(i?b:a)[k]+r*v),...N];
    });
  }
  const path=(p,r,m)=>p.slice(1).forEach((b,i)=>rod(p[i],b,r,m));
  // Finned chassis, inset seams and a row of indicator lights.
  function tray(y,side,h,m) {
    plate(0,y,0,side,side,h,.29,m);
    plate(0,y-h/2-.015,0,side-.09,side-.09,.043,.25,INK);
    plate(0,y+h/2+.009,0,side-.07,side-.07,.035,.27,GLASS);
    for(let i=0;i<3;i++) sphere([-side/2+.54+i*.16,y,side/2],.04,i?LIGHT:MINT);
    for(let i=0;i<7;i++) plate(-side/2,y,-side/2+.65+i*.13,.045,.052,h*.56,.018,INK);
  }

  if (scene===0) {
    // Memory: stored turns below, a candidate index in the middle, linked facts above.
    group=1;
    tray(-1.58,4.18,.42,RIB);
    plate(0,-1.31,0,3.8,3.8,.13,.23,BLUE);
    plate(0,-1.206,0,3.66,3.66,.09,.22,GRID);
    for(let i=0;i<4;i++){
      plate(0,-1.14,-1.18+i*.8,3.29,.62,.076,.12,ALLOY);
      for(let j=0;j<4;j++) plate(-1.28+j*.63,-1.093,-1.18+i*.8,.38,.09,.025,.04,BLUE);
    }
    group=2;
    tray(-.51,4.06,.24,BLUE);
    for(let i=0;i<6;i++) for(let j=0;j<6;j++)
      plate((i-2.5)*.605,-.24,(j-2.5)*.605,.55,.55,.23,.087,(i+j*3)%7===0?LIGHT:GLASS);
    group=3;
    tray(.43,4.06,.27,ALLOY);
    plate(0,.604,0,3.99,3.99,.08,.252,BLUE);
    plate(0,.661,0,3.86,3.86,.05,.23,GRID);
    const nodes=[[-1.28,1.05,1.1],[-1.43,1.62,-.45],[-.68,1.08,-1.35],[.43,1.86,-1.16],[1.39,1.12,-.46],[1.21,1.52,1.12],[.16,1.18,1.47],[-.16,1.46,.13]];
    for(const [i,j] of [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,0],[0,7],[1,7],[2,7],[3,7],[4,7],[5,7],[6,7]]) rod(nodes[i],nodes[j],.025,SIGNAL);
    nodes.forEach(([x,y,z],i)=>{
      const r=i===7?.31:i%2?.19:.132;
      plate(x,.703,z,r*1.65,r*1.65,.026,r*.78,LIGHT);
      rod([x,.7,z],[x,y,z],.014,LIGHT);
      sphere([x,y,z],r,i===7?BLUE:i%2?GLASS:ALLOY);
    });
    for(const x of [-1.69,1.69]) for(const z of [-1.69,1.69]){
      group=0;
      rod([x,-1.3,z],[x,.45,z],.021,SIGNAL);
      group=4;
      sphere([x,0,z],.066,LIGHT);
    }
  } else if(scene===1) {
    // Four clients connect to a central MCP hub. Requests travel inward to the gate.
    tray(-.48,2.62,.55,RIB);
    plate(0,-.1,0,2.42,2.42,.24,.22,ALLOY);
    for(let j=0;j<4;j++){
      const a=PI*j/2,dx=cos(a),dz=sin(a);
      const at=(r,y,p=0)=>[dx*r-dz*p,y,dz*r+dx*p];
      for(const p of [-.21,0,.21]){
        path([at(1.2,-.4,p),at(1.48,-.4,p),at(1.87,.13,p),at(2.12,.13,p)],.051,p===0?LIGHT:BLUE);
      }
      for(let k=0;k<8;k++){
        const p=(k-3.5)*.222;
        rod(at(1.12,.27,p),at(.93,.27,p),.048,ALLOY);
      }
      group=5+j;
      plate(...at(2.54,0),1.22,1.22,.33,.17,BLUE);
      plate(...at(2.54,.21),1.18,1.18,.15,.16,ALLOY);
      plate(...at(2.54,.305),1.03,1.03,.07,.12,GRID);
      sphere(at(2.54,.52),.24,GLASS);
      group=9+j;
      sphere(at(0,0),.099,MINT);
      group=0;
    }
    plate(0,.2,0,1.98,1.98,.39,.18,INK);
    plate(0,.46,0,2.02,2.02,.14,.2,GLASS);
    plate(0,.58,0,1.9,1.9,.10,.18,BLUE);
    group=13;
    // A physical lock aligned with the front of the hub.
    plate(0,1.08,0,1.32,.69,.95,.15,ALLOY);
    plate(0,1.1,.355,1.18,.055,.78,.024,BLUE);
    sphere([0,1.19,.38],.109,LIGHT);
    rod([0,1.14,.4],[0,.9,.4],.046,LIGHT);
    group=14;
    const arc=[[-.414,1.55,0]];
    for(let j=0;j<=24;j++)arc.push([-.414*cos(PI*j/24),1.88+.414*sin(PI*j/24),0]);
    arc.push([.414,1.55,0]);
    path(arc,.107,GLASS);
  } else {
    // Delivery: envelopes advance in order, through a gate, to a confirmed receipt.
    plate(0,-.85,0,6.24,2.34,.48,.26,RIB);
    plate(0,-.54,0,6.14,2.25,.17,.22,ALLOY);
    plate(0,-.426,0,5.98,2.08,.11,.17,GRID);
    for(const s of [-1,1]){
      rod([-2.87,-.315,s*.77],[2.87,-.315,s*.77],.065,GLASS);
      for(let j=0;j<18;j++)plate(-2.65+j*.31,-.85,s*1.176,.152,.036,.075,.017,j<13?LIGHT:INK);
      plate(.84,.61,s*.96,.36,.25,2.14,.11,BLUE);
      plate(.84,.58,s*1.09,.15,.04,1.67,.018,GLASS);
    }
    plate(.84,1.69,0,.41,2.19,.26,.12,BLUE);
    plate(.84,1.835,0,.265,1.69,.06,.026,MINT);
    for(let i=0;i<4;i++){
      group=15+i;
      plate(0,.35,0,.35,1.45,1.17,.14,BLUE);
      plate(0,.383,0,.385,1.33,1.03,.15,ALLOY);
      for(const s of [-1,1])path([[s*.2,.775,-.54],[s*.2,.36,0],[s*.2,.775,.54]],.034,BLUE);
    }
    group=19;
    sphere([2.2,1.38,0],.404,MINT);
    const tick=(x,y)=>[2.2+.286+.68*x-.32*y,1.563+.896*y,.27-.73*x-.30*y];
    path([tick(-.20,0),tick(-.055,-.14),tick(.205,.148)],.046,LIGHT);
  }
  if(data.length/8>65535) throw RangeError('Geometry exceeds the index buffer');
  return {vertices:new Float32Array(data),indices:new Uint16Array(triangles)};
}
const vertex = `
  attribute vec3 position, normal;
  attribute vec2 style;
  uniform vec3 angles;
  uniform float scale, clock, reveal;
  varying vec3 n, point, local;
  varying float material, energy;
  mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
  vec3 rotate(vec3 p){
    p.xz=rot(angles.y)*p.xz;
    p.yz=rot(angles.x)*p.yz;
    p.xy=rot(angles.z)*p.xy;
    return p;
  }
  void main(){
    float group=style.y;
    vec3 p=position;
    float time=clock;
    material=style.x;
    energy=1.;
    if (group>0. && group<=3.) {
      p.y+=(group-2.)*(.13*sin(time*1.5)+.32*reveal);
      energy=.5+.5*cos(6.283*(fract(time*.54)-group/3.));
    } else if(group==4.){
      p.y+=-1.2+1.66*fract(time*.54);
    } else if(group>=5. && group<=8.){
      p.y+=.08*sin(time*1.6+group);
      p.xz*=1.+.12*reveal;
    } else if(group>=9. && group<=12.){
      float k=fract(time*.6+.25*(group-9.));
      float r=mix(2.08,1.19,k);
      p.y=.13-.53*smoothstep(.24,.7,k)+position.y;
      p.xz+=rot(1.570796*(group-9.))*vec2(r,0.);
    } else if(group==14.){
      p.y+=.22*smoothstep(.25,.75,sin(time*1.8));
    } else if(group>=15. && group<19.){
      float k=fract(time*.125+(group-15.)*.25+.14);
      float size=smoothstep(0.,.10,k)*(1.-smoothstep(.9,1.,k));
      p=p*size+vec3(mix(-2.9,2.9,k),reveal*.25+.035*sin(k*12.566),0.);
      if(k>.68 && material==0.)material=6.;
    } else if(group==19.) {
      p.y+=.13*sin(time*3.14159);
    }
    point=rotate(p);
    local=position;
    n=rotate(normal);
    gl_Position=vec4(point.xy*scale, -point.z*.12,1.-point.z*.024);
  }`;
const fragment = `
  precision highp float;
  varying vec3 n, point, local;
  varying float material,energy;
  uniform float clock;
  float streak(float x,float k) {return exp(-x*x*k);}
  void main() {
    vec3 N=normalize(n);
    vec3 V=normalize(vec3(-point.xy*.024,1.));
    vec3 R=reflect(-V,N);
    float F=pow(clamp(1.-abs(dot(V,N)),0.,1.),2.5);
    float h=.5+.5*dot(N,normalize(vec3(-.55,.84,.39)));
    float sweep=R.x+.25*R.y+.125*point.x;
    float boxes=.58*streak(sweep+.56,42.)+.32*streak(sweep-.79,133.)+
      .87*streak(R.y-.67+.095*point.y,116.)+.75*streak(R.y+.45+.12*point.x,160.);
    float shine=.54*streak(sweep+.31,1420.)+.65*streak(sweep-.81,760.);
    float rim=F*.63+boxes*.76+shine;
    float wave=.5+.5*sin(local.x*1.7+local.z*2.3-clock*1.5);
    float m=material;
    vec3 blue=mix(vec3(.005,.022,.18),vec3(.045,.22,1.),smoothstep(.08,.86,h+.16*wave));
    blue+=vec3(.08,.26,.38)*wave*pow(h,3.);
    vec3 col=blue+rim*vec3(.43,.65,.84);
    if(m>.5 && m<1.5) {
      col=vec3(.018,.092,.59)+vec3(.04,.43,.56)*h;
      col+=vec3(.69,.88,1.)*(rim+.2*wave);
    }else if(m>1.5 && m<2.5){
      col=mix(vec3(.085,.118,.23),vec3(.87,.924,1.),h);
      col+=vec3(.77,.84,1.)*rim+vec3(.06,.07,.1)*wave;
    }else if(m>2.5 && m<3.5){
      col=vec3(.01,.027,.091)+vec3(.10,.17,.32)*rim;
    }else if(m>3.5 && m<4.5){
      col=mix(vec3(.5,.78,1.),vec3(.97,1.,1.),energy);
    }else if(m>4.5 && m<5.5){
      float pulse=pow(.5+.5*sin(local.x*3.+local.z*3.-clock*4.),5.);
      col=vec3(.24,.59,.99)+vec3(.88,.82,.83)*pulse+rim*.48;
    }else if(m>5.5 && m<6.5){
      col=vec3(.01,.44,.42)+vec3(.06,.47,.37)*h+rim*.89;
    }else if(m>6.5 && m<7.5){
      vec2 g=abs(fract(local.xz*3.)-.5);
      float trace=1.-smoothstep(.012,.027,min(g.x,g.y));
      float scan=streak(fract(local.x*.18-clock*.25)-.5,318.);
      float edge=smoothstep(1.32,1.9,max(abs(local.x),abs(local.z)));
      col=vec3(.02,.085,.69)+vec3(.02,.12,.27)*wave+vec3(.12,.51,.83)*(trace*.48+scan*.43+edge*.27);
      col+=rim*.26;
    }else if(m>7.5 && m<8.5){
      float rib=.5+.5*cos((local.x+local.z)*108.);
      col=mix(vec3(.006,.014,.098),blue,.32+rib*.6)+rim*vec3(.38,.51,.85)*rib;
    }
    gl_FragColor=vec4(col,1.);
  }`;

function renderer(canvas) {
  const gl=canvas.getContext('webgl',{antialias:true,alpha:true});
  if(!gl) return;
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  const angles=gl.getUniformLocation(program,'angles'),scale=gl.getUniformLocation(program,'scale');
  for(const [name,len,offset] of [['position',3,0],['normal',3,3],['style',2,6]]){
    const a=gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a,len,gl.FLOAT,false,32,offset*4);
  }
  const clock=gl.getUniformLocation(program,'clock'), revealLoc=gl.getUniformLocation(program,'reveal');
  let last=-1, count=0;
  const meshes=[];
  return function draw(id,x,y,z,time,zoom,reveal=0){
    if(id!==last){
      const {vertices,indices}=meshes[id] ??= model(id);
      gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
      count=indices.length;
      last=id;
    }
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform3f(angles,x,y,z);
    gl.uniform1f(scale,zoom);
    gl.uniform1f(clock,time);
    gl.uniform1f(revealLoc,reveal);
    gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0);
  };
}
