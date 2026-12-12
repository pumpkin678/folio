window.createFolioHome = function({data, byId, escape, route, link, arrow}) {
  const {subjects, entries}=data;
  const $=sel=>document.querySelector(sel);
  const subjectName=new Map(subjects.map(s=>[s.slug,s.title]));
  const materials=entries.filter(e=>e.category==='material');
  const names={material:'材料',exercise:'习题',mistake:'错题',roadmap:'路线'};
  const number=n=>String(n).padStart(2,'0');
  // Small line studies for each discipline.
  function study(slug) {
    const {cos,sin,PI}=Math;
    const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
    const ellipse=(x,y,a,b,t=0)=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" transform="rotate(${t} ${x} ${y})"/>`;
    const dot=(x,y,r=2)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor"/>`;
    const path=d=>`<path d="${d}"/>`;
    const polygon=Array.from({length:10},(_,i)=>[50+41*cos(i*PI/5),50+41*sin(i*PI/5)]);
    let art;
    switch(slug){
      case 'algebra':
        art=polygon.map(([x,y],i)=>dot(x,y,2.4)+repeat(4,j=>path('M'+x+' '+y+'L'+polygon[(i+j+1)%10]))).join('');
        break;
      case 'operad':
        function branch(x,y,w,n){
          return dot(x,y,2.6)+(n?repeat(2,i=>{
            const a=x+(i?1:-1)*w;
            return path(`M${x} ${y}Q${x} ${y-12} ${a} ${y-24}`)+branch(a,y-24,w/2,n-1);
          }):'');
        }
        art=branch(50,87,24,3);
        break;
      case 'complex-geometry':
        return '<canvas class="study" data-model="quintic" width="480" height="480" title="Calabi–Yau 五次三维簇的实二维截面" aria-label="Calabi–Yau 五次三维簇的实二维截面"></canvas>';
      case 'symplectic-geometry':
        return '<canvas class="study" data-model="clifford" width="480" height="480" title="Clifford 环面 · 拉格朗日子流形" aria-label="Clifford 环面 · 拉格朗日子流形"></canvas>';
      default:
        art=repeat(36,i=>ellipse(50+30*cos(i*PI/18),50+16*sin(i*PI/18),12,16,i*10));
    }
    return `<svg class="study" viewBox="0 0 100 100" aria-hidden="true"><g transform="rotate(-20 50 50)">${art}</g></svg>`;
  }
  $('#totals').textContent=`${subjects.length} 门学科　·　${materials.length} 份知识材料　·　${entries.filter(e=>e.category==='exercise').length} 道习题`;
  const home=$('#home'), dialog=$('#finder'), input=$('#finder input');
  const scope=$('#finder .scope');
  let subject='', local=false;
  function update(recent,slug) {
    subject=slug;
    $('#history-link').href=route(subject||recent?.subject||subjects[0].slug,'review');
    if(subject) return;
    const start=recent||byId.get(subjects[0].primaryRoadmap);
    $('#learn').innerHTML=(recent?'回看上次已读':'开始学习')+arrow;
    $('#learn').href=link(start);
    $('#learn').title=start.title;
    $('#graph').href=route(recent?.subject??subjects[0].slug,'graph');
  }
  $('#subjects').innerHTML=subjects.map((s,i)=>`
    <a class="card" href="${route(s.slug)}">
      <span class="ordinal">Vol. ${number(i+1)}</span>${arrow}
      ${study(s.slug)}
      <div><h3>${escape(s.title)}</h3><em>${escape(s.english)}</em></div>
      <small>${materials.filter(e=>e.subject===s.slug).length} 份材料</small>
    </a>`).join('');
  window.drawFolioCovers(home);
  const layoutButtons=document.querySelectorAll('.view button');
  for (const option of layoutButtons) {
    option.onclick=()=>{
      for (const button of layoutButtons) button.setAttribute('aria-pressed', String(option===button));
      $('#subjects').classList.toggle('list',option.id==='list');
    };
  }
  function row(e) {
    return `<a class="note" href="${link(e)}"><small>${escape(subjectName.get(e.subject))}</small>
      <strong>${escape(e.title)}</strong><span>${names[e.category]}</span>${arrow}</a>`;
  }
  const selection=subjects.map(s=>byId.get(s.highlights?.[0]??s.featured)).filter(Boolean);
  $('#notes').innerHTML=selection.map(e=>`
    <a class="note" href="${link(e)}">
      <small>${escape(subjectName.get(e.subject))}</small>
      <div><strong>${escape(e.title)}</strong><p>${escape(e.summary)}</p></div>${arrow}
    </a>`).join('');
  function search() {
    const q=input.value.trim().toLowerCase();
    const terms=q.split(/\s+/);
    const matches=entries.filter(e=>(!local||e.subject===subject) &&
      terms.every(t=>e.searchText.includes(t)||subjectName.get(e.subject).includes(t)));
    if(q) matches.sort((a,b)=>Number(b.title.toLowerCase().includes(q))-Number(a.title.toLowerCase().includes(q)));
    $('#count').textContent=matches.length+' 条结果';
    $('#results').innerHTML=matches.map(row).join('')||'<p>没有匹配的笔记，试试其他关键词。</p>';
    $('#results').scrollTop=0;
    for(const button of scope.children) button.setAttribute('aria-pressed',String(local===(button.dataset.scope==='current')));
  }
  function showSearch() {
    if(dialog.open) return;
    input.value='';
    local=Boolean(subject);
    scope.hidden=!subject;
    search();
    dialog.showModal();
    input.focus();
  }
  $('#search').onclick=showSearch;
  $('#finder .input button').onclick=()=>dialog.close();
  scope.onclick=e=>{
    if(!e.target.dataset.scope)return;
    local=e.target.dataset.scope==='current';
    search();
    input.focus();
  };
  input.oninput=search;
  input.onkeydown=e=>{
    if(e.key==='Enter'&&!e.isComposing) $('#results a')?.click();
  };
  dialog.onclick=e=>{if(e.target===dialog||e.target.closest('a'))dialog.close();};
  return {home,update,study,showSearch,closeSearch:()=>dialog.close()};
};
