// A closed curve swept with a fluted, rounded cross section.
// No model downloads or runtime dependencies.
const { PI, sin, cos, hypot, abs } = Math;
const tau = PI * 2;
const unit = v => v.map(x => x / hypot(...v));
const cross = ([a,b,c],[d,e,f]) => [b*f-c*e,c*d-a*f,a*e-b*d];
const sub = (u,v) => u.map((x,i) => x - v[i]);
const curves = [
  t => [sin(t) + 2*sin(2*t), cos(t) - 2*cos(2*t), -1.12*sin(3*t)],
  t => [2.7*sin(t), 1.42*sin(2*t), 1.3*cos(t)],
  t => [(2.12 + .58*cos(4*t))*cos(t), (2.12 + .58*cos(4*t))*sin(t), 1.36*sin(4*t)]
];

function sculpture(id) {
  const curve = curves[id];
  const rings = [168,128,144][id], sides = 48, steps = rings*2;
  const data = [], indices = [];
  const centers = Array.from({length:48}, (_,i) => curve(tau*i/48));
  // Round the edges without losing the broad faces that catch the softbox.
  function surface(t,a) {
    const center = curve(t);
    const tangent = unit(sub(curve(t+.001),curve(t-.001)));
    const u = unit(cross(tangent,[0,0,1])), v = cross(u,tangent);
    const angle = t * [1,1,2][id] + .52;
    const shape = x => Math.sign(x) * Math.pow(abs(x),.65);
    const w = [1.02,.91,.74][id]*shape(cos(a));
    const h = [.61,.58,.50][id]*shape(sin(a));
    return center.map((c,k) => c + (w*cos(angle)-h*sin(angle))*u[k] + (h*cos(angle)+w*sin(angle))*v[k]);
  }
  for(let i=0;i<=steps;i++){
    const t = tau*i/steps;
    for(let j=0;j<=sides;j++){
      const a=tau*j/sides;
      const pos=surface(t,a);
      const along=unit(sub(surface(t+.001,a),surface(t-.001,a)));
      const across=unit(sub(surface(t,a+.001),surface(t,a-.001)));
      const normal=unit(cross(along,across));
      let shadow = 0;
      // Approximate ambient occlusion from the other parts of the loop.
      for(const c of centers){
        const dx=c[0]-pos[0],dy=c[1]-pos[1],dz=c[2]-pos[2];
        const d2=dx*dx+dy*dy+dz*dz;
        shadow+=Math.max(0,dx*normal[0]+dy*normal[1]+dz*normal[2])/(.5+d2*d2);
      }
      data.push(...pos,...normal,...along,i/2, Math.exp(-shadow*.72));
      if(i<steps && j<sides){
        const p=i*(sides+1)+j,q=p+sides+1;
        indices.push(p,p+1,q,q,p+1,q+1);
      }
    }
  }
  return {vertices:new Float32Array(data), indices:new Uint16Array(indices)};
}

const vertex = `
  attribute vec3 position, normal, tangent;
  attribute vec2 pattern;
  uniform vec3 angles;
  uniform float scale;
  varying vec3 n, t, point;
  varying vec2 rib;
  mat2 rot(float a){ return mat2(cos(a),sin(a),-sin(a),cos(a)); }
  vec3 rotate(vec3 p){
    p.yz=rot(angles.x)*p.yz;
    p.xz=rot(angles.y)*p.xz;
    p.xy=rot(angles.z)*p.xy;
    return p;
  }
  void main(){
    n=rotate(normal);
    t=rotate(tangent);
    rib=pattern;
    point=rotate(position);
    gl_Position=vec4(point.xy*scale, -point.z*.09, 1.-point.z*.027);
  }`;
const fragment = `
  precision highp float;
  varying vec3 n, t, point;
  varying vec2 rib;
  float light(vec3 r, vec3 d,float width){
    vec3 diff=r-normalize(d);
    return exp(-dot(diff,diff)*width);
  }
  void main(){
    float x=fract(rib.x)-.5;
    float f=abs(x);
    float groove=smoothstep(.32,.49,f);
    vec3 base=normalize(n);
    vec3 N=normalize(base+normalize(t)*(x*.24+sign(x)*groove*1.55));
    vec3 eye=normalize(vec3(-point.xy*.027,1.));
    vec3 R=reflect(-eye,N);
    float fres=pow(1.-abs(dot(eye,base)),3.);
    float face=dot(N,normalize(vec3(-.45,.7,.5)));
    float lit=clamp(.45+.6*face+.118*point.z,0.,1.);
    vec3 col=mix(vec3(.006,.01,.065),vec3(.055,.135,.98),smoothstep(.04,.85,lit));
    col+=vec3(.0,.17,.11)*pow(lit,5.);
    col+=vec3(.48,.55,.69)*light(R,vec3(-.6,.9,.14),4.);
    col+=vec3(.75,.87,1.)*light(R,vec3(.54,.9,.05),15.);
    col+=vec3(.45,.63,.90)*light(R,vec3(1.,-.35,.52),14.);
    col+=vec3(.17,.25,.53)*light(R,vec3(-1.,-.5,.12),8.);
    col+=vec3(.83,.88,1.)*exp(-pow(abs(R.y-.72)*27.,2.))*.86;
    col+=vec3(.24,.54,.94)*exp(-pow(abs(R.x+.82)*47.,2.));
    col+=fres*vec3(.33,.55,.73);
    col*=1.-smoothstep(.385,.495,f)*.9;
    col+=vec3(.65,.77,.97)*exp(-pow(abs(x+.36)*25.,2.))*(lit+.18);
    col*=.18+.82*rib.y;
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
  for(const [name,len,offset] of [['position',3,0],['normal',3,3],['tangent',3,6],['pattern',2,9]]){
    const a=gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a,len,gl.FLOAT,false,44,offset*4);
  }
  let last=-1, count=0;
  const meshes=[];
  return function draw(id,x,y,z,zoom=.235){
    if(id!==last){
      const {vertices,indices}=meshes[id] ??= sculpture(id);
      gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
      count=indices.length;
      last=id;
    }
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform3f(angles,x,y,z);
    gl.uniform1f(scale,zoom);
    gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0);
  };
}
