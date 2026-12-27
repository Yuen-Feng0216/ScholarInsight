/* ScholarInsight • offline evidence replay.
   All calculations are performed on the submitted trial records. No network inference. */
window.ScholarLab = (() => {
  'use strict';
  const data = window.ScholarEvidence;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[ch]));
  const $ = (q, root=document) => root.querySelector(q);
  const fmt = n => Number(n).toLocaleString('zh-CN');
  const eLink = (u, label) => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(label)} <span aria-hidden="true">↗</span></a>`;
  const routes = {replay:'决策回放',report:'调查结果',compare:'五种策略',papers:'逐篇核查',selection:'代表作筛选',validation:'验证与局限'};
  const labels = {U:'实验采用',X:'扩展',P:'正向措辞',L:'特定比较中受限',H:'综述沿革',G:'策略评价',W:'目标胜出',F:'简称冲突',D:'方法介绍',R:'结果转述'};
  const methods = ['按页顺读','纯规则选读','大模型自主选读','逐步混合','按需混合'];
  const descriptions = [
    '依照页码顺读候选，按规则整理证据。',
    '规则根据引用对象、用途和比较对象决定下一步。',
    '模型自主选择候选和主张，程序只检查读窗预算、编号与格式。',
    '每一步都询问模型，规则核对建议并决定是否改派。',
    '合引、歧义或竞争动作触发模型，其余步骤由规则处理。'
  ];
  const cases = {
    M251011919: {
      label:'推理训练', credit:'Zebaze、Bawden 与 Sagot，2025',
      story:[
        ['并列提到 MAPS，能证明用过吗？','MAPS 和另外几种提示方法一起出现。作者介绍了这些方法，还没有说明自己做了什么。','MAPS; He et al., 2024','先确认引用的是哪篇论文','按模型建议再读第 3 页。先核对作者与年份，暂不判断是否实际采用。'],
        ['确认了引用对象，还缺什么？','第二处把 MAPS 对应到 He 等人的工作。题名能与第 17 页书目对上，这一段仍在介绍方法。','MAPS (He et al., 2024)','还剩一次阅读，去实验段找依据','模型从 12 个选项里选了 C。程序打开第 7 页的 05 窗，纯规则在相同条件下会读第 2 页。'],
        ['实验用了 MAPS，谁赢了比较？','作者把 MAPS 列入五种提示策略。下一句比较的是 CoTFT 和 IOFT 两种训练方案，MAPS 用于生成训练材料。','outperforms IOFT','保留实验采用，暂缓胜负判断','系统合并第 3、7 页的证据，驳回了“MAPS 落败”这一判断。确认采用后，程序回查署名。']
      ]
    },
    M250709259:{
      label:'幽默翻译',credit:'Su 等，2025',
      story:[
        ['两个编号放在一起，作者在说谁？','第 2 页将两项工作并列引用，无法单独归因给 MAPS。书目中的 [15] 对应目标方法。','[42, 15]','规则改派到单独引用','模型建议看相邻段落。为给结果比较留出一次机会，程序先打开包含单独引文 [15] 的第 7 页。'],
        ['作者把 MAPS 列为基线','同一句还列出 DUAL-REFLECT。文中的肯定措辞共同指向这两种方法，不能只算给 MAPS。','MAPS [15]','采用已确认，改派到结果段','系统接受采用，补记共同肯定，并触发作者回查。最后一窗转到第 8 页，查清这组基线的表现。'],
        ['“所有基线”是否包括 MAPS？','第 7 页已经给出基线名单。结合第 8 页，HDM 在幽默、流畅、连贯三项自动评价中领先。','all baselines','只保留特定实验中的比较','模型只保留采用。规则把结果与名单相连，保留共同肯定和本次比较，无法外推到其他任务。']
      ]
    },
    M250304554:{
      label:'CompTra 对照',credit:'Zebaze、Sagot 与 Bawden，2025',
      story:[
        ['方法介绍能算实验采用吗？','作者解释 MAPS 如何选取译文。被介绍的工作属于 He 等人，还需要查找施引作者自己的实验。','Multi-Aspect Prompting and Selection','继续查找实验设置','程序采纳模型的选择，跳到第 6 页核对实验对照名单。'],
        ['对照名单中找到了目标方法','第 6 页列出 MAPS 等方法，同一段还说明模型设置和结果表。可以确认团队将它列入比较。','MAPS (He et al., 2024)','保留采用，继续读相邻结果句','程序打开第 6 页的 N02 窗。比较结果需要紧邻的名单来确定范围。'],
        ['比较句里的主语是 CompTra','这句话的主语是 CompTra。作者报告它在该组实验中优于所列策略，包含上一窗的 MAPS。','CompTra significantly outperforms','保留该实验中的比较方向','这篇论文属于原有样本，和推理训练论文的三位作者相同。两篇论文不能当作两个独立团队。']
      ]
    },
    S210406951:{
      label:'综述沿革',credit:'Danielle Saunders，2022 修订版',
      story:[
        ['2020 年版改变了什么？','作者回顾一篇较早的领域适应综述，说明其后续版本增补了参考文献。','extended','版本更新并不证明方法采用','原策略驳回采用，决定补读上下文。新的复核程序把版本沿革单独记录，不会回写模型动作。'],
        ['撤下采用时，是否漏掉了沿革？','相邻段落谈论的是作者自己的综述范围。它无法证明对目标方法的采用，但前一窗的版本说明仍成立。','prior work','原策略提前停下，复核保留版本沿革','系统拒绝用简称推断采用，提前停止。固定两窗复核后，依据第一窗保留版本沿革，没有新增采用。']
      ]
    }
  };
  const caseIds = Object.keys(cases);
  const defaults = () => ({study:0, paper:caseIds[0], q:'', filter:'all', eligible:false, decision:'all', poolQ:'', mark:'all', markedQ:''});
  let st=defaults(), onExport=()=>{}, current='', selected=null, focusPaper=false;
  const paper = id => data.papers.find(x=>x.id===id);
  const report = (mode,version='original',study=st.study) => data.summary.stats.find(r=>r.study===data.branches[study] && r.mode===mode && r.variant===version);
  const link = (id,n=1) => '#agent/replay/'+id+'/'+n;
  const labelList = (codes,empty='暂缓判断') => codes.length ? codes.map(k=>labels[k]).join('、') : empty;
  const target = p => p.work==='M'?'MAPS':'领域适应综述';
  const nlabel = (id,p) => id==='STOP'?'停止阅读':'第 '+p.pages[id]+' 页 · '+id+' 窗';
  const tabLink = (r,txt,active) => `<a href="${r}"${active?' aria-current="page"':''}>${esc(txt)}</a>`;
  const reading = (p,keys) => keys.map(k=>nlabel(k,p)).join(' → ');
  function toCSV(rows,what) {
    const ex=$('#export');
    ex.textContent='导出'+what+' ↓';
    ex.disabled=rows.length<2;
    ex.title=ex.disabled?'当前没有可导出的记录':'导出 '+(rows.length-1)+' 条记录';
    // Keep column labels with their cells when narrow screens stack an entire record.
    for (const t of document.querySelectorAll('#lab table:not([data-indexed])')) {
      const headings=Array.from(t.tHead.rows[0].cells,c=>c.textContent);
      for(const r of t.tBodies[0].rows) for(const cell of r.cells) cell.dataset.field=headings[cell.cellIndex];
      t.dataset.indexed='1';
    }
    onExport(rows);
  }
  function table(cols, body, cls='') {
    return `<div class="al-scroll" tabindex="0" role="region" aria-label="${esc(cols[0])}明细，可横向滚动"><table class="${cls}"><thead><tr>${cols.map(c=>'<th scope="col">'+esc(c)+'</th>').join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
  }
  const cells = l => '<tr>'+l.map(x=>'<td>'+x+'</td>').join('')+'</tr>';
  const option=(x,title,value)=>`<option value="${esc(x)}" ${x===value?'selected':''}>${esc(title)}</option>`;
  const getLine = (label,detail)=>`<div class="al-note"><b>${esc(label)}</b><div>${detail}</div></div>`;
  function identity(p){
    if(!p.identity)return '';
    const [n,name,role,source]=p.identity;
    return getLine('第 '+n+' 步触发署名回查',eLink(p.url+'#page=1','论文首页')+' 与 '+eLink(source,name+' 的公开履历')+' 相符。'+esc(role)+'。署名只能支持团队参与，不能证明个人立场。');
  }
  function stepCase(host,id,n) {
    const c=cases[id], d=data.demos[id], p=paper(id);
    const z=d.steps[n-1], [question,interpret,mark,decision,desc]=c.story[n-1], next=d.steps[n];
    const cost=d.steps.slice(0,n).reduce((a,r)=>a+r.usage.total_tokens,0);
    const isLocal=z.model.startsWith('Qwen');
    const same=z.action===z.selected;
    const who=isLocal?'本机 Qwen3-4B':'交大 DeepSeek';
    const v=z.excerpt.replace('C OTFT','CoTFT');
    const illuminated=esc(v).replace(esc(mark),'<mark>'+esc(mark)+'</mark>');
    const raw=z.raw?z.raw:{step:n,read:z.read.map(([read,page])=>({read,page})),remaining:z.remaining,menu:z.menu,model_response:z.answer};
    const issue=next?('读第 '+next.pg+' 页'+(next.pg===z.pg?'下一窗':'')):'重新回放';
    const note=z.raw?'下方保留实际输入、原答与系统提示词。正文为 CC BY 4.0 版本，界面摘录已标亮关键词、合并断开的字母。原始输入未改写。':'此版本只展示来源、短引、候选与模型回答。已读原文和完整输入可在本地实验包中核对。';
    const diff=Object.keys(z.after).filter(k=>!z.labels[k] && k!=='D' && k!=='R');
    host.innerHTML=`
      <div class="al-runline">
        <label>案例 <select id="al-case" aria-label="选择回放案例">${caseIds.map(v=>option(v,cases[v].label,id)).join('')}</select></label>
        <span>按需混合 E · 探索组回放<span class="al-desktop">　／　不调用模型</span></span>
        <div class="al-meter">已读 <b>${n}</b> / 3 窗 <i></i> ${n} 次请求 <i></i> ${fmt(cost)} Token</div>
      </div>
      <article class="al-book" aria-label="论文原文与决策">
        <section class="al-paper">
          <div class="al-kicker"><span>第 ${z.pg} 页　窗口 ${esc(z.id)}</span>${eLink(z.href,'打开原文')}</div>
          <h2 tabindex="-1" id="al-question">${esc(question)}</h2>
          <blockquote lang="en">${illuminated}${/[.!?]$/.test(v)?'':' …'}</blockquote>
          <p class="al-meaning">${esc(interpret)}</p>
          <div class="al-citation"><cite lang="en">${esc(p.t)}</cite>
          <span>${esc(c.credit)}　${eLink(p.url+'#page='+p.bib,'书目第 '+p.bib+' 页')}${d.cc?'　'+eLink('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0'):''}</span></div>
        </section>
        <section class="al-verdict" aria-label="模型与规则">
          <header><span>${who}</span><span>本步 ${fmt(z.usage.total_tokens)} Token</span></header>
          <p class="al-answer">“${esc(z.answer.why)}”</p>
          <div class="al-suggestion">模型建议　<b>${z.answer.next==='STOP'?'':'候选 '+esc(z.answer.next)+'　'}${esc(nlabel(z.selected,p))}</b></div>
          <div class="al-check"><span>${same?'核查结果':'规则改派'}</span><b>${esc(decision)}</b><p>${esc(desc)}</p></div>
          <div class="al-progress"><span>实际执行　${esc(nlabel(z.action,p))}</span>
          <a class="al-next" href="${link(id,next?n+1:1)}">${esc(issue)} <span aria-hidden="true">${next?'→':'↺'}</span></a></div>
        </section>
      </article>
      <div class="al-steps" aria-label="实际阅读路径">${d.steps.map((r,i)=>`<a href="${link(id,i+1)}" class="${i+1<n?'done':''}" ${i+1===n?'aria-current="step"':''}><b>${i+1}</b><span>第 ${r.pg} 页 <small>${esc(r.id)} 窗</small></span></a>`).join('')}</div>
      <section class="al-under">
       <div class="al-resultline">原策略判断 <strong>${esc(labelList(Object.keys(z.labels)))}</strong>
       ${diff.length?'　复核另保留 <strong>'+esc(labelList(diff))+'</strong>':''}
       <a href="#agent/compare/${id}/1">比较同一篇的五种读法 ↗</a></div>
       ${p.identity && p.identity[0]<=n ? identity(p):''}
       <details class="al-detail"><summary>${z.raw?'查看本步模型输入、候选与原答':'查看候选和模型原答字段'}<span>${Object.keys(z.menu).length} 个选项</span></summary>
        <p>${esc(note)} 这里的次数与 Token 均来自存档。网页不会调用模型。</p>
        <div class="al-json"><pre tabindex="0">${esc(JSON.stringify(raw,null,2))}</pre></div>
        <p>记录文件　11_混合智能体 / runs / cases / audit_mixed / ${id}_E.json<br>回执编号　<code>${esc(z.digest)}</code></p>
       </details>
      </section>`;
    $('#al-case').onchange=e=>{location.hash=link(e.currentTarget.value)};
    toCSV([['论文','次序','实际窗口','正文页','模型','建议窗口','执行窗口','原保留','同窗复核含描述','输入 Token','输出 Token','原文','回执编号'],...d.steps.map((r,i)=>[id,i+1,r.id,r.pg,r.model,r.selected,r.action,labelList(Object.keys(r.labels)),labelList(Object.keys(r.after)),r.usage.prompt_tokens,r.usage.completion_tokens,r.href,r.digest])],'本篇路径');
  }


  function judgeTable(study,chosen){
    const difference=[];
    for (const m of ['D','E']) {

      for(const p of data.papers){
        const [,past]=p.paths[study*5+'ABCDE'.indexOf(m)];
        const [now]=data.changes[data.branches[study]+m][p.id], tags=Object.keys(now);
        const extra=tags.filter(k=>!past.includes(k));
        if(!extra.length&&!past.some(k=>!tags.includes(k)))continue;
        const support=Array.from(new Set(extra.flatMap(k=>now[k])));
        difference.push(cells([`<a href="#agent/compare/${p.id}/${study}">${m} · ${p.id}</a>`+(p.id===chosen?'<small>当前论文</small>':''),esc(labelList(past)),esc(labelList(tags)),support.map(x=>eLink(p.url+'#page='+p.pages[x],nlabel(x,p))).join(' ＋ ')]));
      }
    }
    const deltas=['D','E'].map(m=>{const counts=['original','same'].map(v=>report(m,v,study).retained);return m+' 从 '+counts[0]+' 篇到 '+counts[1]+' 篇'}).join('，');
    return `<details class="al-detail" id="al-deltas"><summary>同一批窗口，哪些判断有变化？<span>${difference.length} 条变动</span></summary>
      <p>固定各自读过的原文、模型原答和执行顺序。按原有类别计，有判断的论文数为 ${deltas}。同一篇可能在两种模式下都改变，也可能在已有判断上新增类别。此处不计单纯介绍或转述。</p>
      ${table(['模式和论文','原判断','同窗复核','新增判断依据'],difference.join(''),'al-deltas')}
      <p>点击编号比较该论文的阅读路径。两种规则都在本批样本上开发过。补回判断不等于已验证正确，仍需独立人工核对。</p>
    </details>`;
  }

  function compare(host,id,study){
    const p=paper(id);
    st.study=study;
    const stName=study?'按许可选模型的探索组':'本机主对照';
    const rows=methods.map((m,i)=>report('ABCDE'[i]));
    const [d,e]=rows.slice(3), post=report('E','same');
    const here='#agent/compare/'+id+'/';
    const titles=['策略','阅读量','读到旧位置','用作依据','有判断','请求数','Token'];
    const nums=(r,i)=>['ABCDE'[i]+'　'+methods[i],r.read,r.old_seen,r.old_used,r.retained,r.requests,r.tokens];
    const tools=rows.map((r,i)=>{
      const [read,marks,requests,tokens,stop,engine]=p.paths[study*5+i];
      const recheck=data.changes[data.branches[study]+r.mode]?.[id];
      const same=recheck?labelList(Object.keys(recheck[0])):'未做此轮复核';
      return {mode:r.mode,how:methods[i],read,marks,requests,tokens,engine,stop,same,recheck};
    });
    host.innerHTML=`<div class="al-intro"><h2>同样限读三窗，五种策略怎么选？</h2><div class="al-switch">${tabLink(here+'0','本机主对照',!study)}${tabLink(here+'1','探索组',study)}</div></div>
      <p class="al-info">44 篇论文、136 个候选窗口，每篇最多读三窗。${study?'11 篇允许使用交大 DeepSeek，其余 33 篇仅限本机 Qwen。本组在首轮后调整了补查规则。':'三种用到模型的策略均使用本机 Qwen3-4B。按实际阅读量统计，允许提前停止。'}</p>
      <div class="al-comparison">
      ${table(titles,rows.map((r,i)=>`<tr><th scope="row"><span class="al-letter">${r.mode}</span>${methods[i]}</th><td>${r.read} 窗</td>
        <td><div class="al-slot" aria-hidden="true">${Array.from({length:5},(_,j)=>`<i class="${j<r.old_seen?'on':''}"></i>`).join('')}</div>${r.old_seen} / 5</td>
        <td>${r.old_used} / 5</td><td>${r.retained} 篇</td><td>${r.requests}</td><td>${fmt(r.tokens)}</td></tr>`).join(''),'al-numbers')}
      </div>
      <p class="al-info">只计正文阅读，未计选作和事后诊断。五个位置由早期规则在四篇论文中找到。“有判断”含简称冲突，按论文去重。${study?'两组同时改变了模型分配和查找规则，不宜把差异归给一个因素。':'C 的 20 篇判断中有 19 篇主张采用，严格规则未在已读窗口中确认这些主张。分歧需要人工核对。'}</p>
      ${getLine('按需调用的代价与结果',`E 比 D 少用 <strong>${d.requests-e.requests} 次请求、${fmt(d.tokens-e.tokens)} Token</strong>。${study?'两条路径都读到了五处历史位置。':'纯规则 B 读到的历史位置最多。'}固定 E 的原有阅读路径，逐项复核后，有判断的论文从 ${e.retained} 篇增至 ${post.retained} 篇，支持实际采用的${e.retained_use===post.retained_use?'仍为 '+post.retained_use+' 篇':'从 '+e.retained_use+' 篇增至 '+post.retained_use+' 篇'}。<a href="#agent/validation">查看引文覆盖</a>`)}
      ${judgeTable(study,id)}
      <section class="al-block">
      <div id="al-per-paper" class="al-intro"><h3>逐篇比较下一步的选择</h3><label class="al-change">选择论文 <select id="al-paper" aria-label="比较哪篇论文">${data.papers.map(z=>option(z.id,z.id+'　'+(cases[z.id]?.label ||z.t),id)).join('')}</select></label></div>
      <p class="al-info al-reference">${eLink(p.url,p.t)}　${study && cases[id]?'<a href="'+link(id)+'">回放 E 模式</a>':''}</p>
      ${table(['策略与分工','按实际顺序打开的片段','原判断与复核','请求 / Token'],tools.map((o,i)=>cells([`<b>${o.mode}　${o.how}</b><small>${descriptions[i]}</small>`,o.read.map(k=>eLink(p.url+'#page='+p.pages[k],p.pages[k]+' 页 · '+k)).join('<span class="al-dot"> → </span>')+'<small>'+({budget:'三窗预算用完',stop:'提前停止',exhausted:'候选已读完'}[o.stop]||esc(o.stop))+'</small>',esc(labelList(o.marks))+(o.recheck?'<small>复核后　'+esc(o.same)+'</small>':''),o.requests+' / '+fmt(o.tokens)] )).join(''),'al-traces')}
      <p class="al-info">点击页码可查相同版本。仅 D 和 E 做同窗复核。策略开销按各自所需的逻辑请求计数。相同输入复用历史回执，不能把各行相加当作实际账单。</p></section>`;
    const focusResults=()=>{$('#al-per-paper')?.scrollIntoView({block:'start'});$('#al-paper')?.focus({preventScroll:true})};
    $('#al-deltas').onclick=ev=>{
      const ref=ev.target.closest('a[href^="#agent/compare/"]');
      if(!ref)return;
      if(ref.hash===location.hash){ev.preventDefault();focusResults()}else{focusPaper=true}
    };
    if(focusPaper){focusPaper=false;requestAnimationFrame(focusResults)}
    $('#al-paper').onchange=e=>{focusPaper=true;location.hash='agent/compare/'+e.currentTarget.value+'/'+study};
    toCSV([['实验设置',...titles,'选中论文','该篇阅读顺序','该篇原判断','同窗复核原类别','该篇请求','该篇Token'],...rows.map((r,i)=>[stName,...nums(r,i),id,reading(p,tools[i].read),labelList(tools[i].marks),tools[i].same,tools[i].requests,tools[i].tokens])],'策略对照');
  }

  function searchForm(id,placeholder,value) {
    return `<input type="search" autocomplete="off" id="${id}" placeholder="${esc(placeholder)}" aria-label="${esc(placeholder)}" value="${esc(value)}">`;
  }
  const includes=(q,...args)=>args.join(' ').toLowerCase().includes(q.trim().toLowerCase());
  const empty=()=>'<div class="al-empty"><p>没有符合条件的记录。换个关键词，或清除当前筛选。</p><button type="button" id="al-clear">清除筛选</button></div>';
  const visibleStatus=p=>Object.keys(p.core).length?labelList(Object.keys(p.core)):labelList(Object.keys(p.extra),'暂未判断');
  const status=p=>'U' in p.core?'use':'F'in p.core?'conflict':Object.keys(p.core).length?'other':Object.keys(p.extra).length?'intro':'none';
  const classifier={all:'全部结论',use:'实验采用',other:'策略评价或沿革',conflict:'简称冲突',intro:'仅介绍或转述',none:'暂未判断',changed:'复核新增判断'};
  const expanded=p=>Object.keys(p.core).some(k=>!p.paths[9][1].includes(k));
  const pagesFor=p=>p.paths[9][0].map(k=>nlabel(k,p)).join(' → ');
  function paperList(host,id) {
    if(id){st.filter='all';st.eligible=false;st.q=id}
    host.innerHTML=`<div class="al-intro"><h2>逐篇核查 44 篇施引论文</h2><span>按需混合 E · 探索组复核结果</span></div>
      <p class="al-info">在同样的 86 窗上，系统保留了 6 篇实质判断和 1 篇简称冲突。3 篇有实验采用证据，涉及两组作者。另有 7 篇仅介绍或转述，30 篇暂未判断。</p>
      <div class="al-filter">${searchForm('al-find','搜题名、论文编号、署名或指纹',st.q)}
       <select aria-label="结论类型" id="al-kind">${Object.entries(classifier).map(([v,t])=>option(v,t,st.filter)).join('')}</select>
       <label><input id="al-eligible" type="checkbox" ${st.eligible?'checked':''}> 只看符合新增条件的论文</label><b id="al-count" role="status"></b>
      </div><div id="al-records"></div>`;
    function draw(){
      const show=data.papers.filter(p=>(!st.eligible||p.eligible)&&(st.filter==='all'||(st.filter==='changed'?expanded(p):status(p)===st.filter)) && includes(st.q,p.t,p.id,...p.who,p.hash,target(p),p.url,visibleStatus(p)));
      $('#al-count').textContent=show.length+' / 44 篇';
      $('#al-records').innerHTML=show.length?show.map(p=>{
        const [seq,orig,cost,tokens]=p.paths[9];
        const joins=Object.entries({...p.core,...p.extra}).map(([k,ids])=>`<div><strong>${labels[k]}</strong>${ids.map(v=>eLink(p.url+'#page='+p.pages[v],nlabel(v,p))).join(' ＋ ')}</div>`).join('');
        return `<details class="al-record"${id===p.id?' open':''}><summary>
           <span class="al-refno">${esc(p.id)}<small>${target(p)}　${p.eligible?'新增范围':'已有样本'}</small></span>
           <span class="al-title" lang="en">${esc(p.t)}</span>
           <span class="al-category al-${status(p)}">${visibleStatus(p)}</span>
        </summary><div class="al-body">
          <p><b>原判断</b>　${esc(labelList(orig))}　 <b>复核后</b>　${esc(visibleStatus(p))}　${expanded(p)?'补回原文支持的判断':''}</p>
          <p>读过 ${seq.length} 窗　${cost} 次模型请求　${fmt(tokens)} Token　${eLink(p.url+'#page='+p.bib,'书目第 '+p.bib+' 页')}</p>
          <p class="al-track">${seq.map(k=>eLink(p.url+'#page='+p.pages[k],nlabel(k,p))).join(' → ')}</p>
          <div class="al-joined">${joins||esc(p.issue)}</div>
          ${identity(p)}
          ${p.id==='M250304554'?'<p>补查首页发现，本篇与推理训练论文的三位作者相同，署名顺序不同。这项补查不改写原决策。</p>':''}
          <p class="al-actions">${cases[p.id]?'<a href="'+link(p.id)+'">回放本篇</a>':''}<a href="#agent/compare/${p.id}/1">比较五种路径</a><a href="#agent/validation/${p.id}">查看引文位置</a></p>
          <small>PDF SHA256　<code>${esc(p.hash)}</code></small></div></details>`;
      }).join(''):empty();
      if(!show.length)$('#al-clear').onclick=()=>{st.filter='all';st.eligible=false;st.q='';paperList(host,'')};
      toCSV([['论文编号','标题','目标','新增范围','原判断','复核结论','补充描述','已读顺序','依据窗口','原文','已核实署名','请求','Token','PDF指纹'],...show.map(p=>[p.id,p.t,target(p),p.eligible?'是':'否',labelList(p.paths[9][1]),labelList(Object.keys(p.core),'无'),labelList(Object.keys(p.extra),'无'),pagesFor(p),JSON.stringify({...p.core,...p.extra}),p.url,p.who.join('、'),p.paths[9][2],p.paths[9][3],p.hash])],'论文记录')
    }
    $('#al-find').oninput=e=>{st.q=e.target.value;draw()};
    $('#al-kind').onchange=e=>{st.filter=e.target.value;draw()};
    $('#al-eligible').onchange=e=>{st.eligible=e.target.checked;draw()};
    draw();
  }


  const topics=['机器翻译','领域适应','时态一致性','多方面提示'];
  const decisions={all:'全部候选',selected:'最终入选',not_selected:'入池未选',outside_pool:'入围未入池',identifier_review:'标识待核',identity_unresolved:'身份未定'};
  const auth={CONFIRMED:'已确认',HIGH_CONFIDENCE:'高置信',UNRESOLVED:'待核实'};
  const selectors=['总被引排序','规则补足主题','匿名模型推荐','模型推荐加约束'];
  const rules=[
    '在 47 篇入围作品中按快照总被引排序。阅读理解与机器翻译各占一篇，未覆盖领域适应。',
    '程序在 30 篇候选中按主题互补选一对，得到一篇综述和一篇方法论文。',
    '模型看匿名题名与关键词，在 47 篇中独立推荐。选出的两篇都集中于无监督机器翻译。',
    '先比主题覆盖、贡献类型互补，再参考模型投票、关键词与类型判断的一致性、身份置信和年均被引。去掉模型投票，入选组合相同。'
  ];
  const names=indices=>indices.map(i=>topics[i]).join('、')||'未命中';
  function selection(host,s) {
    const [method,qty,pair,tag,ref,n,t]=data.selection[s];
    host.innerHTML=`<div class="al-intro"><h2>王瑞老师的两篇代表作如何选出？</h2></div>
      <p class="al-info">核对作者、单位与版本，再比较作品对调查主题的覆盖。模型只看到匿名题名和关键词，不能查看作者、被引量和下游结果。</p>
      <ol class="al-scale">${[['185','条候选记录'],['47','篇入围作品'],['30','篇组合候选'],['435','对逐一比较'],['2','篇进入调查']].map(([a,b])=>`<li><b>${a}</b><span>${b}</span></li>`).join('')}</ol>
      <p class="al-info">以上为 S4 路径。3 篇身份已确认，44 篇为高置信。另有 8 条标识待核、130 条身份未定，均未参与配对。</p>
      <section class="al-block">
      <div class="al-switch al-chooser">${selectors.map((k,i)=>tabLink('#agent/selection/'+i,'S'+(i+1)+'　'+k,s===i)).join('')}</div>
      <div class="al-pair"><div>
        ${pair.map((title,i)=>{
           const r=data.pool.find(x=>x[1]===title);
           return `<div class="al-work"><span>0${i+1}</span><div><b lang="en">${r?eLink('https://openalex.org/'+r[0],title):esc(title)}</b><small>${r?esc(r[2])+' 年　快照被引 '+fmt(r[6])+' 次　'+names(r[4]):''}</small></div></div>`
        }).join('')}</div>
        <div class="al-logic"><h3>${method}　${selectors[s]}</h3><p>${rules[s]}</p><p>${qty} 篇备选　共被引 ${fmt(ref)} 次<br>${n} 次选作请求　${fmt(t)} Token</p></div></div>
      <p class="al-info">明确覆盖　<b>${names(tag)}</b>　 · 　仍未覆盖　${names(topics.map((_,i)=>i).filter(i=>!tag.includes(i)))}。选作开销与正文阅读分开统计。</p></section>
      <div class="al-intro"><h3>查阅 S4 的逐篇筛选记录</h3><span>上方可切换方案，下方保留实际调查的 S4 名单</span></div>
      <div class="al-filter">${searchForm('al-pool','搜作品题名、年份或 OpenAlex 编号',st.poolQ)}
      <select id="al-decision" aria-label="S4 筛选结果">${Object.entries(decisions).map(([k,v])=>option(k,v,st.decision)).join('')}</select><b id="al-count" role="status"></b></div>
      <div id="al-pooltable"></div>`;
    function draw(){
      const use=data.pool.filter(x=>(st.decision==='all'||x[8]===st.decision)&&includes(st.poolQ,...x.slice(0,3),names(x[4]),auth[x[3]]));
      $('#al-count').textContent=use.length+' / 185 条';
      const cols=['作品','领域标签','身份','快照被引','S4 结果'];
      $('#al-pooltable').innerHTML=use.length?table(cols,use.map(([key,t,y,a,h,annual,refs,rank,k])=>cells([
        eLink('https://openalex.org/'+key,t)+'<small>'+esc(y)+'　'+esc(key)+'</small>',names(h),auth[a],fmt(refs),`<span class="${k==='selected'?'al-use':''}">${decisions[k]}</span>`
      ])).join(''),'al-pooltable'):empty();
      if(!use.length)$('#al-clear').onclick=()=>{st.poolQ='';st.decision='all';selection(host,s)};
      toCSV([['OpenAlex ID','作品','年份','身份','领域标签','快照被引','年均被引','入池次序','S4 结果','模型支持分'],...use.map(([key,t,y,a,h,annual,refs,rank,k,v])=>[key,t,y,auth[a],names(h),refs,annual,rank,decisions[k],v])],'S4 名单');
    }
    $('#al-pool').oninput=e=>{st.poolQ=e.target.value;draw()};
    $('#al-decision').onchange=e=>{st.decision=e.target.value;draw()};
    draw();
  }

  const markTypes={all:'全部引文',seen:'已读到',unread:'未读到',prior:'原策略作依据',same:'复核后依据',added:'复核新增依据',any:'含介绍或转述',table:'表格对齐',post:'书目后另查'};
  function validation(host,id){
    if(id){st.mark='all';st.markedQ=id}
    const a=data.summary.free_quote,b=data.summary.span;
    host.innerHTML=`<div class="al-intro"><h2>读到了哪些引文，哪些支持了判断？</h2><span>探索组 E · 固定已读 86 窗</span></div>
    <p class="al-info">从 52 份 PDF 的 1,292 页中重查编号、作者和年份。下表只计 44 篇主样本中的目标关系。可查位置用于衡量覆盖，语义正确率仍待独立人工核验。</p>
    <div class="al-validation">
      ${table(['核查范围','参照位置','实际读到','原判断依据','复核后依据'],[
        ['早期规则留下的位置',5,5,4,5],['显式引文标记',69,52,5,7]
      ].map(cells).join(''),'al-numbers')}
      <p>早期五处来自四篇论文，含只出现方法名的位置。显式引文包括 59 处行文、4 处表格及 6 处书目后的标记。两套位置分别统计。</p>
    </div>
    ${getLine('为什么两处都出现了“7”？','复核后有 7 篇论文留下原类别判断。支撑它们的窗口中共有 7 处显式引文，两者并非一一对应。计入单纯介绍或结果转述，涉及 16 处显式引文。')}
    <details class="al-detail"><summary>额外诊断为什么还需要人工核验？<span>本机 Qwen　${a.requests+b.requests} 次</span></summary>
      <p>两轮诊断各让模型看到全部候选，均有 4 篇只读一次、40 篇正逆序各一次，共 ${fmt(a.total_tokens+b.total_tokens)} Token。它们在三窗实验之外独立进行。</p>
      <p>自由摘句有 ${a.quote_pass} / ${a.requests} 份回答能定位原句。改用片段编号后为 ${b.quote_pass} / ${b.requests}。提示词也有变化，不能把差异全部归给编号。</p>
      <p>改用编号后，在正逆序比较的 40 篇中，${b.same_role} 篇角色一致，${b.same_location} 篇选中同一窗口，只有 ${b.role_and_location} 篇两者都一致。定位成功仍可能理解错误。</p>
      <p>撤去原依据的 23 次检查中，21 次撤回相应标签，2 次找到其他依据。另做了 13 次最小改写，均符合预设行为。这些测试不计作人工评测。</p>
    </details>
    <div class="al-intro"><h3>逐处回查显式引文</h3><span>页内偏移按 PDF 提取文本计</span></div>
    <div class="al-filter">${searchForm('al-markq','搜编号、作者年份、题名或论文编号',st.markedQ)}
    <select aria-label="引文范围" id="al-mark">${Object.entries(markTypes).map(([k,v])=>option(k,v,st.mark)).join('')}</select><b id="al-count" role="status"></b></div>
    <div id="al-marktable"></div>`;
    function draw(){
      const items=data.markers.filter(([k,pg,m,w,zone,seen,orig,post,any])=>({all:true,seen,unread:!seen,prior:orig,same:post,added:post&&!orig,any,table:zone==='表格对齐',post:zone==='书目后另查'})[st.mark]&&includes(st.markedQ,k,pg,m,paper(k).t,target(paper(k))));
      $('#al-count').textContent=items.length+' / 69 处';
      const yn=b=>b?'是':'否';
      $('#al-marktable').innerHTML=items.length?table(['论文编号','标记及页内偏移','定位方式','关联窗口','已读','原判断依据','复核后依据'],items.map(([k,pg,m,w,zone,seen,orig,post,any,offset])=>cells([
        `<a href="#agent/papers/${k}">${esc(k)}</a>`,eLink(paper(k).url+'#page='+pg,m)+'<small>第 '+pg+' 页　偏移 '+offset+'</small>',zone,esc(w.join('、')||'未入候选'),yn(seen),yn(orig),post?'<strong class="al-use">是</strong>':yn(post)
      ])).join(''),'al-marktable'):empty();
      if(!items.length)$('#al-clear').onclick=()=>{st.mark='all';st.markedQ='';validation(host,'')};
      toCSV([['论文编号','页码','引文','关联窗口','对齐','探索E已读','原判断依据','复核后依据','复核含介绍与转述','页内偏移','原文'],...items.map(([k,pg,m,w,zone,seen,orig,post,any,offset])=>[k,pg,m,w.join('|'),zone,yn(seen),yn(orig),yn(post),yn(any),offset,paper(k).url+'#page='+pg])],'引文位置');
    }
    $('#al-markq').oninput=e=>{st.markedQ=e.target.value;draw()};
    $('#al-mark').onchange=e=>{st.mark=e.target.value;draw()};
    draw();
  }



  const findings={
    M251011919:['推理训练把 MAPS 用于生成训练材料','Zebaze、Bawden 与 Sagot 在推理训练论文中列出五种提示策略。胜负句比较的是 CoTFT 与 IOFT，无法据此判定 MAPS 落败。'],
    M250709259:['幽默翻译把 MAPS 列为基线','Su、Zhu、Chen、Benavides Prado 与 Witbrock 在第 7 页列出基线，第 8 页给出结果。HDM 在三项自动指标上胜过所有基线，结论限于这次实验。'],
    M250304554:['CompTra 把 MAPS 纳入对照','Zebaze、Sagot 与 Bawden 在方法名单后给出总体比较，范围包括 MAPS。三位作者与推理训练论文相同。'],
    S210406951:['综述记录了旧版如何修订','后续文献说明 2020 年综述在 2018 年版本上增补文献。没有据此推断作者采用或扩展了某项方法。'],
    M250401919:['综述肯定显式提示的设计','与 [86] 相邻的表格把较少的幻觉和歧义归于关键词、主题和示例建模。它没有说明综述作者自己复现实验。'],
    M250914008:['技术报告肯定多候选选择','作者共同讨论关键词、主题、多候选生成与选择。判断限于对策略的评价，不能单独归给某一位署名者。'],
    M251006240:['相同简称指向另一种协议','文中的 MAPS 展开为 MAS Protocol，指多智能体通信协议。该处排除错误归因。']
  };
  function overview(host) {
    const s=data.snapshot, z=s.statuses, e=report('E','same',1);
    const entries=Object.entries(findings).map(([id,[title,fact]])=>{
      const p=paper(id), refs=Array.from(new Set(Object.values(p.core).flat())).sort((x,y)=>p.paths[9][0].indexOf(x)-p.paths[9][0].indexOf(y));
      return {id,p,title,fact,refs};
    });
    host.innerHTML=`<article class="al-brief">
      <div class="al-intro"><h2>哪些团队实际用过 MAPS？</h2><span>调查截至 ${s.utc.slice(0,10)}　·　探索组 E 同窗复核</span></div>
      <div class="al-headline"><div><b>${e.retained_use}</b> 篇论文涉及 <b>2</b> 组作者</div>
        <p>在 ${z.both} 篇正文和书目相符的论文里，推理训练、幽默翻译和 CompTra 三篇把 MAPS 纳入实验。其中 CompTra 已收录在早期样本里，另外两篇属于 27 篇新增范围。</p></div>
      <p class="al-info">从 ${eLink(s.profile,'上海交通大学王瑞老师的主页')} 核对学者身份。<a href="#agent/selection">两篇入选作品</a>分别是领域适应综述和 MAPS 方法论文。以下按团队归属研究行为，论文署名不足以证明个人赞同某项方法。</p>
      <div class="al-findings">${entries.map(({id,p,title,fact,refs},i)=>`<section>
       <div><span class="al-refno">${String(i+1).padStart(2,'0')}　${id}</span><b class="al-${status(p)}">${labelList(Object.keys(p.core))}</b>
       <small>${p.eligible?'新增范围':'已有样本'}</small></div>
       <div><h3>${esc(title)}</h3><p>${esc(fact)}</p><cite lang="en">${esc(p.t)}</cite>
       <div class="al-actions">${p.core.U?eLink(p.url+'#page=1','署名页'):''}${refs.map(k=>eLink(p.url+'#page='+p.pages[k],nlabel(k,p))).join('')}<a href="#agent/papers/${id}">核对证据</a>${cases[id]?'<a href="'+link(id)+'">回放决策</a>':''}</div></div>
      </section>`).join('')}</div>
      <h3>哪些证据还没有查清？</h3>
      <p>上述 7 篇中有 1 篇只确认简称冲突。另有 7 篇只支持方法介绍或结果转述，30 篇暂缓判断。没有找到合适证据，不能推断没有影响。<a href="#agent/validation">核对 69 处显式引文与验证局限</a>。</p>
      <h3>调查覆盖了多大范围？</h3>
      <p>${s.candidates} 条施引候选中，${z.no_supported_link} 条没有可处理的全文链接，${z.year} 条年份不符。在 ${s.documents} 份 PDF 中，${z.ref_only} 份仅有书目，${z.no_binding} 份未能绑定到目标。余下 ${z.both} 篇进入五种策略对照。</p>
      <p>探索组 E 从 136 个候选窗口中读了 ${e.read} 窗，使用 ${e.requests} 次逻辑请求、${fmt(e.tokens)} Token。按版本许可选用交大 DeepSeek 或本机 Qwen，按需调用。复核固定原有阅读路径，另行补读不计入。<a href="#agent/compare/M251011919/0">与本机主对照分开查看</a>。</p>
      ${getLine('核对系统原始输出','这里按代码包中的结果整理，网页不会重新推理。原件位于 02_系统输出与证据 / 12_语义核查 / results / 混合智能体调研报告.html。<br>原件 SHA256　<code>'+esc(s.sha256)+'</code>')}
    </article>`;
    toCSV([['编号','施引论文','目标','是否符合新增','原类别判断','调查发现','依据与限制','依据窗口','原文位置','书目页','已核实署名','来源版本'],...entries.map(({id,p,title,fact,refs})=>[id,p.t,target(p),p.eligible?'是':'否',labelList(Object.keys(p.core)),title,fact,refs.join('|'),refs.map(k=>p.url+'#page='+p.pages[k]).join(' | '),p.bib,p.who.join('、'),p.hash])],'调查发现');
  }

  function render(save) {
    onExport=save;
    if(!data?.papers || !data?.demos){
      onExport([]); $('#export').disabled=true;
      $('#page').innerHTML='<p class="al-history" role="alert">回放数据未载入。请完整解压网站目录后打开，或前往 <a href="#impact/read">早期规则实验</a>。</p>';
      return;
    }
    const [,key,arg,part]=location.hash.slice(1).split('/');
    const name=Object.hasOwn(routes,key)?key:'replay';
    const item=paper(arg)?.id;
    const old=current;current=name;
    if(item)st.paper=item;
    if(!item&&name==='papers'&&selected===st.q)st.q='';
    if(!item&&name==='validation'&&selected===st.markedQ)st.markedQ='';
    if(item && (name==='papers'||name==='validation'))selected=item;
    const tabs={replay:'agent',report:'agent/report', compare:'agent/compare/'+st.paper+'/'+st.study,papers:'agent/papers',selection:'agent/selection',validation:'agent/validation'};
    $('#page').innerHTML=`<div id="lab">
      <div role="navigation" aria-label="混合智能体分区" class="al-tabs">${Object.keys(routes).map(r=>tabLink('#'+tabs[r],routes[r],name===r)).join('')}</div>
      <div id="al-root"></div></div>`;
    const host=$('#al-root');
    if(name==='replay'){
      const k=caseIds.includes(item)?item:caseIds[0];
      st.paper=k;
      const n=/^[123]$/.test(part)?Math.min(Number(part),data.demos[k].steps.length):1;
      stepCase(host,k,n);
      if(old==='replay'&&key==='replay')$('#al-question').focus({preventScroll:true});
    }else if(name==='report'){
      overview(host);
    }else if(name==='compare'){
      compare(host,st.paper,part==='1'?1:0);
    }else if(name==='selection'){
      selection(host,/^[0-3]$/.test(arg)?Number(arg):3);
    }else if(name==='papers'){
      paperList(host,item);
    }else{
      validation(host,item);
    }
    document.title=routes[name]+' · 混合智能体 · ScholarInsight';
  }
  function reset(){
    const next='#agent'+(current&&current!=='replay'?'/'+current:'');
    st=defaults();selected=null;
    if(location.hash===next){render(onExport);window.scrollTo(0,0)}
    else location.hash=next;
  }
  function search(q) {
    if(!data?.papers||typeof q!=='string')return '';
    const result=(path,h,t)=>`<button data-go="agent/${esc(path)}"><small>混合智能体　·　${esc(h)}</small>${esc(t)}</button>`;
    const list=Object.entries(routes).filter(([k,v])=>q?includes(q,v,k,'混合智能体',({replay:'模型 输入 原答 规则',report:'调研报告 最新 结论 团队 MAPS 采用',compare:'A B C D E 策略 对照',selection:'代表作 王瑞 选作 S4',validation:'69 标记 人工 复核 诊断',papers:'44 篇 施引论文'})[k]):k==='replay');
    return list.map(([k,t])=>result(k,'实验入口',t)).join('')+(q?data.papers.filter(p=>includes(q,p.id,p.t,cases[p.id]?.label,...p.who,visibleStatus(p),target(p),p.hash)).slice(0,10).map(p=>result((cases[p.id]?'replay/':'papers/')+p.id,p.id+'　'+(cases[p.id]?.label||target(p)),p.t)).join(''):'');
  }
  return {render,reset,search};
})();
