'use strict';
/* The two independent citation clusters are laid out for the classroom screen.
   Every node is backed by a paper or an observed E step. No inferred edges. */
function createCitationAtlas({supplementLink=()=>'',data,ranked,entry,names,kinds,hero,after,quoted,esc,link,go,pick,plink,saveRows,labels,last,versionName}) {
 const paper=data.bydoc, controller=new AbortController(),opts={signal:controller.signal};
 const hubs={maps:data.selected.find(x=>x.work==='W4392616472'),survey:data.selected.find(x=>x.work==='W3049491733')};
 const group=p=>p.core.U?'use':Object.keys(p.core).length?'core':Object.keys(p.more).length?'intro':'pending';
 const gained=p=>Object.keys(p.core).length&&!Object.keys(last(p.modes.E).claims).length;
 const groups={all:'全部',maps:'MAPS',survey:'领域适应综述',use:'实验采用',core:'其他核心判断',intro:'介绍或转述',pending:'暂缓判断',recovered:'复查补回'};
 const subset=g=>ranked.filter(p=>g==='all'||g===p.target||group(p)===g||g==='recovered'&&gained(p));
 const uses={M251011919:'生成训练材料',M250709259:'评测基线',M250304554:'低资源对照'};
 const short={
  M251011919:'推理训练',M250304554:'CompTra',M250709259:'幽默翻译',M250401919:'机器翻译综述',M250914008:'Hala',M251006240:'简称冲突',
  M240913949:'Mufu',M241204205:'翻译对话',M250217882:'科学论文翻译',M250511665:'多语提示',M250523548:'真实场景翻译',M250608403:'TACTIC',M260409890:'推理错误',
  S210406951:'综述沿革',S221110412:'视频域适应',S221117046:'少样本分类',S241002631:'多领域翻译',S260109982:'上下文与迁移',Sccadb1e98f:'生物医学检索',
  M240409043:'概率采样',M240511804:'多智能体翻译',M240616135:'跨语言能力',M241008143:'DelTA',M241011857:'LLMBridge',M241022284:'提示注入',M241100056:'否定句生成',M241116809:'区块链与模型',M241211026:'SceneLLM',M250310351:'翻译新趋势',M250412140:'文档翻译',M250515817:'思维混合',M250609473:'多模态学习',M250615980:'手语生成',M250707414:'GNN-CNN',M251013255:'层级频率探针',M251108325:'AgentPRM',M251110119:'智能基础模型',M260103034:'NorwAI',M260221224:'推测解码',M260531452:'翻译分析',M260629727:'DeepTrans',M260820388:'意图翻译',M260938660:'字幕翻译',M3e59dd9d4f:'SCIR-MT'
 };
 const note={
  M251011919:'作者用 MAPS 等五种策略生成训练材料。文中的胜负比较指向 CoTFT 和 IOFT。',
  M250304554:'CompTra 将 MAPS 列入低资源机器翻译的实验对照。结果只适用于文中这组实验。',
  M250709259:'第 7 页将 MAPS 与另一种基线并列肯定。第 8 页报告 HDM 在幽默、流畅和连贯三项自动指标上领先。',
  M250401919:'第 14 页表格认为，显式建模关键词、主题和示例有助于减少幻觉与歧义。',
  M250914008:'Hala 作者认为，检索关键词与主题、生成多份候选再筛选，有助于提升译文质量。',
  M251006240:'正文中的 MAPS 指 MAS Protocol，排除对翻译方法的采用归因。',
  S210406951:'后续综述记录了 2018 年版在 2020 年增补参考文献的沿革。'
 };
 const scope=p=>note[p.id]||(group(p)==='intro'?'正文介绍了方法或转述了已有结果，尚未确认实验采用。':p.review_status.includes('并列引文')?'多篇论文并列引用，暂时无法把这段陈述单独归给目标作品。':'正文和书目均匹配，已读片段仍不足以确定具体用途。');
 const steps=p=>p.modes.E.steps;
 const focusStep=p=>{
  const key=(p.core.U||Object.values(p.core)[0]||Object.values(p.more)[0]||[]).at(-1);
  return Math.max(0,steps(p).findIndex(s=>s.read===key));
 };
 const preferred=(p,i)=>hero[p.id+'/'+steps(p)[i].read]?.[1]||scope(p);
 const category=p=>p.core.U?'实验采用':after(p);
 const selectPage=(id,ix)=>'#graph/'+id+(ix===undefined?'':'/'+(ix+1));
 const chart={filter:'all',p:ranked[0],ix:0,detail:false,list:false,x:0,y:0,zoom:1};
 let visible=ranked,grab=null,skipClick=false;
 const page=$('#page');
 page.innerHTML=`<div id="atlas">
  <section class="mapregion" aria-label="施引关系">
   <div class="atlas-bar"><div class="pillsChoice" aria-label="按代表作切换">${['all','maps','survey'].map(g=>`<a data-scope="${g}" href="#graph${g==='all'?'':'/'+g}">${g==='survey'?'综述':groups[g]} <b>${subset(g).length}</b></a>`).join('')}</div>
   <a data-scope="recovered" id="recovered" href="#graph/recovered">复查补回 <b>${subset('recovered').length}</b></a><button id="listToggle" type="button" aria-pressed="false"></button></div>
   <div class="scope-line"><div id="numbers"></div><span id="guide"></span></div>
   <div id="mapbox"><canvas id="rays" aria-hidden="true"></canvas>
    <svg id="map" role="group" aria-label="知识图谱，选择代表作展开施引论文，选择论文查看证据"><defs>${orbitDefs()}</defs><g id="field"></g></svg>
    <div id="peek" role="tooltip" hidden></div><div id="listbox" hidden></div>
   </div>
   <div class="atlas-foot"><div id="atlasLegend" aria-label="按复核结果筛选"></div>
    <div class="pan"><button id="smaller" aria-label="缩小">−</button><button id="fit" aria-label="恢复图谱大小">100%</button><button id="bigger" aria-label="放大">＋</button></div></div>
  </section><article id="info" aria-label="当前论文与证据" aria-live="polite"></article>
 </div>`;
 const box=$('#mapbox'),svg=$('#map'),field=$('#field'),info=$('#info'),list=$('#listbox'),tip=$('#peek');
 const orbit=createOrbit();
 const keyOf=p=>short[p.id]||entry[p.id]||p.id;
 function detail(){
  const {p,ix}=chart,s=steps(p)[ix],w=p.windows[s.read],n=visible.indexOf(p);
  const authors=p.authors.slice(0,3).join('、')+(p.authors.length>3?' 等':'');
  const hasQuote=p.allow&&!!w.text;
  const flash=info.dataset.work!==p.id;
  const origin=document.activeElement?.dataset.step;
  info.dataset.work=p.id;
  info.innerHTML=`<div class="atlas-pick"><span>施引论文　${String(n+1).padStart(2,'0')} / ${visible.length}</span>${pick(p.id)}</div>
    <h2>${esc(p.title)}</h2><div class="byline">${esc(authors)}</div>
    <div class="atlas-source">${link(hubs[p.target].site,names[p.target])} <span>·</span> ${link(p.url+'#page='+p.ref,'书目 p.'+p.ref)}</div>
    <div class="atlas-conclusion"><div><strong title="${esc(after(p))}">${esc(category(p))}</strong><span>${gained(p)?'停止时暂缓 → 复查补回':'E 组 · 同窗复查'}</span></div><p class="paraphrase">${esc(scope(p))}</p>${supplementLink(p)}</div>
    <div class="jump" aria-label="已读窗口">${steps(p).map((v,i)=>`<button type="button" data-step="${i}" aria-pressed="${i===ix}" aria-label="第 ${i+1} 步，第 ${p.windows[v.read].page} 页，窗口 ${v.read}">${v.read} <em>p.${p.windows[v.read].page}</em></button>`).join('')}</div>
    <div class="atlas-fragment">${hasQuote?quoted(p,s.read):`<p class="rv-window"><b>${esc(kinds[w.kind]||'原文定位')}　·　第 ${w.page} 页</b><br>${p.modes.E.engine==='sjtu-cues'?'模型输入为句内线索。':'本篇由规则完成核查。'}${hero[p.id+'/'+s.read]&&p.id!=='S210406951'?'<span>'+esc(hero[p.id+'/'+s.read][1])+'</span>':'可从下方链接查阅原句。'}</p>`}</div>
    <div class="atlas-ref">${link(p.url+'#page='+w.page,'原文第 '+w.page+' 页')}${link(p.where||p.url,versionName(p))}${hasQuote?link(p.license,'CC BY 4.0'):''}</div>
    <div class="atlas-actions">${go(plink(p,'E',ix+1),'回放这一步 →',true)}${go('#agent/compare/'+p.id,'对照五组路径')}</div>`;
  $('#pickPaper').onchange=e=>location.hash=selectPage(e.target.value);
  if(origin!==undefined)info.querySelector('[data-step="'+ix+'"]')?.focus({preventScroll:true});
  if(flash){info.scrollTop=0;if(!paused)info.animate([{opacity:.64,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:240})}
 }
 function highlight(){
  field.querySelectorAll('[data-key]').forEach(el=>{
   const q=el.dataset.key, on=q===chart.p.id||q==='step:'+chart.ix;
   el.classList.toggle('selected',on);el.classList.toggle('marked',on);
   el.setAttribute('aria-pressed',String(on))
  });
  orbit.paint()
 }
 function center(){chart.zoom=1;chart.x=chart.y=0;updateButtons()}
 function updateButtons(){
  $('#fit').textContent=Math.round(chart.zoom*100)+'%';$('#smaller').disabled=chart.zoom<=1;
  $('#bigger').disabled=chart.zoom>=2.4;svg.classList.toggle('pannable',chart.zoom>1)
 }
 function draw(id,step,remember=false){
  const chosen=Object.hasOwn(paper,id)?paper[id]:null;
  const wasDetailed=chart.detail;
  if(!chosen)chart.filter=Object.hasOwn(groups,id)?id:'all';
  else if(!subset(chart.filter).includes(chosen))chart.filter=chosen.target;
  visible=subset(chart.filter);
  chart.detail=!!chosen;
  const old=chart.p;
  chart.p=chosen||((wasDetailed||remember)&&visible.includes(old)?old:visible[0]);
  chart.ix=steps(chart.p)[Number(step)-1]?Number(step)-1:focusStep(chart.p);
  chart.list=false;center();
  const g=chart.filter;
  page.querySelectorAll('[data-scope]').forEach(a=>{
   if(!chart.detail&&a.dataset.scope===g)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')
  });
  const items=visible.map((p,i)=>`<a class="atlas-line ${group(p)}" href="${selectPage(p.id)}"><b>${String(i+1).padStart(2,'0')}</b><span>${esc(p.title)}<small>${p.id}　·　${names[p.target]}　/　${esc(after(p))}</small></span></a>`);
  list.innerHTML=items.join('');list.scrollTop=0;
  $('#atlasLegend').innerHTML=chart.detail?`<button id="levelUp">← 返回${g==='all'?'全图':groups[g]}</button>`:
   ['use','core','intro','pending'].map(k=>`<a class="${k}" data-kind="${k}" href="#graph${g===k?'':'/'+k}" ${g===k?'aria-current="true"':''}>${k==='core'?'其他核心':k==='intro'?'介绍转述':groups[k]}</a>`).join('');
  saveRows(groups[g]+'施引关系',['序号','作品','论文编号','题名','E 组同窗复查','书目页','来源','E 组停止时','复查状态','版本','PDF SHA-256'],visible.map((p,i)=>[i+1,names[p.target],p.id,p.title,after(p),p.ref,p.url,labels(last(p.modes.E).claims),p.review_status,versionName(p),p.hash]));
  detail();view();
  if(chosen&&matchMedia('(max-width:930px)').matches&&wasDetailed!==chart.detail)box.scrollIntoView({block:'nearest',behavior:paused?'instant':'smooth'})
 }
 function view(){
  const {detail:d,list:l,p,filter:g}=chart;
  $('#listToggle').textContent=l?'返回图谱':'论文列表';
  $('#listToggle').setAttribute('aria-pressed',l);
  list.hidden=!l;svg.style.display=l?'none':'block';$('#rays').hidden=l;
  box.dataset.level=d?'paper':'all';
  $('#numbers').textContent=d&&!l?names[p.target]+'　/　'+keyOf(p)+'　/　'+steps(p).length+' 个已读窗口':
    (g==='all'?'2 篇代表作':groups[g])+'　·　'+visible.length+' 篇施引论文　·　'+visible.reduce((a,q)=>a+steps(q).length,0)+' 个已读窗口';
  $('#guide').textContent=l?'选择论文查看证据':d?'点选窗口查看原文位置':matchMedia('(hover:hover)').matches?'悬停预览　·　点选展开':'点选论文展开证据';
  $('.pan').hidden=l;
  orbit.draw();highlight()
 }
 function navigate(key){
  if(key.startsWith('step:')){
   chart.ix=Number(key.slice(5));detail();highlight();
   history.replaceState(null,'',selectPage(chart.p.id,chart.ix));
   if(innerWidth<=930)info.scrollIntoView({block:'nearest',behavior:paused?'instant':'smooth'});
   return
  }
  if(chart.detail&&key===chart.p.id){info.scrollIntoView({block:'nearest'});return}
  const href=selectPage(key);
  if(location.hash===href)draw(key);else location.hash=href
 }
 function back(){location.hash='#graph'+(chart.filter==='all'?'':'/'+chart.filter)}
 page.addEventListener('click',e=>{
  const el=e.target.closest('[data-key],[data-step],#levelUp,#listToggle,#bigger,#smaller,#fit');
  if(skipClick&&svg.contains(e.target)){skipClick=false;return}
  if(!el)return;
  if(el.dataset.key){navigate(el.dataset.key);return}
  if(el.dataset.step!==undefined){
   if(!chart.detail){location.hash=selectPage(chart.p.id,Number(el.dataset.step));return}
   navigate('step:'+el.dataset.step);return
  }
  if(el.id==='levelUp')back();
  if(el.id==='listToggle'){chart.list=!chart.list;center();view()}
  if(el.id==='fit'){center();orbit.camera()}
  if(el.id==='bigger'||el.id==='smaller')zoomAt(el.id==='bigger'?.25:-.25)
 },opts);
 svg.addEventListener('keydown',e=>{
  if(e.key==='Enter'||e.key===' '){const el=e.target.closest('[data-key]');if(el){e.preventDefault();navigate(el.dataset.key)}}
 },opts);
 document.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||quick.open||nav.classList.contains('open')||e.target.matches('select,input'))return;
  if(chart.list){chart.list=false;view()}else if(chart.detail)back()
 },opts);
 function clamp(){
  chart.x=Math.min(0,Math.max(chart.x,orbit.w*(1-chart.zoom)));
  chart.y=Math.min(0,Math.max(chart.y,orbit.h*(1-chart.zoom)))
 }
 function zoomAt(by,x=orbit.w/2,y=orbit.h/2){
  const z=Math.min(2.4,Math.max(1,chart.zoom+by)),f=z/chart.zoom;
  chart.x=x+(chart.x-x)*f;chart.y=y+(chart.y-y)*f;chart.zoom=z;
  clamp();orbit.dismiss();orbit.camera(true);updateButtons()
 }
 function coords(e){
  const v=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
  return [v.x,v.y]
 }
 svg.addEventListener('wheel',e=>{
  if(!e.ctrlKey&&!e.shiftKey)return;
  e.preventDefault();zoomAt(e.deltaY<0?.18:-.18,...coords(e))
 },{...opts,passive:false});
 svg.addEventListener('pointerdown',e=>{
  skipClick=false;if(chart.zoom<=1||e.button!==0)return;
  grab={pt:coords(e),x:chart.x,y:chart.y,id:e.pointerId}
 },opts);
 svg.addEventListener('pointermove',e=>{
  if(!grab||e.pointerId!==grab.id)return;
  const [x,y]=coords(e),dx=x-grab.pt[0],dy=y-grab.pt[1];
  if(!skipClick&&Math.hypot(dx,dy)<5)return;
  svg.setPointerCapture(e.pointerId);skipClick=true;orbit.dismiss();chart.x=grab.x+dx;chart.y=grab.y+dy;clamp();orbit.camera()
 },opts);
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])svg.addEventListener(ev,()=>{grab=null},opts);
 document.addEventListener('atlas-motion',orbit.sync,opts);
 return {draw,destroy(){controller.abort();orbit.destroy()}};



 // Positions are keyed by evidence class, never by impact or citation count.
 function topology(small) {
  const points=[],links=[],solo=new Set(visible.map(x=>x.target)).size===1;
  const point=(key,x,y,scale,hub,type,label,contents,parent,extra='')=>{
   points.push({key,x,y,scale,hub,type,parent,svg:`<g class="star ${type} ${hub} ${extra}" data-key="${key}" tabindex="0" role="button" aria-label="${esc(label)}">${contents}</g>`})
  };
  const linkTo=(from,to,hub,bend,alpha=1)=>links.push({from,to,hub,bend,index:links.length+1,base:alpha});
  const hub=(h,x,y,s)=>{
   const m=h==='maps';
   point(h,x,y,s,h,'hub',names[h]+'，查看施引论文',`<circle r="65" class="shell"/><circle r="58" class="track"/><circle r="51" class="pulse"/>
    <circle class="sphere" r="46" fill="url(#sea${m?0:1})"/><path class="shine" d="M-35 -19 Q-6 -53 29 -25"/>
    <text y="-1">${m?'MAPS':'领域适应'}</text><text class="mapyear" y="22">${hubs[h].year}</text>`)
  };
  const dot=(p,x,y,label,bend=.19)=>{
   const h=p.target,cat=group(p),r=chart.detail?31:cat==='use'?16:cat==='core'?12:cat==='intro'||label?10:7;
   const tone=cat==='use'?2:cat==='core'?3:cat==='pending'?4:0;
   const scale=chart.detail?1:small?(label?1.09:1.19):1;
   const title=keyOf(p),target=chart.detail&&small;
   const pos=target?'x="74" y="6"':`x="0" y="${chart.detail?83:r+23}"`;
   point(p.id,x,y,scale,h,'paper',p.title+'，'+after(p),`<circle class="hit" r="${chart.detail?56:small?23:21}" fill="transparent"/>
    <circle class="halo" r="${chart.detail?51:r+11}"/><circle class="trace" r="${chart.detail?41:r+6}"/>
    <circle r="${r}" class="disc" fill="url(#lit${tone})"/>
    ${label||chart.detail?`<text class="paper-name" ${pos}>${esc(title)}</text>`:''}
    ${!chart.detail&&label&&cat==='use'?' <text class="edgeid" y="60">'+uses[p.id]+'</text>':''}
    ${!chart.detail&&gained(p)?'<circle class="rv-orbit" r="23"/>':''}`,h,'dot '+cat+(label?'':' distant'));
   linkTo(p.id,h,h,bend,cat==='pending'&&!label?.31:cat==='intro'?.72:1)
  };
  if(chart.detail){
   const p=chart.p,h=p.target,n=steps(p).length;
   hub(h,...(small?[300,119,1.13]:[162,315,1.28]));
   dot(p,...(small?[199,329,true,.19]:[480,315,true,.16]));
   steps(p).forEach((s,i)=>{
    const k=s.read,w=p.windows[k],v=i-(n-1)/2;
    const x=small?129:750-45*Math.abs(v),y=small?605+v*136:315+v*195;
    const title=hero[p.id+'/'+k]?.[0] ? ({
     'M251011919/01':'策略并列','M251011919/02':'确认书目','M251011919/05':'实验名单',
     'M250709259/01':'核对编号','M250709259/02':'基线名单','M250709259/08':'比较三项指标',
     'M250304554/01':'介绍方法','M250304554/02':'对照名单','M250304554/N02':'比较结果',
     'S210406951/01':'版本沿革','M250401919/01':'策略评价','M250401919/02':'三步流程','M250914008/01':'策略评价','M251006240/01':'同名协议'
    }[p.id+'/'+k]||kinds[w.kind]):kinds[w.kind]||'原文位置';
    const label=title+'　·　第 '+w.page+' 页';
    point('step:'+i,x,y,small?1.25:1,h,'pin',label+'，窗口 '+k,`<circle class="trace" r="32"/><circle r="23" class="port"/><circle r="9" class="point"/>
      <g class="locator"><rect x="24" y="-44" width="211" height="88" fill="transparent"/>
      <text x="48" y="-5" class="spot-code">${esc(k)}<tspan dx="14">第 ${w.page} 页</tspan></text><text x="48" y="25" class="spot-topic">${title}</text></g>`,p.id);
    linkTo('step:'+i,p.id,h,small?.24+.12*i:.16*v-.06)
   });
   return {points,links}
  }
  const orbiting=(q,cx,cy,rx,ry,offset=-Math.PI/2)=>q.forEach((p,i)=>{
   const a=offset+Math.PI*2*i/q.length;
   dot(p,cx+rx*Math.cos(a),cy+ry*Math.sin(a),true,.18)
  });
  const maps=visible.filter(p=>p.target==='maps'),surveys=visible.filter(p=>p.target==='survey');
  if(chart.filter==='recovered'){
   hub('survey',...(small?[300,116,1.13]:[246,192,1.27]));
   dot(surveys[0],...(small?[300,282,true]:[246,422,true]));
   hub('maps',...(small?[300,510,1.13]:[796,192,1.27]));
   dot(maps[0],...(small?[300,675,true]:[796,422,true]));
   return {points,links}
  }
  if(solo&&visible.length<=8){
   const [x,y]=small?[300,396]:[530,307];
   hub(visible[0].target,x,y,1.36);orbiting(visible,x,y,small?208:353,small?309:231);return {points,links}
  }
  if(surveys.length){
   hub('survey',...(small?[298,138,1.01]:[174,301,1.04]));
   const pts=small?[[83,74],[491,91],[113,226],[456,241],[290,251],[294,31]]:
    [[115,113],[275,168],[62,323],[296,388],[202,529],[68,460]];
   surveys.forEach((p,i)=>dot(p,...pts[i],!small||i===0||i===2||i===3,.21))
  }
  if(!maps.length)return {points,links};
  const [cx,cy]=small?(solo?[300,397]:[300,557]):(solo?[530,309]:[711,315]);
  hub('maps',cx,cy,solo?1.29:small?1.02:1.18);
  const featured=chart.filter==='pending'?maps.slice(0,13):maps.filter(p=>group(p)!=='pending');
  const others=maps.filter(p=>!featured.includes(p));
  // Three adoption cases occupy the inner foreground. Preserve breathing room
  // for the smaller papers even if the phone moves to portrait orientation.
  const slots=small?
   [[-143,-94],[150,-104],[-5,115],[-184,57],[187,58],[8,-148],[-192,-179],[200,-192],[-201,164],[213,161],[-82,206],[98,206],[-118,-207]]:
   [[-181,-91],[178,-104],[72,123],[-52,-205],[221,79],[-201,124],[-262,-207],[115,-232],[291,-12],[-73,224],[206,217],[-229,236],[-293,14]];
  const sx=solo?(small?1.07:1.42):1,sy=small&&solo?1.47:1;
  featured.forEach((p,i)=>{
   const xy=slots[i]||[0,0];
   dot(p,cx+xy[0]*sx,cy+xy[1]*sy,!small||i<6,(i%3===0?-.17:.18))
  });
  // Farthest-point sampling in an elliptical band keeps small targets apart.
  const samples=[];
  for(let i=0;i<650;i++){
   const a=i*2.39996323,r=.4+.6*((i*73%239)/239);
   const x=cx+Math.cos(a)*r*(small?273:solo?500:353);
   const y=cy+Math.sin(a)*r*(small?(solo?386:265):299);
   if(x<(small?26:solo?36:376)||x>(small?574:1036)||y<(small?(solo?32:319):31)||y>(small?813:601))continue;
   samples.push([x,y])
  }
  for(const p of others){
   let best,score=-Infinity;
   for(const [x,y] of samples){
    let d=Math.hypot(x-cx,y-cy)-102;
    for(const q of points){
     const label=q.type==='paper'&&!q.svg.includes(' distant');
     const dx=Math.max(0,Math.abs(q.x-x)-(label&&y>q.y+12?49:0));
     const dy=label?Math.max(0,q.y-y,y-q.y-(q.svg.includes('edgeid')?61:44)):q.y-y;
     d=Math.min(d,Math.hypot(dx,dy)-(label?9:0))
    }
    if(d>score){score=d;best=[x,y]}
   }
   dot(p,...best,false,.13+(points.length%4)*.027)
  }
  return {points,links}
 }
 function createOrbit(){
  const surface=$('#rays'),ctx=surface.getContext('2d');
  let pts=[],links=[],lookup={},elapsed=0,prev=0,raf=0,moving=false,born=0,small=false,W,H;
  let cameraX=0,cameraY=0,zoom=1,lerp=false;
  let px=0,py=0,ax=0,ay=0,hover=null,hot='',width,height,density=1,scale;
  function fit(){
   width=box.clientWidth;height=box.clientHeight;density=Math.min(2,window.devicePixelRatio||1);
   surface.width=Math.round(width*density);surface.height=Math.round(height*density);
   scale=Math.min(width/W,height/H)
  }
  function draw(resize=false){
   dismiss();cancelAnimationFrame(raf);raf=0;
   if(chart.list)return;
   small=box.clientWidth<550;
   W=small?600:1060;H=small?846:640;
   svg.setAttribute('viewBox','0 0 '+W+' '+H);
   fit();
   ({points:pts,links}=topology(small));
   const old=lookup;lookup={};
   field.innerHTML=pts.map(n=>n.svg).join('');
   pts.forEach((n,i)=>{
    const a=old[n.key],p=a||old[n.parent];
    n.el=field.children[i];lookup[n.key]=n;
    n.u=p?p.X*zoom+cameraX:n.x;n.v=p?p.Y*zoom+cameraY:n.y;n.s=a?a.S*zoom:.36;n.enter=!a
   });
   cameraX=chart.x;cameraY=chart.y;zoom=chart.zoom;lerp=false;
   field.setAttribute('transform',`translate(${cameraX} ${cameraY}) scale(${zoom})`);
   born=performance.now();moving=!paused&&!resize;
   position(moving?0:1);sync()
  }
  function position(t){
   const mix=1-(1-t)**3;
   for(const n of pts){
    n.X=n.u+(n.x-n.u)*mix;n.Y=n.v+(n.y-n.v)*mix;n.S=n.s+(n.scale-n.s)*mix;
    n.el.setAttribute('transform',`translate(${n.X} ${n.Y}) scale(${n.S})`);
    if(n.enter)n.el.style.opacity=Math.min(1,t*2.5)
   }
   for(const v of links){
    const p=lookup[v.from],q=lookup[v.to];
    v.a=p.X;v.b=p.Y;v.x=q.X;v.y=q.Y;
    v.c=(p.X+q.X)/2+(q.Y-p.Y)*v.bend;v.d=(p.Y+q.Y)/2-(q.X-p.X)*v.bend;
    if(small&&v.from.startsWith('step:'))v.c=Math.max(6,115-Math.abs(v.b-v.y)*.18)
   }
   if(t===1)moving=false
  }
  function camera(smooth=false,ratio=1){
   lerp=smooth&&!paused;if(lerp&&ratio===1)return;
   const a=lerp?ratio:1;
   cameraX+=(chart.x-cameraX)*a;cameraY+=(chart.y-cameraY)*a;zoom+=(chart.zoom-zoom)*a;
   field.setAttribute('transform',`translate(${cameraX} ${cameraY}) scale(${zoom})`);
   if(!smooth)paint()
  }
  function paint(){
   if(chart.list||!width||!height)return;
   ctx.setTransform(density,0,0,density,0,0);
   ctx.clearRect(0,0,width,height);
   ctx.translate((width-W*scale)/2,(height-H*scale)/2);ctx.scale(scale,scale);
   ctx.globalCompositeOperation='lighter';dust(ctx,W,H,elapsed,px,py);
   ctx.translate(cameraX,cameraY);ctx.scale(zoom,zoom);
   const active=hot||(chart.detail?'step:'+chart.ix:chart.p.id);
   for(const n of pts)if(n.type==='hub'||chart.detail&&n.type==='paper')rings(ctx,n,elapsed,px,py);
   for(const v of links){
    const on=v.from===active||v.to===active;
    const fade=hover&&!on?.21:on?1:v.base;
    v.alpha=paused?fade:(v.alpha??fade)+(fade-(v.alpha??fade))*.22;
    lightCurve(ctx,v,elapsed,on,v.alpha,chart.detail)
   }
   for(const n of pts){
    const high=active===n.key,r=n.type==='hub'?118:chart.detail&&n.type==='paper'?105:high?68:n.type==='pin'?48:34;
    haze(ctx,n.X,n.Y,n.S*r,n.hub==='maps'?'34,133,255':'0,214,181',high?.63:.33)
   }
   ctx.globalCompositeOperation='source-over'
  }
  function tick(t){
   raf=0;if(paused||document.hidden||chart.list)return;
   const dt=prev?Math.min(60,Math.max(1,t-prev)):16;
   if(!moving&&!lerp&&dt<22){raf=requestAnimationFrame(tick);return}
   elapsed+=dt;prev=t;
   if(lerp){if(Math.abs(chart.zoom-zoom)<.0003)camera();else camera(true,1-Math.exp(-dt/62))}
   px+=(ax-px)*.09;py+=(ay-py)*.09;
   if(moving)position(Math.min(1,Math.max(0,(t-born)/440)));
   paint();raf=requestAnimationFrame(tick)
  }
  function sync(){
   cancelAnimationFrame(raf);raf=prev=0;
   if(chart.list||document.hidden)return;
   if(paused&&moving)position(1);
   if(paused&&lerp)camera();
   paint();if(!paused)raf=requestAnimationFrame(tick)
  }
  function dismiss(){
   if(!hover)return;
   hover.removeAttribute('aria-describedby');hover=null;hot='';tip.hidden=true;paint()
  }
  function preview(el){
   if(!el||grab||moving||lerp||chart.list||hover===el)return;
   dismiss();hover=el;hot=el.dataset.key;
   if(hubs[hot]){
    const h=hubs[hot];
    tip.innerHTML=`<div class="peek-meta">代表作　${h.year}<span>${subset(hot).length} 篇施引论文</span></div>
    <div class="peek-title">${esc(h.title)}</div><div class="peek-note">点选展开${names[hot]}的施引论文</div>`
   }else{
    const p=paper[hot]||chart.p,i=hot.startsWith('step:')?Number(hot.slice(5)):focusStep(p);
    const k=steps(p)[i].read,w=p.windows[k];
    tip.innerHTML=`<div class="peek-meta">${names[p.target]}　·　${esc(category(p))}<span>第 ${w.page} 页　${k} 窗</span></div>
    <div class="peek-title">${esc(p.title)}</div>
    ${p.allow&&w.text?quoted(p,k):''}
    <div class="peek-note">${esc(preferred(p,i))}</div>
    <div class="peek-source">${esc(p.authors[0])}${p.authors.length>1?' 等':''}　/　${p.id}</div>`
   }
   tip.hidden=false;el.setAttribute('aria-describedby','peek');
   const br=box.getBoundingClientRect(),rct=el.querySelector('circle').getBoundingClientRect();
   const dx=(rct.left+rct.width/2)-br.left,dy=(rct.top+rct.height/2)-br.top;
   const tw=tip.offsetWidth,th=tip.offsetHeight,pad=el.classList.contains('hub')?59:42;
   let left=dx<width/2?dx+pad:dx-tw-pad;
   left=Math.max(3,Math.min(width-tw-3,left));
   let top=dy-th*.42;
   if(left<dx+12&&dx-12<left+tw)top=dy>height/2?dy-th-pad:dy+pad;
   tip.style.left=left+'px';tip.style.top=Math.max(3,Math.min(height-th-4,innerHeight-br.top-th-8,Math.max(top,8-br.top)))+'px';
   if(!paused)tip.animate([{opacity:0,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:145});
   paint()
  }
  svg.addEventListener('pointermove',ev=>{
   if(ev.pointerType==='touch'||grab)return;
   const r=box.getBoundingClientRect();ax=(ev.clientX-r.left)/width-.5;ay=(ev.clientY-r.top)/height-.5;
   const el=ev.target.closest('[data-key]');if(el)preview(el);else dismiss()
  },opts);
  svg.addEventListener('pointerleave',()=>{ax=ay=0;dismiss()},opts);
  svg.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible'))preview(e.target.closest('[data-key]'))},opts);
  svg.addEventListener('focusout',dismiss,opts);
  const observer=new ResizeObserver(()=>{
   if(chart.list||!box.isConnected||!box.clientWidth)return;
   if(small!==(box.clientWidth<550)){center();draw(true);highlight()}
   else if(width!==box.clientWidth||height!==box.clientHeight){dismiss();fit();paint()}
  });
  observer.observe(box);
  document.addEventListener('visibilitychange',sync,opts);
  return {get w(){return W},get h(){return H},draw,camera,paint,sync,dismiss,destroy(){cancelAnimationFrame(raf);observer.disconnect()}}
 }


function orbitDefs(){
 return ['#27acff','#24ebc6','#31f6d1','#ffc767','#99bce7'].map((c,i)=>`
 <radialGradient id="lit${i}" cx="31%" cy="23%" r="83%">
 <stop stop-color="#ffffff"/><stop offset=".19" stop-color="#bafaff"/><stop offset=".43" stop-color="${c}"/>
 <stop offset=".82" stop-color="${['#184cc8','#037782','#01898a','#bb5d1f','#2e598a'][i]}"/><stop offset="1" stop-color="${c}"/></radialGradient>
 <radialGradient id="sea${i}" cx="40%" cy="60%" r="65%">
 <stop stop-color="${i?'#0b5458':'#103883'}"/><stop offset=".68" stop-color="${i?'#087e80':'#0f59af'}"/>
 <stop offset=".94" stop-color="${i?'#18cebe':'#2796fd'}"/><stop offset="1" stop-color="#afffff"/></radialGradient>`).join('')
}


function haze(c,x,y,r,rgb,alpha){
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,'rgba('+rgb+','+alpha+')');g.addColorStop(.42,'rgba('+rgb+','+alpha*.34+')');
 g.addColorStop(1,'rgba('+rgb+',0)');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
}
function dust(c,w,h,t,x,y){
 // Distant points move less than the nearer layer. No synthetic citations.
 const tau=t*.00012;
 c.save();c.fillStyle='#7edcfe';
 for(let i=1;i<=302;i++){
  const d=1+(i%9)/5,dx=(i*601.1%1073)/1073*w,dy=(i*i*77.7%1031)/1031*h;
  c.globalAlpha=.08+(.05+.052*Math.sin(i*1.5+tau*5))*d;
  c.beginPath();c.arc(dx+(Math.sin(tau+i)*3+9*x)*d,dy+(Math.cos(tau+i)*2+7*y)*d,d*.64,0,6.29);c.fill()
 }
 c.restore()
}
function rings(c,n,t,x,y){
 const mint=n.hub==='survey',rgb=mint?'20,219,197':'62,149,255';
 c.save();c.translate(n.X+4*x,n.Y+4*y);c.scale(n.S,n.S);
 c.lineWidth=1;
 const a=t*.00025;
 // Inclined traces circle the work. The arcs and pointers occupy distinct planes.
 for(let i=0;i<4;i++){
  const r=[77,95,136,166][i],ry=[77,90,65,55][i],tilt=[0,0,-.45,.32][i]+y*.09;
  c.beginPath();c.ellipse(0,0,r,ry,tilt,0,Math.PI*2);
  c.strokeStyle='rgba('+rgb+','+[.48,.23,.32,.19][i]+')';
  c.setLineDash(i===1?[1.4,6]:[]);c.stroke();
  const phi=(mint?-1:1)*a*(i%2?-1:1)+i*2.2;
  c.setLineDash([]);c.beginPath();c.ellipse(0,0,r,ry,tilt,phi,phi+(i===2?1.12:.5));
  c.strokeStyle='rgba('+rgb+',.75)';c.stroke();
  if(i===1||i===2){
   const u=r*Math.cos(phi),v=ry*Math.sin(phi),dx=u*Math.cos(tilt)-v*Math.sin(tilt),dy=v*Math.cos(tilt)+u*Math.sin(tilt);
   haze(c,dx,dy,10,rgb,.9);c.beginPath();c.arc(dx,dy,2.4,0,Math.PI*2);c.fillStyle='#c7ffff';c.fill()
  }
 }
 c.restore()
}
function lightCurve(c,v,t,on,alpha,drill){
 const rgb=v.hub==='maps'?'50,155,255':'18,223,187',ink='rgba('+rgb+',';
 const u=(t/(on?2600:4100+v.index%5*330)+v.index*.618+.23)%1;
 const point=z=>[(1-z)**2*v.a+2*(1-z)*z*v.c+z*z*v.x,(1-z)**2*v.b+2*(1-z)*z*v.d+z*z*v.y];
 c.save();c.globalAlpha=alpha;
 c.beginPath();c.moveTo(v.a,v.b);c.quadraticCurveTo(v.c,v.d,v.x,v.y);
 c.strokeStyle=ink+(on?'.29)':'.095)');c.lineWidth=on?9:5;c.stroke();
 c.strokeStyle=ink+(on?'.94)':'.62)');c.lineWidth=on?2.6:drill?1.85:1.24;c.stroke();
 const first=Math.max(0,u-(on?.56:.34)),tail=point(first),head=point(u);
 const g=c.createLinearGradient(...tail,...head);
 g.addColorStop(0,ink+'0)');g.addColorStop(.55,ink+'.6)');g.addColorStop(.92,ink+'.99)');g.addColorStop(1,'#ddffff');
 c.beginPath();c.moveTo(...tail);
 for(let i=1;i<=12;i++)c.lineTo(...point(first+(u-first)*i/12));
 c.strokeStyle=g;c.lineWidth=on?4:2.4;c.stroke();
 c.globalAlpha*=.17;c.lineWidth=on?13:8;c.stroke();c.globalAlpha=alpha;
 haze(c,...head,on?23:13,rgb,.92);
 c.fillStyle='#efffff';c.beginPath();c.arc(...head,on?3.8:2.2,0,6.29);c.fill();
 c.restore()
}
}
