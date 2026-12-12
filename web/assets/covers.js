// Monochrome projections for the two geometry volumes.
(() => {
  const {cos, sin, PI, cosh, sinh, atan2, hypot, SQRT2} = Math;
  const tau = PI*2;

  // Hanson section: z^5+w^5=1 via cos²(t)+sin²(t)=1, t=u+iv.
  // Each complex 2/5 power has five branches, giving 25 patches.
  function fifth(x,y,k) {
    const radius = hypot(x,y)**.4;
    const angle = (2*atan2(y,x)+tau*k)/5;
    return [radius*cos(angle), radius*sin(angle)];
  }
  function quintic(u,v,k,l) {
    const [a,b] = fifth(cos(u)*cosh(v), -sin(u)*sinh(v), k);
    const [c,d] = fifth(sin(u)*cosh(v), cos(u)*sinh(v), l);
    const z = (b+d)/SQRT2;
    return [(a-c)/SQRT2, .5*(a+c)+z/SQRT2, .5*(a+c)-z/SQRT2];
  }

  // (e^iu, e^i(u+v))/√2 lies in S³. Stereographic projection sends
  // the constant-v Hopf circles to Villarceau circles on the torus.
  function clifford(u,v) {
    const denom = SQRT2-sin(u+v);
    const x = cos(u)/denom, y = sin(u)/denom, z = cos(u+v)/denom;
    return [x, .8*y+.6*z, .8*z-.6*y];
  }

  function draw(canvas) {
    const ctx = canvas.getContext('2d');
    const isQuintic = canvas.dataset.model==='quintic';
    const faces = [];
    function patch(m,n,point) {
      const grid = Array.from({length:m+1},(_,i)=>
        Array.from({length:n+1},(_,j)=>point(i/m,j/n)));
      for(let i=0;i<m;i++) for(let j=0;j<n;j++){
        const corners = [grid[i][j],grid[i+1][j],grid[i+1][j+1],grid[i][j+1]];
        faces.push({corners, depth:corners.reduce((sum,p)=>sum+p[2],0)});
      }
    }
    if(isQuintic){
      for(let k=0;k<5;k++) for(let l=0;l<5;l++){
        patch(6,10,(s,t)=>quintic(s*PI/2,(2*t-1)*1.15,k,l));
      }
    } else {
      patch(96,30,(s,t)=>clifford(tau*s,tau*t));
    }
    faces.sort((a,b)=>a.depth-b.depth);
    ctx.translate(240,240);
    ctx.rotate(isQuintic?-.22:-.45);
    const scale = isQuintic ? 122 : 89;
    ctx.scale(scale,scale);
    ctx.lineJoin='round';
    ctx.fillStyle='white';
    ctx.strokeStyle=getComputedStyle(canvas).color;
    ctx.lineWidth = isQuintic ? .023 : .042;
    ctx.lineCap = 'round';
    for(const {corners} of faces){
      ctx.beginPath();
      for(const [x,y] of corners)ctx.lineTo(x,y);
      ctx.closePath();
      ctx.fill();
      if(!isQuintic){
        ctx.beginPath();
        ctx.moveTo(corners[0][0],corners[0][1]);
        ctx.lineTo(corners[1][0],corners[1][1]);
        ctx.moveTo(corners[2][0],corners[2][1]);
        ctx.lineTo(corners[3][0],corners[3][1]);
      }
      ctx.stroke();
    }
  }
  window.drawFolioCovers = root => root.querySelectorAll('canvas.study').forEach(draw);
})();
