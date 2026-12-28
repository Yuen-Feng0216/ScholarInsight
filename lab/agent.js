/* ScholarInsight classroom site. Replays the submitted observations without network inference. */
(() => {
'use strict';
const data=window.ScholarEvidence, page=$('#page');
if(!data?.bydoc?.M251011919||!data?.calls||Object.keys(data.bydoc).length!==44||Object.keys(data.calls).length!==94){document.documentElement.classList.remove('starlit');document.body.dataset.screen='agent';$('#export').disabled=true;$('#reset').onclick=()=>location.reload();$('#reset').textContent='重新加载';page.innerHTML='<h2 role="alert">无法读取实验记录</h2><p>实验记录未能加载。请刷新页面，或检查网络后重新打开。</p>';return}
const papers=data.bydoc, all=Object.values(papers), picked=data.entry, modes=[...'ABCDE'];
const esc=x=>String(x??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const fmt=x=>Number(x).toLocaleString('en-US'),num=x=>`<span class="number">${fmt(x)}</span>`;
const keyList=x=>Object.keys(x||{}), tagged=o=>keyList(o).length>0, validKey=(o,k,def)=>Object.hasOwn(o,k)?k:def;
const link=(url,label)=>/^https:\/\/[^\s]+$/i.test(url)?`<a href="${esc(url)}" rel="noopener noreferrer" target="_blank">${esc(label)} ↗</a>`:esc(label);
const ext=(url,label)=>link(url,label);
const choice=(v,title,key)=>`<option value="${esc(v)}" ${String(v)===String(key)?'selected':''}>${esc(title)}</option>`;
const details=(title,body,open=false)=>`<details ${open?'open':''}><summary>${title}</summary>${body}</details>`;
const pre=x=>`<pre>${esc(typeof x==='string'?x:JSON.stringify(x,null,2))}</pre>`;
const tab=(head,body,hilite=-1)=>`<div class="paperTable" tabindex="0" role="region" aria-label="${esc(head[0])} 表格"><table><thead><tr>${head.map(v=>`<th scope="col">${esc(v)}</th>`).join('')}</tr></thead><tbody>${body.length?body.map((row,i)=>`<tr class="${i===hilite?'chosen':''}">${row.map(v=>`<td>${v}</td>`).join('')}</tr>`).join(''):`<tr><td colspan="${head.length}">未找到符合条件的记录，请调整筛选条件。</td></tr>`}</tbody></table></div>`;
const box=(title,body)=>`<section class="panel"><h2>${title}</h2>${body}</section>`;
const pages={
 home:['首页',''],replay:['混合智能体','Evidence replay'],selection:['代表作筛选','Research works'],graph:['知识图谱','Citation atlas'],
 compare:['策略对照','Reading strategies'],papers:['证据索引','Paper index'],impact:['专项补查','Beyond the citations'],report:['调查结果','Findings'],
 pool:['检索范围','Retrieval log'],validation:['实验核查','Validation'],community:['开源与社区','Open research']
};
const routes={home:'home',replay:'agent',selection:'agent/selection',graph:'graph',compare:'agent/compare',papers:'agent/papers',impact:'impact',report:'agent/report',pool:'agent/pool',validation:'agent/validation',community:'impact/community'};
const mainRoutes=['home','replay','selection','graph','compare','papers','impact','report'];
const entry={M251011919:'推理训练',M250709259:'幽默翻译',M250304554:'CompTra 低资源翻译',S210406951:'综述版本沿革',M250401919:'策略评价 · 综述表格',M250914008:'策略评价 · Hala',M251006240:'简称冲突'};
const sNames={A:'固定顺读',B:'纯规则选读',C:'模型自主选读',D:'逐步混合',E:'按需混合'};
const sDescr={A:'按页码和页内位置顺读，规则整理判断。',B:'程序根据已读证据选择下一窗，整个阅读阶段不调用模型。',C:'每步由模型选择下一窗并给出判断，程序只限制预算、菜单和输出格式。',D:'每步都问交大模型，程序核对原句和比较对象，再决定执行动作。',E:'规则识别合引、歧义或证据缺口后再问模型，程序核查并执行动作。'};
const labs={U:'实验采用',L:'特定比较中受限',P:'直接正向措辞',W:'比较中胜出',G:'策略评价',H:'综述沿革',F:'简称冲突',X:'方法扩展',D:'方法介绍',R:'转述结果'};
const names={maps:'MAPS',survey:'领域适应综述'};
const kinds={marker:'显式引文',context:'相邻语境',follow:'方法简称',result:'结果段'};
const gate={all:'每步询问',follow_up:'核对上一步的补读结果',competing_actions:'有多种补查方式',conflict_or_scope:'简称、基线或比较范围需核对',joint_citation:'多项引用并列',semantic_gap:'用途仍不清楚'};
const gaps={link:'核对引用对象',scope:'限定归因范围',use:'查找实际使用',comparison:'查找比较结果',conflict:'排除冲突',none:'未报告缺口'};
const changes={init:'初始判断',keep:'保持',retract:'撤回',revise:'修正'};
const stopName={budget:'三窗预算已用完',exhausted:'候选已经读完',stop:'有剩余候选时停止'};
const reason={withhold_U:'采用证据不足',withhold_L:'比较对象不匹配',withhold_P:'评价对象未核实',seek_comparison:'优先追查比较句',complete_basis_U:'补全方法与实验的对应依据',rule_add_U:'据原句补入采用',rule_add_P:'补入共同评价',rule_add_L:'补入限定比较',rule_add_F:'阻断简称误指',unbound_alias:'无法绑定同名简称'};
const routeName=x=>x==='sjtu'?'已读原文':x==='sjtu-cues'?'句内线索':'纯规则';
const labels=(o,empty='暂缓判断')=>keyList(o).map(k=>labs[k]).join('、')||empty;
const after=p=>labels(p.core,labels(p.more,'暂缓判断'));
const last=r=>r.steps.at(-1);
const plink=(p,m='E',i=1)=>`#agent/replay/${p.id}/${i}/${m}`;
const go=(url,tx,main=false)=>`<a href="${esc(url)}" class="${main?'go':'plainLink'}">${esc(tx)}</a>`;
const where=(p,w)=>!w||w==='STOP'?'停止':`第 ${p.windows[w].page} 页 · ${w} 窗`;
const ranked=[...picked,...all.map(x=>x.id).filter(i=>!picked.includes(i)).sort((a,b)=>Number(!!entry[b])-Number(!!entry[a])||a.localeCompare(b))].map(i=>papers[i]);
const pick=(cur,list=ranked)=>`<label class="labeltxt">论文<select id="pickPaper" aria-label="切换论文">${list.map(p=>choice(p.id,entry[p.id]||p.id+' · '+p.title.slice(0,44),cur)).join('')}</select></label>`;
const tabs=(arr,current)=>`<div class="links" role="navigation" aria-label="相关页面">${arr.map(name=>`<a href="#${routes[name]}" ${name===current?'aria-current="page"':''}>${esc(pages[name][0])}</a>`).join('')}</div>`;
const pill=(url,text,selected,title='')=>`<a href="${esc(url)}" ${selected?'aria-current="page"':''} title="${esc(title||text)}">${esc(text)}</a>`;
const note=text=>`<p class="cap">${text}</p>`;
let records=[],filename='',current='home',localReset=null;
const saveRows=(title,head,rows)=>{filename='ScholarInsight_'+title+'.csv';records=[head,...rows];$('#export').disabled=!rows.length};
function csvSafe(v){
 let x=String(v??'');
 if(/^[\s]*[+\-=@]/.test(x))x="'"+x;
 return '"'+x.replace(/"/g,'""')+'"'
}
$('#export').onclick=()=>{
 if(records.length<2)return;
 const blob=new Blob(['\ufeff'+records.map(row=>row.map(csvSafe).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});
 const a=document.createElement('a');a.download=filename;a.href=URL.createObjectURL(blob);document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)
};
function switchHash(v){if(location.hash===v)render();else location.hash=v}
// Use only exact spans from the authorized, archived window. Never repair PDF text.
const versionName=p=>p.id==='M240913949'?'来源记录 · PDF 未标版次':
 p.version==='publisher or unversioned'?'ACL 出版版':'arXiv '+p.version;
const excerpts={
 'M251011919/01':['various prompting','Briakou et al., 2024)'],
 'M251011919/02':['For instance, MAPS','to analyze'],
 'M251011919/05':['We consider five','gains with MAPS.'],
 'M250401919/01':['He et al. (2024) [86]','ambiguity.'],
 'M250401919/02':['The MAPS','three-step process.'],
 'M250304554/01':['He et al. (2024) proposed','analyze a sentence for translation'],
 'M250304554/02':['compare compositional translation','(Chen et al., 2024).'],
 'M250304554/N02':['CompTra significantly','all the strategies.']
};
const quoted=(p,k,short=true)=>{
 const z=p.windows[k]?.text;
 if(!p.allow||!z)return '';
 const range=excerpts[p.id+'/'+k];
 let a=0,b=z.length;
 if(short&&range&&z.includes(range[0])&&z.includes(range[1])){
  a=z.indexOf(range[0]);b=z.indexOf(range[1],a)+range[1].length
 }else if(short){
  const ix=z.search(/MAPS|CompTra significantly|Chu and Wang/i);
  if(ix>99)a=Math.max(0,z.lastIndexOf(' ',ix-58)+1);
  if(z.length-a>239){b=z.lastIndexOf(' ',a+238);if(b<=a)b=a+238}
 }
 const chunk=esc(z.slice(a,b)).replace(/\b(MAPS|CompTra significantly outperforms|C\s*OTFT|IOFT|Chu and Wang|Explicit modeling of keywords, topics, and examples)\b/g,'<mark>$1</mark>').replace(/<mark>(C\s*OTFT)<\/mark>/g,'<mark class="abbr">$1</mark>');
 return `<blockquote lang="en">${a?'… ':''}${chunk}${b<z.length?' …':''}</blockquote>`
};
const hero={
 'M251011919/01':['方法名单里有 MAPS，还缺实验依据','作者并列介绍了几种翻译提示策略。接下来要确认他们自己用了哪一种。'],
 'M251011919/02':['书目指向 MAPS，实验用途仍待确认','第 17 页书目对应 He 等人的论文。这段只描述了 MAPS 的提示过程。'],
 'M251011919/05':['作者使用了 MAPS，比较的是两种训练方案','五种提示策略参与生成训练材料。比较句的双方是 CoTFT 和 IOFT，无法据此判定 MAPS 落败。'],
 'M250709259/01':['合引 [42, 15] 尚不能证明采用','书目编号 [15] 对应 MAPS。下一步查看作者单独引用它的位置。'],
 'M250709259/02':['作者把 MAPS 列入了实验基线','作者同时列出 DUAL-REFLECT 与 MAPS，正面措辞共同修饰两者。'],
 'M250709259/08':['“所有基线”包括第 7 页的 MAPS','HDM 在这组实验的幽默、流畅与连贯三项自动指标上领先。'],
 'M250304554/01':['论文介绍了 MAPS 的工作原理','这段讲的是 He 等人的方法。判断作者是否采用，还要查实验设计。'],
 'M250304554/02':['CompTra 的对照名单里有 MAPS','作者把组合式翻译与一系列已有方法进行比较，名单中明确包含 MAPS。'],
 'M250304554/N02':['结果句与基线名单共同限定了比较范围','论文报告 CompTra 在这组实验中领先。对照名单见第 6 页 02 窗。'],
 'M250401919/01':['表格评价关键词、主题与示例的作用','第 14 页的 [86] 对应 He 等人的论文。表格认为，显式建模这些信息有助于减少幻觉和歧义。'],
 'M250401919/02':['方法描述和实验记录需要分开','这段介绍 MAPS 的三步流程。它没有报告施引团队自己的实验。'],
 'M250914008/01':['Hala 报告评价了候选生成与筛选策略','作者认为，检索关键词和主题、生成多个候选再筛选，有助于提升翻译质量。'],
 'M251006240/01':['同名 MAPS 指向多智能体通信协议','本页的缩写对应 MAS Protocol。该段不能用来证明采用了翻译方法。'],
 'S210406951/01':['2020 年版补充了参考文献','后续综述记录了 2018 年版与 2020 年版的关系。这里说的是文献沿革。']
};

const lookup=p=>p.profiles.length?p.profiles.map(o=>`<p><b>${esc(o.person)}</b>　${esc(o.role)}　${o.urls.map((u,i)=>link(u,'身份来源 '+(i+1))).join('　')}</p>`).join('')+'<p>共同署名支持团队参与。个人态度无法从署名推断。</p>':p.lookup?'署名回查没有匹配到可交叉确认的重点人物档案。':'这篇论文没有触发 E 组的重点人物回查。';

function replay(id,m,ix){
 const p=papers[validKey(papers,id,picked[0])];m=validKey(sNames,m,'E');
 const r=p.modes[m],n=Math.max(1,Math.min(r.steps.length,parseInt(ix,10)||1)),s=r.steps[n-1],w=p.windows[s.read],c=data.calls[s.key],end=s.decision==='STOP',actual=where(p,s.decision),hist=r.steps.slice(0,n),textRoute=!!c&&p.allow;
 const total=hist.reduce((a,b)=>a+(data.calls[b.key]?.usage.total_tokens||0),0),requests=hist.filter(t=>t.key).length;
 const story=hero[p.id+'/'+s.read];
 const rawclaim=!!c?labels(s.labels):'',stepTitle=story?.[0]||`${names[p.target]} 的${kinds[w.kind]||'正文片段'}`;
 const act=s.events.map(k=>reason[k]||k);
 const status=m==='C'?'保留模型的原始判断':act.length?act.join('，'):c&&s.choice!==s.decision?'规则改选下一步':c?'通过动作与依据核查':m==='A'?'按页码顺序阅读':'依据原句和候选决定下一步';
 const why=!c?s.reason:m==='C'?'这一组只检查菜单、预算、格式和依据编号。模型结论未按语义规则修正。':s.events.includes('withhold_L')?'比较双方不含 MAPS。补上方法出处与实验名单，保留采用，撤回胜负推断。':s.events.includes('seek_comparison')&&s.choice!==s.decision?`已确认基线身份。将模型建议的 ${s.choice} 窗改为 ${s.decision} 窗，回到结果句核对比较范围。`:s.events.includes('unbound_alias')?'待补读片段中的简称未能绑定到目标作品，程序停止选读。':s.events.length?`按原文检查后，保留“${labels(s.claims)}”。`:end?'这一条记录在这里结束。'+stopName[r.stop]+'。':`下一步读取${actual}，收到原文后再判断。`;
 const decision=`<div><span class="actlabel">实际执行</span>${end?esc(stopName[r.stop]):esc(actual)}</div>`;
 const choiceLabel=c?s.choice==='STOP'?'停止':(keyList(s.options).find(k=>s.options[k]===s.choice)||'')+'　'+where(p,s.choice):'';
 const next=end?go('#agent/compare/'+p.id,'对照五组路径 →',true):go(plink(p,m,n+1),'读第 '+p.windows[s.decision].page+' 页 '+s.decision+' 窗 →',true);
 const inspect=`<div class="outcome"><div>${end?'停止时':'第 '+n+' 步'}　<b>${esc(labels(s.claims))}</b>　<small>${esc(changes[s.change])}</small></div>${go('#agent/compare/'+p.id,'比较同一篇的五种读法 ↗')}</div>`;
 const sameIndex=p.modes.E.steps.findIndex(step=>step.read===s.read);
 const mapLink=sameIndex<0?go('#graph/'+p.id,'该文 E 组图谱'):go('#graph/'+p.id+'/'+(sameIndex+1),'本窗图谱');
 const filtered=`<div class="callout">${c?'模型只接收句内线索。可打开对应 PDF 核对原句。':'本步由规则处理，原句见论文对应页。'}</div>`;
 const log= c?details('查看本步模型输入、候选与原答　<small>'+keyList(s.options).length+' 个可选窗口</small>',
 `<div class="lineup"><span>交大 API　·　deepseek-chat　·　${textRoute?'已读原文':'句内线索'}　·　温度 ${c.temp}</span><small>输入 ${c.usage.prompt_tokens}　输出 ${c.usage.completion_tokens} Token</small></div>
 ${keyList(s.options).length?tab(['菜单项','可打开的位置','菜单中的元数据'],Object.entries(s.options).map(([a,k])=>[a,esc(where(p,k)),esc(c.user.menu[a].join(' / '))])):note('没有可供选择的下一窗。')}
 <h3>用户消息</h3>${pre(c.user)}<h3>模型原答</h3>${pre(c.answer)}
 <p>证据缺口　${gaps[s.gap]}　·　模型自报变化　${changes[s.declared]}　·　由模型标签复算　${changes[s.actual]}</p>
 ${s.declared!==s.actual?'<p class="warn">模型自报的变化与前后标签不一致。保留原答，判断变化按实际标签计算。</p>':''}
 ${details('系统提示词与请求摘要',pre(data.systems[c.system])+`<p>请求时间　${esc(c.at)}</p><p>请求键　<code>${s.key}</code></p><p>响应摘要　<code>${c.digest}</code></p>`)}`):details('查看本步的规则与候选',note(s.reason)+tab(['选项','候选位置','类型'],Object.entries(s.options).map(([a,k])=>[a,where(p,k),kinds[p.windows[k].kind]||esc(p.windows[k].kind)])));
 const bylineReady=m==='E'&&p.lookup&&(p.lookup==='same_reads'?end:n>=p.when);
 const refs=(end&&m==='E'?`<div class="stopPair"><span>停止时 <b>${esc(labels(s.claims))}</b></span><i>→</i><span>同窗复查 <b>${esc(after(p))}</b></span>${go('#agent/validation','查看复查依据 ↗')}${supplementLink(p)}</div>`:'')+
 (bylineReady?details('署名回查　<small>'+(p.lookup==='same_reads'?'同窗复查时触发':'第 '+p.when+' 步触发')+'</small>',
 `<p>${link(p.url+'#page=1','论文首页')}　${esc(p.authors.join('、'))}</p>${lookup(p)}`,p.profiles.length>0):'');
 page.innerHTML=`<div class="lineup">
 <div class="choose">${pick(p.id)}
 <div class="pillsChoice" role="group" aria-label="阅读模式">${modes.map(k=>pill(plink(p,k),k,k===m,sNames[k]+' · '+sDescr[k])).join('')}</div>
 <span class="mName">${sNames[m]}　<small>存档回放</small></span></div>
 <div class="count"><span class="readGauge" aria-hidden="true">${[1,2,3].map(i=>`<i class="${i<=n?'read':''}"></i>`).join('')}</span>已读 <strong>${n}</strong> / 3 窗　·　${requests} 次请求　·　${fmt(total)} Token</div></div>
 <div class="spread">
 <article class="citationSheet"><div class="slip"><span>第 ${w.page} 页　窗口 ${esc(s.read)}</span>${link(p.url+'#page='+w.page,p.id==='M240913949'?'查看未标版次 PDF':'打开原文')}</div>
 <h2>${esc(stepTitle)}</h2>${p.allow?quoted(p,s.read):''}
 <p class="abstract">${esc(story?.[1]||(!p.allow?'本窗的作用是核对引用位置和上下文。请在论文原页查看具体措辞。':'节选来自程序实际读取的窗口。可展开下方记录，查看本步所用依据。'))}</p>${p.allow?'':filtered}
 <div class="citationSheetref"><cite>${esc(p.title)}</cite>${esc(p.authors.slice(0,3).join('、'))}${p.authors.length>3?' 等':''}　${ext(p.url+'#page='+p.ref,'书目第 '+p.ref+' 页')}　${mapLink}　${p.allow?ext(p.license,'CC BY 4.0'):ext(p.where,versionName(p))}</div>
 </article>
 <article class="deliberation"><div class="slip"><span>${c?'交大 API · DeepSeek　·　'+routeName(r.engine):m==='A'?'按页顺读':'规则判断'}</span><small>本步 ${fmt(c?.usage.total_tokens||0)} Token</small></div>
 <div class="planquote">${c?'“'+esc(s.why)+'”':esc(s.reason)}</div>
 <div>${c?`<span class="actlabel">模型建议</span>${esc(choiceLabel)}<br><span class="actlabel">模型判断</span>${esc(rawclaim)}`:`<span class="actlabel">原文判断</span>${esc(labels(s.claims))}`}</div>
 <div class="ruling"><span class="actlabel">${c?gate[s.gate]:'此步未调用模型'}</span><h3>${esc(status)}</h3><p>${esc(c?why:sDescr[m])}</p></div>
 <div class="execute">${decision}${next}</div></article></div>
 <div class="railSteps" aria-label="本篇实际路径">${r.steps.map((t,i)=>`<a href="${plink(p,m,i+1)}" ${n===i+1?'aria-current="step"':''}><i>${i+1}</i>第 ${p.windows[t.read].page} 页 · ${esc(t.read)} 窗</a>`).join('<span class="thread"></span>')}</div>${inspect}${refs}
 <div role="navigation" class="caseTrack" aria-label="典型案例">${[...picked].map((id,i)=>`<a href="${plink(papers[id],m)}" ${p.id===id?'aria-current="true"':''}><b>0${i+1}</b><span>${['推理训练','幽默翻译','CompTra','综述沿革'][i]}</span><small>${['比较的是谁？','换读结果句','核对基线','追查版本'][i]}</small></a>`).join('')}</div>${log}
 ${details('核对这篇论文的原文版本和证据位置',`<p>${esc(p.authors.join('、'))}</p><p>${link(p.where||p.url,versionName(p))}　${link(p.url+'#page='+p.ref,'参考文献第 '+p.ref+' 页')}</p><p>PDF SHA-256　<code>${p.hash}</code></p>${p.allow?note('本页英文短引来自链接所示版本，已自动提取、缩短并突出关键词。原始读窗如下。')+pre(w.text):note('保留原文指针和摘要值，英文原文可在对应版本查阅。')}<p>本窗 SHA-256　<code>${w.sha}</code></p>`)}
 <div class="navend">${go('#agent/papers','查看 44 篇论文')}${go('#agent/validation','查看实验核查与限制 →')}</div>`;
 $('#pickPaper').onchange=e=>switchHash(plink(papers[e.target.value],m));
 saveRows(p.id+'_'+m,['论文','模式','步','版本','页','窗','规则或模型','建议','原始判断','核查事件','实际执行','保留类别','Token','回执','来源'],r.steps.map((t,j)=>[p.id,m,j+1,p.version,p.windows[t.read].page,t.read,t.key?routeName(r.engine):'程序',t.choice,t.key?labels(t.labels):'',t.events.join('/'),t.decision,labels(t.claims),data.calls[t.key]?.usage.total_tokens||0,t.key,p.url+'#page='+p.windows[t.read].page]));
}

function compare(id){
 const p=papers[validKey(papers,id,picked[0])],stat=data.summary.stats,head=['阅读策略','阅读量','读到标记','用于判断的引文标记数','判为采用','请求','Token'];
 const nums=m=>{const x=stat[m+'.decision'];return [m+'　'+sNames[m],x.read,x.marked_read+' / '+x.markers,x.marked_used,x.retained_use,x.requests,x.tokens]};
 const result=m=>stat[m+'.decision'], d=result('D'), e=result('E'), {cohort,requests}=data.summary;
 const {path_changes:paths,label_changes:changes,B,no_consultation:off,E}=data.roles;
 const peak=k=>Math.max(1,...modes.map(m=>result(m)[k]));
 const bar=(m,k)=>`<span role="cell" class="cx-metric"><i aria-hidden="true"><b style="width:${100*result(m)[k]/peak(k)}%"></b></i>${fmt(result(m)[k])}</span>`;
 const costs=modes.map(m=>`<div role="row" class="cx-line cx-${m}"><span role="rowheader"><b>${m}</b>${sNames[m]}</span>${bar(m,'requests')}${bar(m,'tokens')}<span role="cell">${result(m).retained_use}</span></div>`).join('');
 const path=(m,r)=>r.steps.map((s,i)=>{
   const label=`${sNames[m]}，第 ${i+1} 步，${where(p,s.read)}`;
   return `<a href="${plink(p,m,i+1)}" aria-label="${esc(label)}" title="${esc(label)}">${esc(s.read)} <small>p.${p.windows[s.read].page}</small></a>`
 }).join('<i aria-hidden="true"></i>');
 const route=m=>{
   const r=p.modes[m];
   return `<tr class="cx-${m}"><th scope="row"><a href="${plink(p,m)}" title="${esc(sDescr[m])}"><b>${m}</b>${sNames[m]}</a></th>
     <td class="cx-window"><div>${path(m,r)}</div></td><td class="cx-verdict">${esc(labels(last(r).claims))}</td>
     <td class="cx-requests">${r.requests}</td><td class="cx-tokens">${fmt(r.tokens)}</td><td class="cx-stop">${stopName[r.stop]}</td></tr>`
 };
 const readingDifference=e.read-d.read;
 const ablation=(name,x)=>[name,x.windows,x.retained,x.adopted,x.calls];
 page.innerHTML=tabs(['compare','validation'],'compare')+`
 <section class="cx-summary" aria-labelledby="cx-title">
   <div class="cx-finding">
     <div class="eyebrow">五组主实验　/　${cohort.papers} 篇论文 · ${cohort.windows} 个候选窗</div>
     <h2 id="cx-title">D、E 认定的 ${e.retained_use} 篇采用完全一致<br>按需组少用 <em>${((1-e.tokens/d.tokens)*100).toFixed(1)}%</em> Token</h2>
     <p>E 组${readingDifference>=0?'多':'少'}读 ${Math.abs(readingDifference)} 窗，按组单独统计时少用 ${d.requests-e.requests} 个请求（−${((1-e.requests/d.requests)*100).toFixed(1)}%），节省 ${fmt(d.tokens-e.tokens)} Token。仅计阅读阶段。</p>
   </div>
   <div class="cx-chart" role="table" aria-label="主实验五种阅读策略的模型请求、Token 和停止时判定采用的论文数">
     <div class="cx-line cx-header" role="row"><span role="columnheader">阅读策略</span><span role="columnheader">模型请求 / 次</span><span role="columnheader">Token</span><span role="columnheader">判为采用 / 篇</span></div>${costs}
   </div>
 </section>
 <div class="cx-heading"><h2>五条阅读路径</h2>${pick(p.id)}</div>
 <div class="cx-trails">
   <table aria-label="选中论文逐窗回放"><thead><tr>${['模式','实际路径 · 点选窗口回放','停止时判断','请求 / 次','Token','停止条件'].map(t=>`<th scope="col">${t}</th>`).join('')}</tr></thead><tbody>${modes.map(route).join('')}</tbody></table>
 </div>
 <div class="cx-off"><b>本篇 · E 组关闭模型</b><span>${p.off.path.map(w=>esc(w)+' (p.'+p.windows[w].page+')').join(' → ')}　·　${esc(labels(p.off.claims))}。${paths.includes(p.id)?'启用模型后阅读位置发生变化。':'阅读位置没有变化。'}${changes.includes(p.id)?'停止时的判断类别也发生变化。':''}</span></div>`+
 reviewStrip()+box('全组统计 · 阅读停止时',note('每篇最多读三窗。A 从页码最早处开始，B 至 E 从相同的首窗开始。C 组判为采用的 5 篇中，2 篇也获 E 组保留。阅读量按窗口计，读到和用于判断的引文标记按位置计，采用按论文计。标记覆盖率不能衡量语义准确率。')+
 tab(head,modes.map(m=>nums(m).map((x,i)=>i===6?fmt(x):x)),4)+
 note(`相同请求复用同一次答复。五组共 ${fmt(requests.decisions)} 次涉及模型的阅读决策，去重后有 ${fmt(requests.distinct_requests)} 个请求，共 ${fmt(requests.total_tokens)} Token，不含代表作筛选。`))+
 details('查看每组的分工',modes.map(m=>`<p><b>${m}　${sNames[m]}</b>　${sDescr[m]}</p>`).join(''))+
 box('关闭 E 组模型后，'+paths.length+' 篇阅读路径改变，'+changes.length+' 篇判断类别改变',tab(['条件','读窗','有核心判断','采用','模型请求'],[ablation('B　基础规则',B),ablation('E　关闭咨询',off),ablation('E　按需咨询',E)],2)+
 note('固定 E 组的规则、首窗和预算，只关闭模型咨询。启用模型后，推理训练新增采用判断，同时漏掉综述沿革，停止时的核心判断仍为 5 篇。B 组使用另一套规则。')+
 paths.concat(changes.filter(k=>!paths.includes(k))).map(k=>`<p>${go('#agent/compare/'+k,k+'　'+(entry[k]||papers[k].title))}　<small>${[paths.includes(k)?'路径变化':'',changes.includes(k)?'类别变化':''].filter(Boolean).join('，')}</small></p>`).join(''))+
 `<div class="navend">${go('#agent/validation','核查输入、顺序和预算 →')}${go('#agent/report','同窗复核后的结论 →')}</div>`;
 $('#pickPaper').onchange=ev=>switchHash('#agent/compare/'+ev.target.value);
 saveRows('五组对照_'+p.id,[...head,'对照论文','本篇路径','本篇判定','本篇模型请求','本篇Token'],modes.map(m=>{const r=p.modes[m];return [...nums(m),p.id,r.steps.map(t=>t.read).join(' → '),labels(last(r).claims),r.requests,r.tokens]}));
}

const reviewPapers=()=>ranked.filter(p=>tagged(p.core)&&!tagged(last(p.modes.E).claims));
// A separate, offline diagnostic. Never append a synthetic observation to a saved run.
const sup=window.ScholarSupplement;
function supplementLink(p,brief=false){
 if(!sup||!Object.hasOwn(sup.pages,p.id))return '';
 const hint=p.id===sup.case?'补读后发现正向措辞':'补查佐证策略评价';
 return `<a class="si-fup-link" href="#agent/validation/followup" title="${hint}">${brief?'另见补查':hint} ↗</a>`
}
function supplementPanel(){
 if(!sup)return '';
 const p=papers[sup.case],other=papers.M250401919;
 const origin=sup.table[1],amended=sup.table[5];
 const cite=(doc,pg,text)=>link(doc.url+'#page='+pg,text);
 const dl=Object.entries(sup.files).map(([name,bytes])=>`<a download="${esc(name)}" href="data:text/csv;base64,${bytes}">${esc(name.slice(0,-4))} CSV ↓</a>`).join('');
 const table=sup.table.map(r=>r.map(esc));
 return `<details class="si-fup" id="supplement" ${location.hash==='#agent/validation/followup'?'open':''}>
  <summary><span class="si-fup-sign">主实验外 · 自动补查</span><b>多读一窗，核心判断从 ${origin[4]} 篇增至 ${amended[4]} 篇</b><span class="si-fup-keep">采用仍为 ${amended[6]} 篇</span><span class="si-fup-action"></span></summary>
  <div class="si-fup-body">
   <div class="si-fup-cols">
    <section><h3>第 9 页还有一句对 MAPS 的评价</h3>
     <p>多语提示综述（${esc(p.id)}）的 02 窗把 MAPS 归于 He 等人。E 组随后读到第 14 页，三窗用完时暂缓判断。同窗复核只确认了方法介绍。</p>
     <p>事后保留原路径，再读第 9 页的 06 窗。综述肯定了 MAPS 的翻译效果。撤去 02 或 06，正向判断都会消失。该段没有证明综述团队亲自采用了方法。</p>
     <div>${go(plink(p,'E',p.modes.E.steps.length),'回放原三窗 →')} ${cite(p,sup.pages[p.id],'第 9 页 §2.22')} ${cite(p,p.ref,'第 '+p.ref+' 页书目')}</div>
    </section>
    <section><h3>为什么单独统计这次补读？</h3>
     <p>这条规则根据已读引文，优先检查同页最后一个相关简称窗口。44 篇中仅这篇触发，总阅读量从 ${origin[1]} 窗增至 ${amended[1]} 窗。没有新增模型请求，主实验及页顶 CSV 保持原值。</p>
     <p>另一篇综述（${esc(other.id)}）第 16 页的后文补强了第 14 页已有的策略评价。该句在候选窗外，不重复计篇。</p>
     <div>${cite(other,14,'第 14 页原判断')} ${cite(other,sup.pages[other.id],'第 16 页补证')}</div>
    </section>
   </div>
   <h3>同一批论文，阅读条件不同</h3>
   ${tab(['阅读条件','总读窗','命中标记数','用作核心依据的标记数','核心篇数','正向措辞篇数','实际采用篇数'],table,5)}
   <p class="si-fup-note">各行分别统计。核心篇数含 1 篇简称冲突，各标签可重叠。原有 5 处参照来自 4 篇论文，E 读到 5 处，停止时使用 4 处，同窗复核后使用 5 处。</p>
   <p class="si-fup-note">另核对 69 处显式引文，65 处按前后文匹配，4 处按表格数值匹配。该补查依据已知案例设计，仅用于排查遗漏。位置命中不能替代语义准确率，独立人工核验尚未完成。</p>
   <div class="si-fup-dl">${dl}</div>
  </div></details>`
}
function reviewStrip(){
 const t=data.summary.stats,from=t['E.decision'],to=t['E.same_reads'];
 return `<section class="rv-bridge"><div class="rv-tally"><b>${from.retained}</b>⟶<b>${to.retained}</b><small>篇</small></div><div><h3>同窗复查补回两项判断，采用仍为 ${to.retained_use} 篇</h3><p>E 组复用已读的 ${to.read} 个窗口，补回策略评价与综述沿革。</p></div>${go('#graph/recovered','对照两篇论文 ↗')}${go('#agent/validation','查看实验核查 →')}</section>`
}
function classifier(){
 const {keyword,model,delta_f1_percentile_95:ci}=data.method;
 const {ids,flagged,tested}=data.followUp;
 const bar=(label,d)=>`<div class="rv-score"><span>${label}</span><i style="--pct:${d.f1*100}%"></i><b>${(d.f1*100).toFixed(1)}%</b></div>`;
 return box('SciCite 方法引用识别提高了 '+((model.f1-keyword.f1)*100).toFixed(1)+' 个百分点',`<div class="rv-grid"><div><h3>外部测试　/　方法类 F1</h3>${bar('关键词',keyword)}${bar('逻辑回归',model)}<p>1,861 条引文中有 605 条方法引用。F1 差值的 95% 区间为 ${ci.map(x=>(100*x).toFixed(1)).join(' 至 ')} 个百分点。</p></div><div><h3>分类器给出了哪些补查线索？</h3><p>在 ${tested} 个受测窗口中，分类器标出 ${flagged} 个。对应论文中有 ${ids.length} 篇未被 E 组认定为采用，可优先补查。分类器独立于五组决策，F1 衡量引用意图分类。</p>${go('#agent/papers/priority','查看 '+ids.length+' 篇待补查论文 →')}</div></div>`)
}
function validate(){
 const c=data.schema,a=data.span,b=data.short,r=data.roles.actions_E;
 const t=data.summary.stats,e=t['E.decision'],d=t['D.decision'],routes=data.summary.routes_E;
 const rows=['raw_audit','cues_audit'].map((id,i)=>{const v=data.stats.find(x=>x.study===id&&x.mode==='E');return [i?'统一线索':'原文子集',v.papers,v.windows,v.calls,v.use,fmt(v.tokens)]});
 rows.push(['按版本分配',e.papers,e.read,e.requests,e.retained_use,fmt(e.tokens)]);
 const band=[['原文',routes.sjtu],['线索',routes['sjtu-cues']],['纯规则',routes.rule]];
 const plot=`<section class="rv-study"><div class="rv-top"><h3>有核心判断的论文 <small>／ 共 44 篇</small></h3><div class="rv-switch" role="group" aria-label="比较复查阶段"><button type="button" data-check="decision" aria-pressed="false">停止时</button><button type="button" data-check="same_reads" aria-pressed="true">同窗复查后</button></div></div>
 <div class="rv-grid"><div class="rv-plot" aria-live="polite">${['D','E'].map(mode=>`<div class="rv-line" data-mode="${mode}"><span>${mode}　${sNames[mode]}<small>读 ${t[mode+'.decision'].read} 窗</small></span><div class="rv-dots" aria-hidden="true">${Array.from({length:t[mode+'.same_reads'].retained},()=>'<i></i>').join('')}</div><strong></strong></div>`).join('')}
 <div class="rv-key"><span>实验采用</span><span>其他核心判断</span><span>复查补回</span></div></div>
 <div class="rv-find"><h3 id="reviewFinding"></h3><p id="reviewWhy"></p>${reviewPapers().map(p=>{const k=Object.values(p.core)[0][0];return `<a href="#graph/${p.id}/${p.modes.E.steps.findIndex(s=>s.read===k)+1}"><b>${esc(after(p))}</b><span>${p.id}　·　p.${p.windows[k].page} ↗</span></a>`}).join('')}</div></div></section>`;
 const setReview=which=>{
  const final=which==='same_reads';
  page.querySelectorAll('[data-check]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.check===which)));
  page.querySelectorAll('.rv-line').forEach(el=>{
   const m=el.dataset.mode,s=t[m+'.'+which],orig=t[m+'.decision'];
   el.querySelector('strong').textContent=s.retained+' 篇';
   el.querySelectorAll('i').forEach((dot,i)=>dot.className=i<s.retained_use?'adopt':i<orig.retained?'other':i<s.retained?'gain':'')
  });
  $('#reviewFinding').textContent=final?'E 组补回两篇，采用仍为 3 篇':'停止时，两组都认定 3 篇采用';
  $('#reviewWhy').textContent=final?'沿用已读窗口，复查分别找到了对提示策略的评价和综述版本的沿革。':'E 组保留 5 篇核心判断，D 组保留 4 篇。下面两篇在 E 组停止时暂缓判断。'
 };
 page.innerHTML=tabs(['compare','validation'],'validation')+`<header class="rv-title"><h2>读过同一段原文，复查改变了什么？</h2><p class="intro">五组从同一批 44 篇论文出发，每篇最多读 3 个窗口。切换阶段，查看 D、E 两组如何使用各自已经读过的证据。</p></header>`+plot+
 supplementPanel()+box('44 篇中，E 组在 '+e.model_papers+' 篇上调用了模型',`<div class="rv-grid"><div><div class="rv-band">${band.map(([k,n])=>`<span style="flex:${n}">${n}</span>`).join('')}</div><div class="rv-band-key">${band.map(([k,n])=>`<span>${k} ${n} 篇</span>`).join('')}</div><p>11 篇指定版本允许发送原文，另外 33 篇仅允许发送有序词类线索。17 篇全程由规则处理。</p></div><div><h3>每步都问模型，还是有疑问再问？</h3><p>D 组发起 ${d.requests} 次咨询，E 组 ${e.requests} 次。按组单独统计，E 组少用 ${d.requests-e.requests} 个请求、${fmt(d.tokens-e.tokens)} Token。两组各自读到 69 处显式引文中的 54 处。</p>${go('#agent/compare','对照五组阅读轨迹 →')}</div></div>`)+
 details('输入对照　·　发原文和发线索，判断有何变化？',tab(['E 组输入范围','论文','阅读量','请求','采用判断','Token'],rows,2)+note('交大 deepseek-chat 只收到已读部分。原文子集包含在统一线索组中。限定同一批 11 篇论文，改发线索后读 25 窗、发 18 个请求、判定采用 1 篇。3 篇的阅读路径发生变化。'))+
 details('咨询与执行　·　57 次咨询中，有 5 次由规则改变动作',tab(['E 组动作','发生次数'],Object.entries(r).map(([k,v])=>[esc(k),v]))+note('候选或预算耗尽的 21 次停止属于强制结束。另有 8 步更改了判断标签，动作与标签的改动可能重叠。'))+


 box('读到正确位置之后，还要核对原句',tab(['独立检查','观测','能说明什么'],[
 ['显式引文','共 69 处，E 读到 54 处，复核后使用 7 处','位置覆盖，不等同于语义判断正确'],
 ['原文遮挡',go('#agent/replay/M251011919/3/E','查看第 7 页原窗'),'固定三窗和空历史，遮挡第 7 页 05 窗后，模型从采用及落败改为暂缓。程序另行核对比较对象。'],
 ['原文定位',`自由摘录 ${b.anchored}/${b.tests}，选编号 ${a.anchored}/${a.tests}`,'提示词和输出格式同时改变，无法单独归因'],
 ['多窗正逆序',`角色与窗口都相同 ${a.both}/${a.pairs} 篇`,'同篇所有候选同时可见，单列于三窗对照之外'],
 ['撤去依据','24 次撤去，22 次撤回判断，2 次找到其他依据','检验对证据变化的响应'],
 ['措辞改写','13 次最小改写符合预定行为','程序行为测试，不能外推准确率']
 ]))+
 details('不同预算的阅读轨迹　·　11 篇原文，编号协议',note('只变更可读窗口数量，使用 indexed 对照协议。该协议和主调查 audit 的核查策略不同。')+tab(['每篇上限','策略','阅读量','请求','判为采用','Token'],data.stats.filter(x=>x.study.startsWith('raw_budget')||x.study==='raw_indexed').sort((u,v)=>(Number(u.study.slice(-1))||3)-(Number(v.study.slice(-1))||3)).map(v=>[Number(v.study.slice(-1))||3,v.mode+' '+sNames[v.mode],v.windows,v.calls,v.use,fmt(v.tokens)])))+
 classifier()+
 box('异常、用量和未解决事项',`<p>五组共 445 步，其中 232 步涉及模型，共用 94 条独立请求，格式均合规。独立的片段编号压力测试中，${c.unique_states} 个状态返回不合规字段，因共享请求影响 ${c.affected_decisions} 处决策。C 放弃作答，D 与 E 记录规则接管。四次补验仍将后续步写为初始化，限制可选状态后另 ${c.format_rechecked} 次通过。原始记录不作替换。</p>
 <p>${data.scheduled} 项实验及单列的 ${c.fresh_receipts} 次格式补验，合计 ${data.cost.sjtu} 个独立请求、${fmt(data.cost.total_tokens)} Token。统计范围为本包的交大调用记录。网页仅回放主实验中的实际请求，不接收密钥或发起模型调用。</p>
 <div class="callout"><b>语义核验仍待完成。</b> 采用、评价、扩展与身份对应仍有不确定性。这些数量统计的是系统判断。</div>`);
 page.querySelectorAll('[data-check]').forEach(btn=>btn.onclick=()=>setReview(btn.dataset.check));
 setReview('same_reads');
 if(location.hash==='#agent/validation/followup')requestAnimationFrame(()=>{
  const panel=$('#supplement');
  if(panel?.open&&location.hash==='#agent/validation/followup'){
   panel.querySelector('summary').focus({preventScroll:true});
   panel.scrollIntoView({block:'start'})
  }
 });
 saveRows('实验核查_输入对照',['范围','论文','读窗','请求','采用','Token'],rows);
}
const opts=(id,arr,label)=>`<label>${label}<select id="${id}" aria-label="${label}">${arr.map(([k,v])=>choice(k,v,'all')).join('')}</select></label>`;
function listing(place,initial=''){
 const pub=place==='selection',pool=place==='pool';
 const state={no_supported_link:'缺少支持的全文链接',year:'年份过滤',both:'正文与书目匹配',ref_only:'仅有书目',no_binding:'未可靠绑定'};
 const decisions={selected:'主调查入选',not_selected:'进入比较，未入选',outside_pool:'候选池外',identifier_review:'标识符待核',identity_unresolved:'身份未确定'};
 const options=pub?[['all','185 条记录'],['47','有资格的 47 篇'],['30','进入前 30 篇'],...Object.entries(decisions)]:pool?[['all','全部记录'],...Object.entries(state)]:[['all','全部论文'],['used','实验采用'],['core','核心判断'],['review','仅介绍或转述'],['pending','暂缓判断'],['joint','合引待定'],['unclear','未形成判断'],['priority','分类器补查线索'],['person','已匹配身份'],['rule','只用规则'],['sjtu','传原文'],['sjtu-cues','传线索']];
 const preset=(!pub&&!pool&&['joint','unclear','priority','used','pending'].includes(initial))?initial:'';
 if(preset)initial='';
 const tabsHere=pub?'':tabs(['papers','pool'],place);
 const title=pool?'从 153 条候选到 44 篇施引论文':pub?'逐项查看 185 条发表记录':'44 篇论文的证据与回放';
 const text=pool?'98 条缺少系统支持的全文链接，3 条年份不符。52 篇完成全文解析，4 篇仅有书目，4 篇未可靠绑定。未进入主调查的用途未知。':pub?'排名先看身份置信度、主题命中、年均被引，再用年份和作品编号处理并列。被引量为采集时快照。':'实验采用计入核心判断。30 篇暂缓中，20 篇合引待定，10 篇未形成具体判断。点选窗口可回放对应步骤。';
 const root=pub?$('#catalog'):page;
 const stages=pub?'':pool?`<ol class="funnel">
  <li><strong>${data.scope.length}</strong>施引候选</li><li><strong>${data.scope.filter(x=>['both','ref_only','no_binding'].includes(x.status)).length}</strong>全文解析</li><li><strong>${ranked.length}</strong>正文与书目匹配</li></ol>`:
  `<div class="evidenceLens" aria-label="按证据类型快速筛选">${[['used','实验采用',p=>!!p.core.U],['core','核心判断',p=>tagged(p.core)],['review','仅介绍或转述',p=>!tagged(p.core)&&tagged(p.more)],['pending','暂缓判断',p=>!tagged(p.core)&&!tagged(p.more)]].map(([k,label,fn])=>`<button data-filter="${k}" aria-pressed="false"><b>${ranked.filter(fn).length}</b>${label}</button>`).join('')}<a href="#graph">浏览全图 ↗</a></div>`;
 root.innerHTML=tabsHere+`<h2>${title}</h2>${stages}${note(text)}<div class="filters"><input id="keyword" aria-label="检索记录" type="search" placeholder="题名、编号或关键词" value="${esc(initial)}">${pub?'':opts('target',[['all','全部'],['maps','MAPS'],['survey','领域适应综述']],'作品')}${opts('filter',options,'筛选')}<b id="hitCount" aria-live="polite"></b></div><div id="grid"></div>`;
 const head=pub?['规则名次','题名','年份','总被引','年均','推荐分','取舍']:pool?['代表作','题名','年份','处理结果','入口']:['论文与编号','模型输入','已读窗口','复核结果','署名核对','回查'];
 if(preset)$('#filter').value=preset;
 const src=pub?[...data.works].sort((a,b)=>(a.s2_pool_rank||999)-(b.s2_pool_rank||999)):pool?data.scope:ranked;
 const draw=()=>{
  const q=$('#keyword').value.toLowerCase().trim(),f=$('#filter').value,t=$('#target')?.value||'all';
  const matches=src.filter(r=>{
   if(t!=='all'&&r.target!==t)return false;
   if(q&&![r.id,r.work_id,r.title,r.year,r.hash,r.doi,r.review_status,r.core?after(r):'',...(r.authors||[]),entry[r.id],names[r.target],...(r.profiles||[]).map(k=>k.person)].join(' ').toLowerCase().includes(q))return false;
   if(f==='all')return true;
   if(pub)return ['30','47'].includes(f)?!!r.s2_pool_rank&&r.s2_pool_rank<=Number(f):r.decision===f;
   if(pool)return r.status===f;
   if(f==='priority')return data.followUp.ids.includes(r.id);
   if(f==='joint')return r.review_status.includes('并列引文');
   if(f==='unclear')return r.review_status.includes('未形成');
   return f==='used'?!!r.core.U:f==='core'?tagged(r.core):f==='review'?!tagged(r.core)&&tagged(r.more):f==='pending'?!tagged(r.core)&&!tagged(r.more):f==='person'?r.profiles.length:(r.modes.E.engine||'rule')===f
  });
  $('#hitCount').textContent=matches.length+' / '+src.length;
  root.querySelectorAll('.evidenceLens button').forEach(el=>el.setAttribute('aria-pressed',el.dataset.filter===f));
  const body=matches.map(r=>{
   if(pub)return [r.s2_pool_rank||'—',`<div class="shrink">${link('https://openalex.org/'+r.work_id,r.title)}<br><small>${esc(r.work_id)}</small></div>`,r.year||'—',r.citations??'—',r.annual?.toFixed(2)??'—',r.s2_pool_rank&&r.s2_pool_rank<=30?r.model_support:'—',decisions[r.decision]];
   if(pool)return [names[r.target],esc(r.title),r.year==='0'?'未知':r.year,state[r.status],r.id&&papers[r.id]?go(plink(papers[r.id]),'回放'):r.url?link(r.url,'论文'):r.doi?link('https://doi.org/'+r.doi,'DOI'):'—'];
   const a=r.modes.E;
   return [`<div class="rowlink shrink">${go(plink(r),r.title)}<small>${r.id}　·　${names[r.target]}　${go('#graph/'+r.id,'图谱 ↗')}${supplementLink(r,true)}</small></div>`,routeName(a.engine),`<span class="miniPath">${a.steps.map((k,i)=>`<a href="${plink(r,'E',i+1)}" title="${where(r,k.read)}">${k.read}</a>`).join('')}</span>`,`<span class="resultKey ${r.core.U?'positive':tagged(r.core)?'further':tagged(r.more)?'related':'open'}">${esc(r.review_status.includes('并列引文')?'暂缓 · 合引待定':after(r))}</span>`,esc(r.profiles.map(x=>x.person).join('、')||(r.lookup?'未匹配':'—')),ext(r.url+'#page='+r.ref,'书目 '+r.ref)]
  });
  $('#grid').innerHTML=tab(head,body);
  if(body.length>12){
   const shell=$('#grid'),lines=Array.from(shell.querySelectorAll('tbody tr')),size=12,total=Math.ceil(lines.length/size);
   const panel=document.createElement('div');
   panel.className='rv-pager';
   panel.innerHTML=`<span role="status"></span><button type="button" data-move="-1">← 上一页</button><button type="button" data-move="1">下一页 →</button><button type="button" id="rvAll">展开全部</button>`;
   shell.prepend(panel);
   let cursor=0,unfold=false;
   const paginate=()=>{
    lines.forEach((row,i)=>row.hidden=!unfold&&Math.floor(i/size)!==cursor);
    panel.querySelector('span').textContent=unfold?'共 '+lines.length+' 条':'第 '+(cursor+1)+' / '+total+' 页　·　'+(cursor*size+1)+'–'+Math.min(lines.length,(cursor+1)*size)+' 条';
    panel.querySelectorAll('[data-move]').forEach(btn=>{const dest=cursor+Number(btn.dataset.move);btn.disabled=unfold||dest<0||dest>=total});
    $('#rvAll').textContent=unfold?'分页查看':'展开全部';
    shell.querySelector('.paperTable').scrollLeft=0;
   };
   panel.onclick=ev=>{const el=ev.target.closest('button');if(!el)return;
    if(el.id==='rvAll')unfold=!unfold;else cursor=Math.max(0,Math.min(total-1,cursor+Number(el.dataset.move)));
    paginate();if(panel.getBoundingClientRect().top<85)panel.scrollIntoView({block:'start'})
   };
   paginate()
  }
  const output=matches.map(r=>pub?[r.s2_pool_rank,r.title,r.year,r.citations,r.annual,r.s2_pool_rank&&r.s2_pool_rank<=30?r.model_support:'',decisions[r.decision],r.work_id]:pool?[names[r.target],r.title,r.year==='0'?'未知':r.year,state[r.status],r.url||(r.doi?'https://doi.org/'+r.doi:''),r.id]:[r.title,routeName(r.modes.E.engine),r.modes.E.steps.map(k=>k.read).join(' → '),after(r),r.profiles.map(k=>k.person).join('、'),r.url+'#page='+r.ref,r.id,r.review_status,r.hash]);
  saveRows(title,[...head,'编号',...(!pub&&!pool?['复查状态','PDF SHA-256']:[])],output)
 };
 $$('#page .filters select').forEach(o=>o.onchange=draw);$('#keyword').oninput=draw;
 root.querySelectorAll('.evidenceLens button').forEach(el=>el.onclick=()=>{
  const f=$('#filter');f.value=f.value===el.dataset.filter?'all':el.dataset.filter;draw()
 });
 localReset=()=>{ $('#keyword').value='';$$('#page .filters select').forEach(o=>o.value='all');draw()};draw()
}

function selection(work){
 const names2=['总被引排序','规则补足主题','模型匿名推荐','模型推荐与规则组合'];
 const works=Object.fromEntries(data.works.map(r=>[r.work_id,r]));
 page.innerHTML=`<h2>两篇代表作，分别追踪方法采用与领域沿革</h2>
 <ol class="funnel selectSteps"><li><strong>${data.works.length}</strong>发表记录</li><li><strong>47</strong>具备候选资格</li><li><strong>30</strong>进入候选池</li><li><strong>435</strong>组配对</li><li><strong>02</strong>篇入选</li></ol><p class="intro">结合教师主页、论文署名与版本信息，确认 3 篇、另有 44 篇高置信。两两配对后，先比主题覆盖和类型互补，再比推荐分。</p><div class="leaf">${data.selected.map((r,i)=>{const v=works[r.work];return `<article class="level"><div class="eyebrow">${i?'He 等　/　2024　·　MAPS':'Chu 与 Wang　/　2020　·　领域适应综述'}</div><h3>${link(r.site,r.title)}</h3><p>${i?'以多方面提示和选择策略为切入点，追查实验采用与比较表现。':'聚焦机器翻译的领域适应，追查综述沿革与方法出处。'}</p><p><b>规则排名 ${v.s2_pool_rank}</b>　被引 ${v.citations}　年均 ${v.annual.toFixed(2)}　模型推荐 ${v.model_support} 分</p><div class="selection-link"><small>${r.candidates} 条施引候选</small>${go('#graph/'+(i?'maps':'survey'),'查看 '+(i?38:6)+' 篇施引论文 →')}</div></article>`}).join('')}</div>
 <div class="callout"><b>主方案 S4</b>　模型推荐时只收到匿名题名和关键词。五轮分别给前五名 5 至 1 分，另用 8 个请求给 47 篇作品标注主题和贡献类型。程序依次比较主题覆盖、类型互补、推荐分、交叉支持的主题、身份确认数和年均被引。优先级靠前的条件相同时才看下一项。</div>`+
 note('MAPS 没有推荐分，靠主题覆盖与互补性入选。两篇覆盖机器翻译、领域适应与多方面提示，未覆盖时态一致性。只撤去模型推荐分时，综述被实例加权论文替换。不同研究目标可能得到不同组合。')+
 box('四种选作方式',tab(['策略','候选','入选作品','被引总计','请求','Token'],data.choices.map((v,i)=>[v.method+'　'+names2[i],v.eligible_pool,v.titles.map(x=>esc(x)).join('<br>'),v.summed_citations,v.calls,fmt(v.tokens)]),3)+note('S2 和 S4 选作一致。S1 与 S3 选择了其他作品，只对相应文献单列检索与定位。它们没有沿用主调查的 44 篇论文。'))+
 details('核查模型五轮推荐的顺序与积分',data.ranks.map((arr,i)=>details('第 '+(i+1)+' 轮',tab(['积分','题名'],arr.map((v,j)=>[5-j,esc(works[v].title)])))).join(''))+
 `<div id="catalog" class="panel"></div>`;
 listing('selection',work||'');
 if(work)$('#catalog').scrollIntoView({block:'start'});
}
let atlas;
function graph(id,step){
 if(!atlas)atlas=createCitationAtlas({supplementLink,data,ranked,entry,names,kinds,hero,after,quoted,esc,link,go,pick,plink,saveRows,labels,last,versionName});
 atlas.draw(id,step);
}

function report(){
 const core=ranked.filter(p=>tagged(p.core)),rows=core.map(p=>[names[p.target],go('#graph/'+p.id,p.title),after(p),keyList(p.core).map(c=>esc(labs[c])+'　'+p.core[c].map(k=>ext(p.url+'#page='+p.windows[k].page,'p.'+p.windows[k].page+' · '+k)).join('、')).join('<br>'),p.profiles.map(v=>esc(v.person)).join('、')||'—']);
 const exp=[];
 for(const p of ranked)for(const [c,ar]of Object.entries({...p.core,...p.more}))for(const k of ar)exp.push([p.id,names[p.target],p.title,labs[c],k,p.windows[k].page,p.url+'#page='+p.windows[k].page,p.url+'#page='+p.ref,p.profiles.map(v=>v.person).join('、'),p.windows[k].sha]);

 // One paper occupies one bar. The full set of overlapping labels stays in the evidence table and CSV.
 const classes=new Map([['U','实验采用'],['G','策略评价'],['H','综述沿革'],['F','简称冲突'],['intro','仅介绍或转述'],['hold','暂缓判断']]);
 const grouped=new Map([...classes.keys()].map(k=>[k,[]]));
 for(const p of ranked){
  const key=['U','G','H','F'].find(k=>p.core[k])||(tagged(p.core)?'other':tagged(p.more)?'intro':'hold');
  if(!grouped.has(key)){classes.set(key,'其他核心判断');grouped.set(key,[])}
  grouped.get(key).push(p);
 }
 const max=10*Math.ceil(Math.max(...[...grouped.values()].map(list=>list.length))/10);
 const bars=[...grouped].map(([key,list])=>{
  const pct=(100*list.length/ranked.length).toFixed(1);
  const papers=list.map(p=>`<a href="#graph/${esc(p.id)}"><span>${esc(p.title)}</span><small>${esc(names[p.target])} ↗</small></a>`).join('');
  return `<details name="fx-group" class="fx-group fx-cat-${key}">
    <summary class="fx-line"><span class="fx-category">${classes.get(key)}</span><span class="fx-track" aria-hidden="true"><i style="width:${100*list.length/max}%"></i></span><b>${list.length}</b><span class="fx-pct">${pct}%</span></summary>
    <div class="fx-works">${key==='hold'?`<div class="holdLinks">${go('#agent/papers/joint','20 篇合引待定')}${go('#agent/papers/unclear','10 篇未形成具体判断')}</div>`:''}${papers}</div>
   </details>`;
 }).join('');
 const uses={
  M251011919:['推理训练','生成训练材料'],
  M250304554:['CompTra','低资源翻译对照'],
  M250709259:['幽默翻译','设为比较基线']
 };
 const teams=new Map();
 for(const p of grouped.get('U').filter(p=>p.target==='maps')){
  const key=JSON.stringify([...p.authors].sort());
  if(!teams.has(key))teams.set(key,[]);
  teams.get(key).push(p);
 }
 const cases=[...teams.values()].sort((a,b)=>b.length-a.length).map(group=>{
  const first=group[0];
  const works=group.map(p=>{
   const [task,role]=uses[p.id]||[entry[p.id]||p.id,'实验采用'];
   const loc=[...new Set(p.core.U.map(k=>p.windows[k].page))].join('、');
   const lastRead=p.modes.E.steps.findLastIndex(step=>p.core.U.includes(step.read));
   return `<a class="fx-paper" href="${plink(p,'E',lastRead<0?p.modes.E.steps.length:lastRead+1)}" title="${esc(p.title)}"><b>${esc(task)}</b><span>${esc(role)}</span><small>第 ${loc} 页 →</small></a>`
  }).join('');
  return `<div class="fx-team"><div class="fx-authors" title="${esc(first.authors.join('、'))}"><strong>${esc(first.authors[0])} 等</strong><small>${first.authors.length} 人 · ${group.length} 篇</small></div><div class="fx-branches">${works}</div></div>`
 }).join('');
 const used=[...teams.values()].flat().length;
 const maps=ranked.filter(p=>p.target==='maps').length;
 page.innerHTML=`<section class="fx-findings" aria-labelledby="fx-head">
   <h2 id="fx-head"><span><em>${used} 篇</em>论文在实验中采用 MAPS，</span><span>来自 <em>${teams.size} 组</em>作者</span></h2>
   <p class="fx-intro">追踪上海交通大学王瑞老师两篇代表作在 2020 至 2026 年的后续引用。正文与书目均匹配的论文中，<a href="#graph/maps">${maps} 篇引用 MAPS</a>，<a href="#graph/survey">${ranked.length-maps} 篇引用领域适应综述</a>。</p>
   <div class="fx-figures">
    <section aria-labelledby="fx-a">
     <div class="fx-legend"><h3 id="fx-a">${ranked.length} 篇论文的同窗复查结果</h3><small>点选类别查看论文</small></div>
     <div class="fx-line fx-axis" aria-hidden="true"><span>主结论</span><span>${Array.from({length:4},(_,i)=>`<i>${Math.round(i*max/3)}</i>`).join('')}</span><span>篇数</span><span>占比</span></div>
     ${bars}
     <p class="fx-caption">每篇按主结论计一次。前四类共 ${core.length} 篇，含 1 篇简称冲突。</p>
    </section>
    <section aria-labelledby="fx-b">
     <div class="fx-legend"><h3 id="fx-b">一篇生成训练材料，两篇用于对照</h3><small>点选案例回放</small></div>
     <div class="fx-tree">${cases}</div>
     <p class="fx-caption">推理训练与 CompTra 的三位作者相同，署名顺序不同。</p>
    </section>
   </div>
   <div class="fx-history"><b>混合微调的出处</b><span>在主调查之外继续回查参考文献 [20]，方法的提出可追溯到 2017 年原作。</span>${go('#impact','回查原论文 →')}</div>
  </section>`+
 reviewStrip()+supplementPanel()+box('逐条核对判断与出处',tab(['目标','施引论文','复核结论','证据页','核对过的署名'],rows)+note('点选论文可定位到图谱中的证据窗口。同一篇可支持多项判断，比较结论仅限原论文任务。主调查未确认方法扩展。'))+
 box('证据触发的作者身份回查',`<p>按需组共触发 6 次署名回查，阅读过程中 4 次，同窗复查后 2 次。以下 3 篇能用存档中的公开资料交叉确认。研究团队参与的证据不足以说明个人态度。</p>`+core.filter(p=>p.profiles.length).map(p=>details(esc(p.profiles[0].person)+'　'+esc(entry[p.id]||p.id),link(p.url+'#page=1','论文首页')+lookup(p))).join(''))+
 box('调查范围和未决事项',`<p>索引日期 ${esc(data.snapshot)}。153 条候选中有 52 篇取得可解析全文，44 篇纳入主调查。上游检索、未取得全文、未读窗口和作者身份材料都会影响结论。全部为程序记录，未完成人工语义核验。</p>
 <p>选作 S4 与按需 E 合计 ${data.chain.sjtu} 个不同请求、${fmt(data.chain.total_tokens)} Token。E 读了 86 窗，覆盖 69 个可定位标记中的 54 个，复核未增加阅读。</p>`)+
 `<div class="navend">${go('#agent/pool','查看全部候选去向 →')}${go('#agent/validation','核对实验与限制 →')}${go('#impact/community','开源与社区证据 →')}</div>`;
 if(location.protocol==='file:'&&new URLSearchParams(location.search).has('preview')){
  page.insertAdjacentHTML('beforeend','<div class="localFiles"><b>本地答辩材料</b><a href="../答辩材料/中文调研报告.html" target="_blank" rel="noopener">原包调研报告 ↗</a><a href="../答辩材料/ScholarInsight_五分钟答辩.pptx" download>五分钟答辩 PPT ↓</a><a href="../答辩材料/五分钟讲稿与答辩问答.docx" download>讲稿与问答 ↓</a><a href="../答辩材料/ScholarInsight_代码与实验.zip" download>代码与实验 ↓</a></div>')
 }
 saveRows('结构化证据索引',['编号','代表作','施引论文','类别','窗口','页码','原文','书目','署名核验','本窗 SHA-256'],exp)
}

const refs=(source,items)=>items.map(k=>{
 const t=source[k];return ext(t.source||t.url,k+'　'+(t.action||t.title)+'　'+(t.loc||(t.page!=='0'?'第 '+t.page+' 页':'主页')))
}).join('<br>');
const isLocal=location.protocol==='file:'&&new URLSearchParams(location.search).get('preview')==='1';
const imageLink=(key,label='原文截图')=>isLocal?`<a class="rv-scan" data-image="${key}" href="../答辩材料/证据截图/${key}.png" target="_blank" rel="noopener">${label} ↗</a>`:'';
page.addEventListener('click',e=>{
 const a=e.target.closest('a[data-image]');
 if(!isLocal||!a||e.ctrlKey||e.metaKey||e.shiftKey)return;
 e.preventDefault();
 const dlg=document.createElement('dialog');
 dlg.className='rv-preview';
 dlg.setAttribute('aria-label','存档原文截图');
 dlg.innerHTML=`<form method="dialog"><b>${esc(a.textContent.replace(' ↗',''))}　/　${esc(a.dataset.image)}</b><a href="${esc(a.href)}" target="_blank" rel="noopener">查看原图 ↗</a><button>关闭　×</button></form><img alt="${esc(a.dataset.image)} 归档证据" src="${esc(a.href)}">`;
 document.body.appendChild(dlg);dlg.addEventListener('close',()=>dlg.remove(),{once:true});
 dlg.addEventListener('click',ev=>{if(ev.target===dlg)dlg.close()});
 dlg.showModal()
});
function switches(name,labels,active,title){
 return `<div class="rv-options" role="group" aria-label="${title}">${labels.map((lab,i)=>`<button data-${name}="${i}" type="button" aria-pressed="${active===i}">${lab}</button>`).join('')}</div>`
}
function bindTrace(){
 const tests=data.tests;
 const src=(id,label)=>ext(tests[id].source,label);
 const tracker=i=>{
  const v=data.attribution[i],has=k=>v.reads.some(x=>x.evidence.includes(k));
  const nodes=[
   ['施引论文　/　Dixit 等','起点','引用归属','论文把混合微调的提出归给 Chu 和 Wang。书目指向两人的 2020 年综述。',src('D1','原句 p.4')+'　'+src('D9','书目 p.33')+'　'+imageLink('08-D1','归属截图')],
   !has('S1')?['下一步　/　综述','02','待读','查看综述如何描述方法的来源。',null]:['综述　/　Chu &amp; Wang','2020','追到 [20]',has('S3')?'综述将方法的提出归于文献 [20]。书目指向 Chu、Dabre 与 Kurohashi 的论文。':'综述把方法归于文献 [20]。撤去带编号的书目条目后，无法将编号对应到具体论文。',src('S1','原句 p.6')+'　'+(has('S3')?src('S3','[20] p.11')+'　':'')+imageLink('08-S1','原句截图')+(has('S3')?'　'+imageLink('08-S2','书目截图'):'')],
   has('P1')?['原作　/　Chu、Dabre 与 Kurohashi','2017','找到提出句','三位作者在首页明确提出混合微调。2020 年综述的贡献是介绍和传播这项方法。',src('P1','原作 p.1')+'　'+imageLink('08-P1','提出句截图')]:
    has('P2')?['原作　/　Chu、Dabre 与 Kurohashi','2017','缺少提出句','已找到早期论文。撤去明确提出该方法的原句后，暂缓确认提出者。','已撤去 P1']:
    ['下一步　/　早期论文','03',i===3?'停止追查':'待读',i===3?'没有可靠的书目对应，无法进入下一篇。':'核对原作首页与提出方法的原句。',null]
  ];
  page.querySelectorAll('[data-budget]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.budget)===i));
  $('#traceRoute').innerHTML=nodes.map(([cap,year,verb,text,links])=>`<li class="${links?'':'blocked'}"><div class="trailCap">${cap}</div><h3>${year} <em>${verb}</em></h3><p>${text}</p><div>${links||'尚未读取'}</div></li>`).join('');
  $('#traceResult').innerHTML=`<b>已读 ${v.reads.length} 篇</b><span>${esc(v.decision)}</span>${i<2?' <button type="button" id="advanceBudget">继续读下一篇 →</button>':i>2?' <button type="button" id="advanceBudget">恢复完整材料 →</button>':''}`;
  const advance=$('#advanceBudget');
  if(advance)advance.onclick=()=>{const next=i>2?2:i+1;tracker(next);page.querySelector('[data-budget="'+next+'"]').focus({preventScroll:true})}
 };
 const byline=i=>{
  const items=data.bylineTrials[i];
  page.querySelectorAll('[data-byline]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.byline)===i));
  $('#bylineResult').innerHTML=items.map((x,j)=>`<p><b>${j?'身份关联':'实验使用'}</b>${esc(x.finding)}</p>`).join('')
 };
 page.querySelectorAll('[data-budget]').forEach(b=>b.onclick=()=>tracker(Number(b.dataset.budget)));
 page.querySelectorAll('[data-byline]').forEach(b=>b.onclick=()=>byline(Number(b.dataset.byline)));
 tracker(2);byline(0)
}


function impact(caseIndex){
 const tests=data.tests,extra=data.extra;
 const withdrawals=data.withdrawals;
 page.innerHTML=tabs(['impact','community'],'impact')+`<h2>谁提出了混合微调？从一次引用追到原作</h2>
 <p class="intro">从第一篇论文开始，逐篇追查出处。也可以撤去书目或原句，看结论能否成立。这组回放独立于 44 篇主调查。</p>
 ${switches('budget',['只读施引论文','加读综述','三篇完整','撤去书目 [20]','撤去原作提出句'],2,'追查范围与撤回条件')}
 <ol id="traceRoute" class="trail" aria-label="混合微调的三篇论文追查路径"></ol>
 <div id="traceResult" aria-live="polite"></div>`+
 box('谁用过 MAPS？谁在原方法上做了扩展？',`<div class="leaf casePair"><article class="level"><h3>刘挺参与的团队是否使用了 MAPS 候选译文进行重排序？</h3>
 <p>将论文中的 He 等人与书目题名对应，再核对共同署名、哈工大教师主页和中国计算机学会会士名单。</p>
 ${switches('byline',['材料齐全','撤去会士名单','撤去实验原句'],0,'使用与身份核对')}
 <div id="bylineResult" aria-live="polite"></div>
 ${imageLink('08-L3','重排序实验')}　${imageLink('08-F1','会士名单')}
 ${details('正文、书目、署名与身份来源',refs(tests,['L2','L3','L9','L1','H1','F1']))}</article>
 <article class="level"><h3>澳门大学与 DeepTranx 将 MAPS 扩展到文档级翻译</h3>
 <p>NovelTrans 团队肯定了 MAPS 理解语篇关系的能力，并实现了面向文学翻译的 d-MAPS。论文也指出，文档级改造可能破坏长距离依赖。</p>
 <div class="rv-method"><span>句子级提示</span>→<span>文档级扩展</span>→<span>长距离依赖风险</span></div>
 <p>这项扩展来自专项补查，单独展示，未计入主调查的三篇采用。</p>
 ${ext(extra.N4.url,'实现 p.2')}　${ext(extra.N5.url,'局限 p.4')}　${go('#impact/case/1','查看撤回实验 →')}
 ${isLocal?'<p>'+imageLink('08-N2','原作评价')+'　'+imageLink('09-N4','方法实现')+'　'+imageLink('08-N4','局限原句')+'</p>':''}</article></div>`)+
 box('撤去关键证据，哪一部分判断会改变？',`<p>选择案例，切换原材料和撤回实验。结论来自保存的五组专项记录，切换时不发起新的模型请求。</p>
 <div class="lineup"><label class="labeltxt">案例<select id="withdrawItem">${withdrawals.map((v,i)=>choice(i,v.name,0)).join('')}</select></label>
 <div class="pillsChoice"><button type="button" id="present" aria-pressed="true">保留材料</button><button type="button" id="removeFact" aria-pressed="false">撤去关键材料</button></div></div>
 <div id="verdict" class="callout" aria-live="polite"></div><div id="factSources"></div>
 ${note('Google 与 NovelTrans 属于论文中的研究或实验。企业参与署名、论文实现和产品上线是不同事实。CompTra 与主调查重合，避免重复计数。')}`)+
 `<div class="navend">${go('#agent/report','返回主调查结论')}${go('#impact/community','查代码、数据卡和传播记录 →',true)}</div>`;
 bindTrace();
 let removed=false;
 if(/^[0-4]$/.test(caseIndex))$('#withdrawItem').value=caseIndex;
 function draw(){
  const v=withdrawals[Number($('#withdrawItem').value)],key=v.evidence,source=extra[key];
  $('#present').setAttribute('aria-pressed',!removed);$('#removeFact').setAttribute('aria-pressed',removed);
  $('#verdict').innerHTML=`<b>${removed?'撤去':'保留'} ${esc(key)}　${esc(source.action)}　</b>${esc(removed?v.without:v.supported)}`;
  $('#factSources').innerHTML=(!removed&&['G4','B3','N4'].includes(key)?imageLink('09-'+key,'关键材料截图'):'')+details('回看关键材料与其余来源　·　'+esc(v.name),refs(extra,keyList(extra).filter(k=>k[0]===key[0])))
 }
 $('#withdrawItem').onchange=()=>{removed=false;draw()};
 $('#present').onclick=()=>{removed=false;draw()};$('#removeFact').onclick=()=>{removed=true;draw()};draw();
 if(/^[0-4]$/.test(caseIndex))$('#withdrawItem').scrollIntoView({block:'center'});
 saveRows('专项撤回实验',['案例','撤回编号','保留关键材料','撤去后','关键材料定位','原始链接'],withdrawals.map(v=>[v.name,v.evidence,v.supported,v.without,extra[v.evidence].loc,extra[v.evidence].url]))
}
function community(){
 const x=data.extlinks,r=data.extra,allCards=[...data.cards.map(c=>({...c,origin:'论文链接'})),...x.more.map(c=>({...c,origin:'仓库补查',result:'单独列为生成方法'}))];
 const counts=data.catalog;
 page.innerHTML=tabs(['impact','community'],'community')+
 `<h2>CompTra 的 MAPS 分支如何构造三类提示</h2>
 <p class="intro">核对关键词、示例和主题三类提示的源码，再查演示和数据卡。CompTra 在主调查中已计一次，代码和数据卡按独立证据展示。</p>
 <div class="leaf"><article class="level"><div class="eyebrow">GitHub　/　论文与实现</div><h3>方法参数如何变成实际调用</h3><p>CompTra 论文公开仓库，说明文档把 MAPS 与目标工作对应。源码根据参数进入调用分支，再构造示例、关键词和主题三类提示。源码只能证明存在实现路径。</p>${ext(r.C1.url,'论文')}　${ext(r.C2.url,'说明文档')}　${ext(r.C3.url,'调用分支')}　${ext(r.C4.url,'函数体')}</article>
 <article class="level"><div class="eyebrow">Hugging Face　/　演示</div><h3>发布过的演示是否仍在运行</h3><p>MAPS 原作给出仓库地址，仓库回链论文并公布演示。Space 的应用代码同样指向论文与仓库。${esc(x.asof)} 采集时处于暂停状态，未执行推理。</p>${ext(r.O1.url,'原作')}　${ext(r.O3.url,'仓库回链')}　${ext(r.O4.url,'发布记录')}　${ext(x.space,'演示代码')}</article></div>`+
 box('模型卡和数据卡提供的证据不同',`<p>在 ${esc(x.sampleDate)} 的 22 个模型样本中，${counts['model sample/未命中']} 个模型卡没有找到目标，${counts['model sample/缺卡']} 个缺卡。仅凭这次抽样无法断言其他模型卡从未提到 MAPS。</p>
 <p>由论文链接找到 8 张数据卡，1 张把 MAPS 单列为生成方法，1 张组合使用，另外 6 张仅关联论文。沿仓库另确认 3 张专用数据卡。</p>
 <div class="rv-cards" aria-label="数据卡分类与数量">${[['paper/专用','单列方法'],['paper/混合','组合使用'],['paper/提及','关联论文'],['repository/专用','仓库补查']].map(([k,label])=>`<div><span>${label} <b>${counts[k]}</b></span><div>${'<i></i>'.repeat(counts[k])}</div></div>`).join('')}</div>
 ${tab(['来源','数据卡固定版本','核查结果'],allCards.map(v=>[v.origin,ext(v.url,v.id),esc(v.result)]))}
 ${note('主数据卡分片声明 '+fmt(x.rows)+' 行。只核对了元数据和公开预览，行数不等于独立用户数，也不能代表已逐条核实。')}`)+
 box('X 的四条转发来自同一条原帖',`<p>将可见转发按原帖编号分组，再回查原帖。四条记录都指向同一则论文发布消息。这里只能确认传播，不能按四位独立使用者计数。</p><p>${ext(x.original,'查看原帖')}　${x.copies.map((u,i)=>ext(u,'转发 '+(i+1))).join('　')}</p>`)+
 details('展开五次补查的触发原因与结果',tab(['触发条件','后续动作','核查结果'],data.steps.map(v=>[esc(v.trigger),esc(v.action),esc(v.result)])))+
 `<div class="navend">${go('#impact','回看证据撤回实验')}${go('#agent/report','返回主调查结论 →')}</div>`;
 saveRows('数据卡核查',['检索来源','数据卡','核查结果','固定版本'],allCards.map(c=>[c.origin,c.id,c.result,c.url]))
}

const mainPage={pool:'papers',validation:'compare',community:'impact'};
const explore=[
 ...Object.keys(routes).filter(k=>k!=='home').map(k=>['页面',pages[k][0],'#'+routes[k],pages[k][1]]),
 ...ranked.map(p=>['论文 · '+p.id,(entry[p.id]?entry[p.id]+'　':'')+p.title,plink(p),[p.authors.join(' '),names[p.target],after(p),...p.profiles.map(v=>v.person)].join(' ')]),
 ...data.works.map(r=>['作品 · '+r.work_id,r.title,'#agent/selection/'+r.work_id,r.year]),
 ...data.scope.filter(r=>!r.id).map(r=>['未进入主调查 · '+names[r.target],r.title,'#agent/pool/'+encodeURIComponent(r.doi||r.title),r.doi]),
 ...data.withdrawals.map((r,i)=>['撤回实验',r.name,'#impact/case/'+i,r.supported]),
 ['复查','停止时与同窗复查','#agent/validation','5 篇 7 篇 综述沿革 策略评价'],
 ['补查','SciCite 外部分类器线索','#agent/papers/priority','方法引用 F1'],
 ...[...data.cards,...data.extlinks.more].map(r=>['Hugging Face',r.id,'#impact/community',r.result]),
 ['补查','刘挺、CCF 会士与团队署名','#impact','哈尔滨工业大学'],
 ['补查','混合微调、2017 年原作与 2020 年综述','#impact','Chu Dabre'],
 ['社区','GitHub、Hugging Face、X 与数据卡','#impact/community','Twitter 模型卡 开源 传播 产业界'],
 ['实验','E 组的选择与模型用量','#agent/validation','交大 API token DeepSeek 人工核验'],
 ['策略','五组在同一篇论文上如何选择','#agent/compare','ABCDE 规则 智能体']
];
const search=()=>{
 const terms=$('#query').value.toLowerCase().trim().split(/\s+/).filter(Boolean);
 const hits=terms.length?explore.filter(row=>terms.every(t=>[row[0],row[1],row[3]].join(' ').toLowerCase().includes(t))):explore.slice(0,14);
 $('#results').innerHTML=hits.length?hits.slice(0,48).map(([kind,label,href])=>`<button data-go="${esc(href)}" type="button"><small>${esc(kind)}</small>${esc(label)}</button>`).join('')+(hits.length>48?note('符合条件的记录超过 48 条，可以补充关键词缩小范围。'):''):note('没有匹配记录。可试试论文编号、作者或 MAPS。')
};
function showSearch(){
 if(quick.open)return;
 if(scene.playing())scene.finish();
 menuMode(false);$('#query').value='';search();quick.showModal();$('#query').focus()
}
$('#find').onclick=showSearch;
$('#query').oninput=search;
$('#query').onkeydown=e=>{
 if(e.isComposing)return;
 if(e.key==='Enter'||e.key==='ArrowDown'){
  e.preventDefault();const first=$('#results button');if(first)e.key==='Enter'?first.click():first.focus()
 }
};
$('#results').onclick=e=>{const b=e.target.closest('button[data-go]');if(b){quick.close();switchHash(b.dataset.go)}};
$('#results').onkeydown=e=>{
 if(!['ArrowUp','ArrowDown'].includes(e.key))return;
 e.preventDefault();const next=e.key==='ArrowUp'?e.target.previousElementSibling:e.target.nextElementSibling;
 if(next?.matches('button'))next.focus();else if(e.key==='ArrowUp')$('#query').focus()
};
quick.querySelector('form').onsubmit=e=>{e.preventDefault();quick.close()};
document.addEventListener('keydown',e=>{
 if(e.isComposing)return;
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();showSearch()}
 if(e.key==='Escape'&&nav.classList.contains('open')){menuMode(false);menu.focus()}
});
const decode=s=>{try{return decodeURIComponent(s)}catch{return ''}};
function route(){
 const arr=location.hash.replace(/^#\/?/,'').split('/').map(decode),[first,second,third,fourth,fifth]=arr;
 if(first==='graph')return ['graph',second==='E16'?'M250304554':second,third];
 if(first==='impact'&&second==='case')return ['impact',third];
 if(first==='impact')return [second==='community'?'community':second==='pool'?'pool':second==='report'?'report':'impact'];
 if(first==='agent'){
  if(!second||second==='replay')return ['replay',third,fifth,fourth];
  if(second==='compare'||second==='graph'||second==='selection'||second==='pool'||second==='papers')return [second,third];
  if(second==='report'||second==='validation'||second==='community'||second==='impact')return [second];
  return ['replay',validKey(papers,second,picked[0]),fourth,third]
 }
 const legacy={select:'selection',stability:'validation',evidence:'papers',files:'report',results:'report',methods:'compare',about:'report'};
 return [Object.hasOwn(legacy,first)?legacy[first]:validKey(routes,first,'home'),second]
}
const show={replay,selection,graph,compare,papers:q=>listing('papers',q),pool:q=>listing('pool',q),report,impact,community,validation:validate,home:()=>{}};
function render(){
 if(location.hash==='#main'&&nav.children.length){
  history.replaceState(null,'','#'+routes[current]);$('#main').focus();return
 }
 const [name,...args]=route();
 current=name;localReset=null;records=[];filename='';
 if(quick.open)quick.close();menuMode(false);
 document.body.dataset.route=name;
 if(name==='graph'&&atlas){graph(...args);return}
 if(atlas){atlas.destroy();atlas=null}
 section=name==='home'?'home':name==='graph'?'graph':'agent';document.body.dataset.screen=section;
 const active=mainPage[name]||name;
 nav.innerHTML=mainRoutes.map(k=>`<a href="#${routes[k]}" ${active===k?'aria-current="page"':''}>${esc(pages[k][0])}</a>`).join('');
 $('#export').disabled=true;
 const [label,sub]=pages[name];
 $('#heading').textContent=label;$('#sub').textContent=sub;document.title='ScholarInsight · '+(name==='home'?'学者洞察':label);
 page.innerHTML='';window.scrollTo(0,0);
 scene.set(section==='home');wings.sync();
 try{
  show[name](...args);
  if(!paused&&name!=='graph'&&name!=='home')page.animate([{opacity:.62,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:210,easing:'ease-out'})
 }
 catch(e){
  console.error('页面载入失败',e);
  page.innerHTML='<h2>无法展示这条记录</h2><p>请刷新页面后重新选择论文。</p>'+go('#agent','返回主案例 →',true)
 }
}
$('#reset').onclick=()=>{
 if(localReset){if(location.hash!=='#'+routes[current])history.replaceState(null,'','#'+routes[current]);localReset();return}
 switchHash('#'+routes[current])
};
$('.skip').onclick=e=>{e.preventDefault();$('#main').focus()};
window.addEventListener('hashchange',render);
if('scrollRestoration' in history)history.scrollRestoration='manual';
render();
})();
