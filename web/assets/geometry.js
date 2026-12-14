// Parametric surfaces in object space. Project each quadrilateral after rotation.
(() => {
  const {sin, cos, PI} = Math;
  const tau = 2 * PI;
  const shapes = [
    ['波纹环面', (u,v) => {
      const r = 0.41 + 0.08*cos(3*u);
      return [(1+r*cos(v))*cos(u), (1+r*cos(v))*sin(u), r*sin(v)+0.29*sin(2*u+.3)];
    }],
    ['莫比乌斯带', (u,v) => {
      const w = (v/PI-1)*.52;
      return [(1+w*cos(u/2))*cos(u),(1+w*cos(u/2))*sin(u),w*sin(u/2)];
    }],
    ['双曲抛物面', (u,v) => {
      const x = u/PI-1, y = v/PI-1;
      return [x,y,.78*(x*x-y*y)];
    }]
  ];
  const canvas = document.querySelector('#surface');
  const ctx = canvas.getContext('2d', {willReadFrequently:true});
  const spin = document.querySelector('#spin');
  let index = 0, yaw = .5, pitch = .62, drag, frame, last = 0;
  let mesh, running = false;
  function buildMesh() {
    const rows = index===2 ? 40 : 88;
    const cols = index===1 ? 18 : 30;
    mesh = Array.from({length:rows+1},(_,i) =>
      Array.from({length:cols+1},(_,j) => shapes[index][1](tau*i/rows,tau*j/cols)));
    document.querySelector('#figureTitle').textContent = 'Fig. '+(index+1)+'　'+shapes[index][0];
  }
  function project([x,y,z]) {
    const a = x*cos(yaw)-y*sin(yaw), b = x*sin(yaw)+y*cos(yaw);
    const top = b*sin(pitch)+z*cos(pitch);
    return [a*.96+top*.28,top*.96-a*.28,z*sin(pitch)-b*cos(pitch)];
  }
  const paper = getComputedStyle(canvas).getPropertyValue('--paper').trim();
  const ink = getComputedStyle(canvas).color;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const lens = document.querySelector('.lens');
  const light = lens.getContext('2d');
  const mask = document.querySelector('.lens-gold').getContext('2d');
  const entrance = 260;
  lens.parentElement.style.setProperty('--lens-duration', entrance+'ms');
  let lightFrame, radius, entered;
  const trail = [];
  const lifetime = 165;

  function hideLens() {
    lens.classList.remove('active');
    cancelAnimationFrame(lightFrame);
    lightFrame = null;
    trail.length = 0;
  }

  function paintLight(now) {
    lightFrame = null;
    light.clearRect(0,0,lens.width,lens.height);
    light.fillStyle = '#fff';
    // Sample the path at fixed time intervals so echoes look alike at 60 and 120 Hz.
    const head = trail[trail.length-1];
    const progress = Math.min(1, Math.max(0, now-entered)/entrance);
    const size = radius * (1 - (1-progress)**2);
    let i = trail.length-1;
    for (let step=0;step<6;step++) {
      const time = Math.max(now,head.time) - step*lifetime/6;
      while (i>0 && trail[i-1].time >= time) i--;
      const b = trail[i], a = trail[i-1] || b;
      const t = b.time===a.time ? 1 : Math.min(1,(time-a.time)/(b.time-a.time));
      const x = a.x+(b.x-a.x)*t, y = a.y+(b.y-a.y)*t;
      if (Math.hypot(x-head.x,y-head.y) > 2.8*size) break;
      const weight = 1-step/6;
      light.globalAlpha = step===0 ? 1 : .72*weight;
      light.beginPath();
      light.arc(x,y,size*(.3+.7*weight),0,tau);
      light.fill();
    }
    // Tint the combined silhouette once, including the fading echoes.
    mask.globalCompositeOperation = 'copy';
    mask.drawImage(lens,0,0);
    mask.globalCompositeOperation = 'source-in';
    const tint = mask.createLinearGradient(head.x-size,head.y-size,head.x+size,head.y+size);
    tint.addColorStop(0,'#d5805a55');
    tint.addColorStop(.48,'#b74d2c60');
    tint.addColorStop(1,'#c76a4938');
    mask.fillStyle = tint;
    mask.fillRect(0,0,lens.width,lens.height);
    while (trail.length>1 && now-trail[1].time >= lifetime) trail.shift();
    if (progress<1 || trail.length>1) lightFrame = requestAnimationFrame(paintLight);
  }

  function moveLens(e) {
    if (e.pointerType !== 'mouse' || reducedMotion.matches || drag) return;
    const rect = canvas.getBoundingClientRect();
    const scale = canvas.width/rect.width;
    const x = (e.clientX-rect.left)*scale, y = (e.clientY-rect.top)*scale;
    if (!ctx.getImageData(x,y,1,1).data[3]) return hideLens();
    radius = Math.min(50,Math.max(34,innerWidth*.035))*scale;
    const time = performance.now();
    if (!trail.length) entered = time;
    trail.push({x,y,time});
    lens.classList.add('active');
    if (!lightFrame) lightFrame = requestAnimationFrame(paintLight);
  }
  reducedMotion.addEventListener('change',hideLens);
  canvas.addEventListener('pointermove', moveLens);
  canvas.addEventListener('pointerleave', hideLens);
  canvas.addEventListener('pointercancel', hideLens);
  window.addEventListener('blur', hideLens);

  function draw() {
    ctx.setTransform(2,0,0,2,600,360);
    ctx.clearRect(-300,-180,600,360);
    const points = mesh.map(row=>row.map(project));
    const scale = Math.min(141, 156/Math.max(...points.flat().map(p=>Math.abs(p[1]))));
    const faces = [];
    for (let i=1;i<points.length;i++) {
      for (let j=1;j<points[i].length;j++) {
        const p=points[i-1][j-1], q=points[i][j-1], r=points[i][j], s=points[i-1][j];
        faces.push({vertices:[p,q,r,s],depth:p[2]+q[2]+r[2]+s[2]});
      }
    }
    faces.sort((a,b)=>a.depth-b.depth);
    ctx.lineWidth = .92;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = ink;
    ctx.fillStyle = paper;
    for(const {vertices} of faces) {
      ctx.beginPath();
      for(const [x,y] of vertices) ctx.lineTo(x*scale,-y*scale);
      ctx.closePath();ctx.fill();ctx.stroke();
    }
  }
  function animate(now) {
    if (now-last>=40) {
      yaw += Math.min(80,now-last)*.00032;
      last=now;draw();
    }
    frame=requestAnimationFrame(animate);
  }
  function rotate(auto) {
    running=auto;
    cancelAnimationFrame(frame);
    spin.setAttribute('aria-pressed',String(auto));
    spin.innerHTML=auto?'Ⅱ':'<svg viewBox="0 0 24 24"><path d="M6 4 19 12 6 20Z"/></svg>';
    if(auto) frame=requestAnimationFrame(animate);
  }
  canvas.onpointerdown = e=>{
    hideLens();
    rotate(false);
    canvas.setPointerCapture(e.pointerId);
    drag=[e.clientX,e.clientY];
  };
  canvas.onlostpointercapture=()=>drag=null;
  canvas.onpointermove=e=>{
    if(!drag)return;
    yaw+=(e.clientX-drag[0])*.009;
    pitch-=(e.clientY-drag[1])*.009;
    drag=[e.clientX,e.clientY];draw();
  };
  canvas.onkeydown=e=>{
    if(!e.key.startsWith('Arrow'))return;
    e.preventDefault();hideLens();rotate(false);
    yaw+=({ArrowLeft:-.12,ArrowRight:.12}[e.key]||0);
    pitch+=({ArrowDown:-.12,ArrowUp:.12}[e.key]||0);
    draw();
  };
  function change(delta) {
    hideLens();
    index=(index+delta+shapes.length)%shapes.length;
    yaw=.5;pitch=.62;buildMesh();draw();
    if (delta && !reducedMotion.matches) {
      canvas.animate([{opacity:.4,transform:'translateY(6px)'},{opacity:1,transform:'none'}],
        {duration:420,easing:'ease-out'});
    }
  }
  document.querySelector('#prev').onclick=()=>change(-1);
  document.querySelector('#next').onclick=()=>change(1);
  spin.onclick=()=>rotate(!running);
  window.pauseFolioSurface = () => { hideLens(); rotate(false); };
  change(0);rotate(false);
})();
