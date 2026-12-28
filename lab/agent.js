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
 home:['首页',''],replay:['混合智能体','Evidence replay'],selection:['代表作筛选','Research works'],graph:['引用图谱','Citation network'],
 compare:['策略对照','Reading strategies'],papers:['证据索引','Paper index'],impact:['专项补查','Beyond the citations'],report:['调查结果','Findings'],
 pool:['检索范围','Retrieval log'],validation:['实验核查','Validation'],community:['开源与社区','Open research']
};
const routes={home:'home',replay:'agent',selection:'agent/selection',graph:'graph',compare:'agent/compare',papers:'agent/papers',impact:'impact',report:'agent/report',pool:'agent/pool',validation:'agent/validation',community:'impact/community'};
const mainRoutes=['home','replay','selection','graph','compare','papers','impact','report'];
const entry={M251011919:'推理训练',M250709259:'幽默翻译',M250304554:'CompTra 低资源翻译',S210406951:'综述版本沿革',M250401919:'策略评价',M250914008:'策略评价与署名',M251006240:'简称冲突'};
const sNames={A:'固定顺读',B:'纯规则选读',C:'模型自主选读',D:'逐步混合',E:'按需混合'};
const sDescr={A:'按页码和页内位置顺读，规则整理判断。',B:'程序根据已读证据选择下一窗，整个阅读阶段不调用模型。',C:'每步由模型选择下一窗并给出判断，程序只限制预算、菜单和输出格式。',D:'每步都问交大模型，程序核对原句和比较对象，再决定执行动作。',E:'规则识别合引、歧义或证据缺口后再问模型，程序核查并执行动作。'};
const labs={U:'实验采用',L:'特定比较中受限',P:'直接正向措辞',W:'比较中胜出',G:'策略层评价',H:'综述沿革',F:'简称冲突',X:'方法扩展',D:'方法介绍',R:'转述结果'};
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
const quoted=(p,k,short=true)=>{
 const w=p.windows[k];
 if(!w?.text)return '';
 const z=w.text,ix=z.search(/MAPS|CompTra significantly|Chu and Wang/i);
 let a=ix>99?Math.max(0,z.lastIndexOf(' ',ix-58)+1):0,b=z.length;
 if(short && b-a>239){b=z.lastIndexOf(' ',a+238);if(b<=a)b=a+238}
 if(!short)a=0;
 const s=esc(z.slice(a,b)).replace(/\b(MAPS|CompTra significantly outperforms|outperforms IOFT|Chu and Wang)\b/g,'<mark>$1</mark>');
 return `<blockquote lang="en">${a?'… ':''}${s}${b<z.length?' …':''}</blockquote>`
};
const hero={
 'M251011919/01':['并列提到 MAPS，能证明用过吗？','作者在这里列举了翻译提示策略。还需要确认这篇论文自己做过什么。'],
 'M251011919/02':['能对上书目，是否也能对上实验？','第 17 页书目把 He 等人的论文和 MAPS 对应起来。下一步要找作者自己的实验。'],
 'M251011919/05':['谁赢了谁？先看比较句的主语','MAPS 出现在五种策略的名单里。句中的比较双方是 CoTFT 和 IOFT，不能据此认定 MAPS 落败。'],
 'M250709259/01':['两个文献编号，哪一个才是目标？','第 2 页同时出现 [42, 15]。文末编号 [15] 指向 MAPS，共同提及不足以确认采用。'],
 'M250709259/02':['作者把 MAPS 列入了基线','作者将 DUAL-REFLECT 与 MAPS 同时列为基线，正面措辞共同修饰两者。'],
 'M250709259/08':['“所有基线”包括了 MAPS','本页写明 HDM 在幽默、流畅与连贯三项自动指标上领先。需结合第 7 页的基线名单理解。'],
 'M250304554/01':['提到前人的方法，还是自己在做实验？','这里先介绍 He 等人提出的翻译方法。关注施引团队是否也将它用于实验。'],
 'M250304554/02':['实验对照名单中有 MAPS','作者把组合式翻译与一系列已有方法进行比较，名单中明确包含 MAPS。'],
 'M250304554/N02':['比较结论要和实验名单配对','结果段说明 CompTra 在这一组实验中领先。要先确认参与比较的策略范围。'],
 'S210406951/01':['谁增补了综述的参考文献？','后来的综述提到，2018 年版在 2020 年补充了引用。它记录了版本沿革，无法据此认定施引团队扩展了方法。']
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
 const why=!c?s.reason:m==='C'?'这一组只检查菜单、预算、格式和依据编号。模型结论未按语义规则修正。':s.events.includes('withhold_L')?'比较双方不含 MAPS。补上方法出处与实验名单，保留采用，撤回胜负推断。':s.events.includes('seek_comparison')&&s.choice!==s.decision?'先确认方法属于基线。将最后一次补读从表格改到结果句，核对比较范围。':s.events.includes('unbound_alias')?'下一窗的简称无法可靠对应目标作品，程序在这里停止。':s.events.length?`按原文检查后，保留“${labels(s.claims)}”。`:end?'这一条记录在这里结束。'+stopName[r.stop]+'。':`下一步读取${actual}，收到原文后再判断。`;
 const decision=`<div><span class="actlabel">实际执行</span>${end?esc(stopName[r.stop]):esc(actual)}</div>`;
 const choiceLabel=c?s.choice==='STOP'?'停止':(keyList(s.options).find(k=>s.options[k]===s.choice)||'')+'　'+where(p,s.choice):'';
 const next=end?go('#agent/compare/'+p.id,'对照五组路径 →',true):go(plink(p,m,n+1),'读第 '+p.windows[s.decision].page+' 页 '+s.decision+' 窗 →',true);
 const inspect=`<div class="outcome"><div>第 ${n} 步保留　<b>${esc(labels(s.claims))}</b>　<small>${esc(changes[s.change])}</small></div>${go('#agent/compare/'+p.id,'比较同一篇的五种读法 ↗')}</div>`;
 const filtered=`<div class="callout">本页仅列出定位和释义，原文请见来源链接。${c?'交大模型接收的是有序句内线索，可在下方核对实际请求。':'这一窗由程序核对原文，未发送模型请求。'}</div>`;
 const log= c?details('查看本步模型输入、候选与原答　<small>'+keyList(s.options).length+' 个可选窗口</small>',
 `<div class="lineup"><span>交大 API　·　deepseek-chat　·　${textRoute?'已读原文':'句内线索'}　·　温度 ${c.temp}</span><small>输入 ${c.usage.prompt_tokens}　输出 ${c.usage.completion_tokens} Token</small></div>
 ${keyList(s.options).length?tab(['菜单项','可打开的位置','菜单中的元数据'],Object.entries(s.options).map(([a,k])=>[a,esc(where(p,k)),esc(c.user.menu[a].join(' / '))])):note('没有可供选择的下一窗。')}
 <h3>用户消息</h3>${pre(c.user)}<h3>模型原答</h3>${pre(c.answer)}
 <p>证据缺口　${gaps[s.gap]}　·　模型自报变化　${changes[s.declared]}　·　由模型标签复算　${changes[s.actual]}</p>
 ${s.declared!==s.actual?'<p class="warn">模型自报的变化与前后标签不一致。保留原答，判断变化按实际标签计算。</p>':''}
 ${details('系统提示词与请求摘要',pre(data.systems[c.system])+`<p>请求时间　${esc(c.at)}</p><p>请求键　<code>${s.key}</code></p><p>响应摘要　<code>${c.digest}</code></p>`)}`):details('查看本步的规则与候选',note(s.reason)+tab(['选项','候选位置','类型'],Object.entries(s.options).map(([a,k])=>[a,where(p,k),kinds[p.windows[k].kind]||esc(p.windows[k].kind)])));
 const refs=(end&&m==='E')?details('同窗复查与署名核对　<small>'+esc(after(p))+'</small>',
 `<p>程序只复查本次实际读过的窗口。${esc(after(p))}。${p.lookup?'在'+(p.lookup==='same_reads'?'同窗复查':'阅读过程中')+'回查首页署名与已存机构信息。':''}</p>${lookup(p)}`,p.profiles.length>0):'';
 page.innerHTML=`<div class="lineup">
 <div class="choose">${pick(p.id)}
 <div class="pillsChoice" role="group" aria-label="阅读模式">${modes.map(k=>pill(plink(p,k),k,k===m,sNames[k])).join('')}</div>
 <span class="mName">${sNames[m]}　<small>回放</small></span></div>
 <div class="count">已读 <strong>${n}</strong> / 3 窗　·　${requests} 次请求　·　${fmt(total)} Token</div></div>
 <div class="spread">
 <article class="citationSheet"><div class="slip"><span>第 ${w.page} 页　窗口 ${esc(s.read)}</span>${link(p.url+'#page='+w.page,'打开原文')}</div>
 <h2>${esc(stepTitle)}</h2>${p.allow?quoted(p,s.read):''}
 <p class="abstract">${esc(story?.[1]||(!p.allow?'本窗的作用是核对引用位置和上下文。请在论文原页查看具体措辞。':'节选来自程序实际读取的窗口。可展开下方记录，查看本步所用依据。'))}</p>${p.allow?'':filtered}
 <div class="citationSheetref"><cite>${esc(p.title)}</cite>${esc(p.authors.slice(0,3).join('、'))}${p.authors.length>3?' 等':''}　${ext(p.url+'#page='+p.ref,'书目第 '+p.ref+' 页')}　${p.allow?ext(p.license,'CC BY 4.0'):ext(p.where,'版本信息')}</div>
 </article>
 <article class="deliberation"><div class="slip"><span>${c?'交大 API · DeepSeek　·　'+routeName(r.engine):m==='A'?'按页顺读':'规则判断'}</span><small>本步 ${fmt(c?.usage.total_tokens||0)} Token</small></div>
 <div class="planquote">${c?'“'+esc(s.why)+'”':esc(s.reason)}</div>
 <div>${c?`<span class="actlabel">模型建议</span>${esc(choiceLabel)}<br><span class="actlabel">模型判断</span>${esc(rawclaim)}`:`<span class="actlabel">原文判断</span>${esc(labels(s.claims))}`}</div>
 <div class="ruling"><span class="actlabel">${c?gate[s.gate]:'此步未调用模型'}</span><h3>${esc(status)}</h3><p>${esc(c?why:sDescr[m])}</p></div>
 <div class="execute">${decision}${next}</div></article></div>
 <div class="railSteps" aria-label="本篇实际路径">${r.steps.map((t,i)=>`<a href="${plink(p,m,i+1)}" ${n===i+1?'aria-current="step"':''}><i>${i+1}</i>第 ${p.windows[t.read].page} 页 · ${esc(t.read)} 窗</a>`).join('<span class="thread"></span>')}</div>${inspect}${refs}${log}
 ${details('核对这篇论文的原文版本和证据位置',`<p>${esc(p.authors.join('、'))}</p><p>${link(p.where||p.url,'来源版本 '+p.version)}　${link(p.url+'#page='+p.ref,'参考文献第 '+p.ref+' 页')}</p><p>PDF SHA-256　<code>${p.hash}</code></p>${p.allow?note('本页英文短引来自链接所示版本，已自动提取、缩短并突出关键词。原始读窗如下。')+pre(w.text):note('保留原文指针和摘要值，英文原文可在对应版本查阅。')}<p>本窗 SHA-256　<code>${w.sha}</code></p>`)}
 <div class="navend">${go('#agent/papers','查看 44 篇论文')}${go('#agent/validation','查看实验核查与限制 →')}</div>`;
 $('#pickPaper').onchange=e=>switchHash(plink(papers[e.target.value],m));
 saveRows(p.id+'_'+m,['论文','模式','步','版本','页','窗','规则或模型','建议','原始判断','核查事件','实际执行','保留类别','Token','回执','来源'],r.steps.map((t,j)=>[p.id,m,j+1,p.version,p.windows[t.read].page,t.read,t.key?routeName(r.engine):'程序',t.choice,t.key?labels(t.labels):'',t.events.join('/'),t.decision,labels(t.claims),data.calls[t.key]?.usage.total_tokens||0,t.key,p.url+'#page='+p.windows[t.read].page]));
}

function compare(id){
 const p=papers[validKey(papers,id,picked[0])],stat=data.summary.stats,head=['阅读策略','阅读量','读到标记','用于判断','判为采用','请求','Token'];
 const nums=m=>{const x=stat[m+'.decision'];return [m+'　'+sNames[m],x.read,x.marked_read+' / '+x.markers,x.marked_used,x.retained_use,x.requests,x.tokens]};
 const pathHtml=r=>r.steps.map((s,i)=>`<a href="${plink(p,r.m,i+1)}" title="${esc(where(p,s.read))}">${s.read} <small>p.${p.windows[s.read].page}</small></a>`).join(' → ');
 page.innerHTML=tabs(['compare','validation'],'compare')+`<div class="lineup"><h2>同一篇论文，五组各自读到哪里？</h2>${pick(p.id)}</div>`+
 tab(['模式','实际路径，可逐窗打开','停止时判断','阅读请求','Token','停止条件'],modes.map(m=>{const r=p.modes[m];return [go(plink(p,m),m+'　'+sNames[m]),pathHtml({...r,m}),esc(labels(last(r).claims)),r.requests,fmt(r.tokens),stopName[r.stop]]}),4)+
 `<div class="callout"><b>保留 E 的规则，只关闭模型</b>　${p.off.path.map(w=>esc(w)+' (p.'+p.windows[w].page+')').join(' → ')}　·　${esc(labels(p.off.claims))}。${data.roles.path_changes.includes(p.id)?'启用模型后阅读位置发生变化。':'阅读位置没有变化。'}${data.roles.label_changes.includes(p.id)?'停止时的判断类别也发生变化。':''}</div>`+
 box('44 篇论文，136 个候选窗口',note('每篇最多读三窗。A 从页码最早处开始，B 至 E 从相同的首窗开始。以下只计算阅读停止时的判断。')+
 tab(head,modes.map(m=>nums(m).map((x,i)=>i===6?fmt(x):x)),4)+
 `<div class="leaf"><div class="level"><h3>模型请求次数</h3>${modes.map(m=>{const z=stat[m+'.decision'].requests;return `<div class="barrow"><span>${m} 组</span><span><i style="width:${100*z/90}%"></i></span><b>${z}</b></div>`}).join('')}</div><div class="level"><h3>按需调用的实际代价</h3><p>D 每步都问，E 根据已读证据决定何时问。E 多读一窗，少发 28 个阅读请求，减少 16,394 Token。两组都保留三篇采用判断。</p><p>相同请求复用同一次实际答复。232 次决策对应 94 个不同请求，共 58,606 Token，不包含代表作筛选。</p></div></div>`)+
 details('查看每组的分工',modes.map(m=>`<p><b>${m}　${sNames[m]}</b>　${sDescr[m]}</p>`).join(''))+
 box('单独关闭 E 组的模型咨询',tab(['条件','读窗','有核心判断','采用','模型请求'],[['B　基础规则',89,4,1,0],['E　关闭咨询',89,5,2,0],['E　按需咨询',86,5,3,57]],2)+
 note('B 与 E 的规则范围不同。保持 E 的补充核查和预算分配，单独关闭模型后，4 篇路径改变，2 篇判断类别改变。')+
 data.roles.path_changes.concat(data.roles.label_changes.filter(k=>!data.roles.path_changes.includes(k))).map(k=>`<p>${go('#agent/compare/'+k,k+'　'+(entry[k]||papers[k].title))}　<small>${[data.roles.path_changes.includes(k)?'路径变化':'',data.roles.label_changes.includes(k)?'类别变化':''].filter(Boolean).join('，')}</small></p>`).join(''))+
 `<div class="navend">${go('#agent/validation','核查输入、顺序和预算 →')}${go('#agent/report','同窗复核后的结论 →')}</div>`;
 $('#pickPaper').onchange=e=>switchHash('#agent/compare/'+e.target.value);
 saveRows('五组对照_'+p.id,[...head,'对照论文','本篇路径','本篇判定','本篇模型请求','本篇Token'],modes.map(m=>{const r=p.modes[m];return [...nums(m),p.id,r.steps.map(t=>t.read).join(' → '),labels(last(r).claims),r.requests,r.tokens]}));
}
function validate(){
 const c=data.schema,a=data.span,b=data.short,r=data.roles.actions_E,sl=data.method;
 const rows=[['原文子集',11,24,17,2,'10,964'],['统一线索',44,87,58,2,'37,099'],['按版本分配',44,86,57,3,'36,050']];
 page.innerHTML=tabs(['compare','validation'],'validation')+`<h2>原文与线索对决定有多大影响？</h2>
 <p class="intro">交大 deepseek-chat 在许可覆盖的指定版本上接收已读原文。其他论文只提供程序提取的有序词类线索。候选窗口的正文在执行补读前不可见。</p>`+
 tab(['E 组输入范围','论文','阅读量','请求','采用判断','Token'],rows,2)+note('原文子集也是统一线索组的一部分，不能相加。限定同一批 11 篇论文，换成线索后读 25 窗、发 18 个请求、判定采用 1 篇。3 篇的阅读路径发生变化。')+
 box('模型提出建议后，程序实际做了什么',tab(['E 组动作','发生次数'],Object.entries(r).map(([k,v])=>[esc(k),v]))+note('候选或预算耗尽的停止有 21 次，不能计为模型主动节省开销。'))+
 box('读到正确位置之后，还要核对原句',tab(['独立检查','观测','能说明什么'],[
 ['显式引文','共 69 处，E 读到 54 处，复核后使用 7 处','位置覆盖，不等同于语义判断正确'],
 ['原文遮挡',go('#agent/replay/M251011919/3/E','遮住第 7 页，模型不再判定采用或落败'),'模型的两项判断依赖这段实验原文'],
 ['原文定位',`自由摘录 ${b.anchored}/${b.tests}，选编号 ${a.anchored}/${a.tests}`,'提示词和输出格式同时改变，无法单独归因'],
 ['多窗正逆序',`角色与窗口都相同 ${a.both}/${a.pairs} 篇`,'同篇所有候选同时可见，单列于三窗对照之外'],
 ['撤去依据','24 次撤去，22 次撤回判断，2 次找到其他依据','检验对证据变化的响应'],
 ['措辞改写','13 次最小改写符合预定行为','程序行为测试，不能外推准确率']
 ]))+
 details('不同预算的阅读轨迹　·　11 篇原文，编号协议',note('只变更可读窗口数量，使用 indexed 对照协议。该协议和主调查 audit 的核查策略不同。')+tab(['每篇上限','策略','阅读量','请求','判为采用','Token'],data.stats.filter(x=>x.study.startsWith('raw_budget')||x.study==='raw_indexed').sort((u,v)=>(Number(u.study.slice(-1))||3)-(Number(v.study.slice(-1))||3)).map(v=>[Number(v.study.slice(-1))||3,v.mode+' '+sNames[v.mode],v.windows,v.calls,v.use,fmt(v.tokens)])))+
 details('独立的引用意图分类对照　·　SciCite',`<p>固定 1,861 条测试引文，方法类 605 条。关键词法 F1 为 ${(sl.keyword.f1*100).toFixed(1)}%，逻辑回归为 ${(sl.model.f1*100).toFixed(1)}%。这一分类器用来安排补查顺序，无法评估本项目语义归因的准确率。</p>`)+
 box('异常、用量和未解决事项',`<p>主实验 232 次阅读决策全部有合规回复。独立的片段编号压力测试中，${c.unique_states} 个状态返回不合规字段，因共享请求影响 ${c.affected_decisions} 处决策。C 放弃作答，D 与 E 记录规则接管。四次补验仍将后续步写为初始化，限制可选状态后另 ${c.format_rechecked} 次通过。原始记录不作替换。</p>
 <p>${data.scheduled} 项实验及单列的 ${c.fresh_receipts} 次格式补验，合计 ${data.cost.sjtu} 个独立请求、${fmt(data.cost.total_tokens)} Token。统计范围为本包的交大调用记录。网页仅回放主实验中的实际请求，不接收密钥或发起模型调用。</p>
 <div class="callout"><b>尚待双人独立语义核验。</b> 采用、评价、扩展与身份对应仍有不确定性。当前没有人工语义准确率。</div>`);
 saveRows('验证与局限',['范围','论文','读窗','请求','采用','Token'],rows);
}
const opts=(id,arr,label)=>`<label>${label}<select id="${id}" aria-label="${label}">${arr.map(([k,v])=>choice(k,v,'all')).join('')}</select></label>`;
function listing(place,initial=''){
 const pub=place==='selection',pool=place==='pool';
 const state={no_supported_link:'缺少支持的全文链接',year:'年份过滤',both:'正文与书目匹配',ref_only:'仅有书目',no_binding:'未可靠绑定'};
 const decisions={selected:'主调查入选',not_selected:'进入比较，未入选',outside_pool:'候选池外',identifier_review:'标识符待核',identity_unresolved:'身份未确定'};
 const options=pub?[['all','185 条记录'],['47','有资格的 47 篇'],['30','进入前 30 篇'],...Object.entries(decisions)]:pool?[['all','全部记录'],...Object.entries(state)]:[['all','全部论文'],['used','实验采用'],['core','核心判断'],['review','仅介绍或转述'],['pending','暂缓判断'],['person','已匹配身份'],['rule','只用规则'],['sjtu','传原文'],['sjtu-cues','传线索']];
 const tabsHere=pub?'':tabs(['papers','pool'],place);
 const title=pool?'从 153 条候选到 44 篇施引论文':pub?'逐项查看 185 条发表记录':'44 篇论文的证据和回查入口';
 const text=pool?'98 条缺少可用全文链接，3 条年份不符。52 篇完成全文解析，4 篇仅有书目，4 篇未可靠绑定。未进入主调查的用途未知。':pub?'排名先看身份置信度、主题命中、年均被引，再用年份和作品编号处理并列。被引量为采集时快照。':'以下列出按需组的输入、实际阅读顺序和同窗复查结果。选择论文可切换五种模式并查看逐步记录。';
 const root=pub?$('#catalog'):page;
 root.innerHTML=tabsHere+`<h2>${title}</h2>${note(text)}<div class="filters"><input id="keyword" aria-label="检索记录" type="search" placeholder="题名、编号或关键词" value="${esc(initial)}">${pub?'':opts('target',[['all','全部'],['maps','MAPS'],['survey','领域适应综述']],'作品')}${opts('filter',options,'筛选')}<b id="hitCount" aria-live="polite"></b></div><div id="grid"></div>`;
 const head=pub?['名次','题名','年份','总被引','年均','推荐分','取舍']:pool?['代表作','题名','年份','处理结果','入口']:['论文与编号','模型输入','已读窗口','复核结果','署名核对','回查'];
 const src=pub?[...data.works].sort((a,b)=>(a.s2_pool_rank||999)-(b.s2_pool_rank||999)):pool?data.scope:ranked;
 const draw=()=>{
  const q=$('#keyword').value.toLowerCase().trim(),f=$('#filter').value,t=$('#target')?.value||'all';
  const matches=src.filter(r=>{
   if(t!=='all'&&r.target!==t)return false;
   if(q&&![r.id,r.work_id,r.title,r.year,r.hash,r.doi,...(r.authors||[]),entry[r.id],names[r.target],...(r.profiles||[]).map(k=>k.person)].join(' ').toLowerCase().includes(q))return false;
   if(f==='all')return true;
   if(pub)return ['30','47'].includes(f)?!!r.s2_pool_rank&&r.s2_pool_rank<=Number(f):r.decision===f;
   if(pool)return r.status===f;
   return f==='used'?!!r.core.U:f==='core'?tagged(r.core):f==='review'?!tagged(r.core)&&tagged(r.more):f==='pending'?!tagged(r.core)&&!tagged(r.more):f==='person'?r.profiles.length:(r.modes.E.engine||'rule')===f
  });
  $('#hitCount').textContent=matches.length+' / '+src.length;
  const body=matches.map(r=>{
   if(pub)return [r.s2_pool_rank||'—',`<div class="shrink">${link('https://openalex.org/'+r.work_id,r.title)}<br><small>${esc(r.work_id)}</small></div>`,r.year||'—',r.citations??'—',r.annual?.toFixed(2)??'—',r.s2_pool_rank&&r.s2_pool_rank<=30?r.model_support:'—',decisions[r.decision]];
   if(pool)return [names[r.target],esc(r.title),r.year==='0'?'未知':r.year,state[r.status],r.id&&papers[r.id]?go(plink(papers[r.id]),'回放'):r.url?link(r.url,'论文'):r.doi?link('https://doi.org/'+r.doi,'DOI'):'—'];
   const a=r.modes.E;
   return [`<div class="rowlink shrink">${go(plink(r),r.title)}<small>${r.id}　·　${names[r.target]}</small></div>`,routeName(a.engine),a.steps.map(k=>k.read).join(' → '),esc(after(r)),esc(r.profiles.map(x=>x.person).join('、')||(r.lookup?'未匹配':'—')),ext(r.url+'#page='+r.ref,'书目 '+r.ref)]
  });
  $('#grid').innerHTML=tab(head,body);
  const output=matches.map(r=>pub?[r.s2_pool_rank,r.title,r.year,r.citations,r.annual,r.s2_pool_rank&&r.s2_pool_rank<=30?r.model_support:'',decisions[r.decision],r.work_id]:pool?[names[r.target],r.title,r.year==='0'?'未知':r.year,state[r.status],r.url||r.doi,r.id]:[r.title,routeName(r.modes.E.engine),r.modes.E.steps.map(k=>k.read).join(' → '),after(r),r.profiles.map(k=>k.person).join('、'),r.url+'#page='+r.ref,r.id]);
  saveRows(title,[...head,'编号'],output)
 };
 $$('#page .filters select').forEach(o=>o.onchange=draw);$('#keyword').oninput=draw;
 localReset=()=>{ $('#keyword').value='';$$('#page .filters select').forEach(o=>o.value='all');draw()};draw()
}

function selection(work){
 const names2=['总被引排序','规则补足主题','模型匿名推荐','模型推荐与规则组合'];
 const works=Object.fromEntries(data.works.map(r=>[r.work_id,r]));
 page.innerHTML=`<h2>为什么选择综述和 MAPS？</h2><p class="intro">先用教师主页、署名和版本信息核对身份。185 条记录中，3 篇身份确认，44 篇高置信。规则取排序前 30 篇，两两组成 435 对。</p><div class="leaf">${data.selected.map((r,i)=>{const v=works[r.work];return `<article class="level"><div class="eyebrow">${r.year}　/　${i?'翻译方法':'领域适应综述'}</div><h3>${link(r.site,r.title)}</h3><p>${i?'以多方面提示和选择策略为切入点，追查实验采用与比较表现。':'聚焦机器翻译的领域适应，追查综述沿革与方法出处。'}</p><p><b>规则排名 ${v.s2_pool_rank}</b>　引用 ${v.citations}　年均 ${v.annual.toFixed(2)}　模型推荐 ${v.model_support} 分</p><small>${r.candidates} 条施引候选，${i?38:6} 篇进入主调查</small></article>`}).join('')}</div>
 <div class="callout"><b>主方案 S4</b>　模型只收到匿名题名和关键词。五轮分别给前五名 5 至 1 分，另用 8 个请求给 47 篇作品标注主题和贡献类型。程序依次比较主题覆盖、类型互补、推荐分、交叉支持的主题、身份确认数和年均被引。优先级靠前的条件相同时才看下一项。</div>`+
 note('MAPS 没有推荐分，靠主题覆盖与互补性入选。两篇覆盖机器翻译、领域适应与多方面提示，未覆盖时态一致性。只撤去模型推荐分时，综述被实例加权论文替换。不同研究目标可能得到不同组合。')+
 box('四种选作方式',tab(['策略','候选','入选作品','被引总计','请求','Token'],data.choices.map((v,i)=>[v.method+'　'+names2[i],v.eligible_pool,v.titles.map(x=>esc(x)).join('<br>'),v.summed_citations,v.calls,fmt(v.tokens)]),3)+note('S2 和 S4 选作一致。S1 与 S3 选择了其他作品，只对相应文献单列检索与定位。它们没有沿用主调查的 44 篇论文。'))+
 details('核查模型五轮推荐的顺序与积分',data.ranks.map((arr,i)=>details('第 '+(i+1)+' 轮',tab(['积分','题名'],arr.map((v,j)=>[5-j,esc(works[v].title)])))).join(''))+
 `<div id="catalog" class="panel"></div>`;
 listing('selection',work||'');
 if(work)$('#catalog').scrollIntoView({block:'start'});
}
function graph(id){
 const p=papers[validKey(papers,id,id==='survey'?'S210406951':picked[0])];
 const nodes=ranked.filter(o=>o.target===p.target),k=nodes.indexOf(p),t=names[p.target];
 const svgNodes=nodes.map((q,i)=>{
  const theta=2*Math.PI*i/nodes.length-Math.PI/2,rx=238,ry=198,x=323+rx*Math.cos(theta),y=240+ry*Math.sin(theta);
  const hue=q.core.U?'#76f6d9':tagged(q.core)?'#ffdd96':tagged(q.more)?'#b3dafa':'#698aaf';
  const hi=i===k;
  return {line:`<line x1="323" y1="240" x2="${x}" y2="${y}" stroke="${hi?'#e7fffa':'#77c4f6'}" stroke-opacity="${hi?1:.3}" stroke-width="${hi?2.3:1}"/>`,
   dot:`<a href="#graph/${q.id}" class="dot" aria-label="${esc(q.title)}" tabindex="0"><title>${esc(q.title)}　${esc(after(q))}</title><circle cx="${x}" cy="${y}" r="17" fill="transparent"/><circle cx="${x}" cy="${y}" r="${hi?11:q.core.U?9:7}" fill="${hue}" stroke="${hi?'white':'#10355d'}" stroke-width="${hi?3:1.6}"/><text class="index" x="${323+(rx+22)*Math.cos(theta)}" y="${244+(ry+19)*Math.sin(theta)}" text-anchor="middle">${String(i+1).padStart(2,'0')}</text></a>`}
 });
 const rr=p.modes.E,idx=p.target==='maps'?1:0;
 page.innerHTML=`<div class="lineup"><div class="pillsChoice">${pill('#graph/maps','MAPS　38 篇',idx===1)}${pill('#graph/survey','综述　6 篇',idx===0)}</div>${pick(p.id)}</div>
 <div class="graphFrame"><svg viewBox="0 0 646 480" aria-label="${t} 的施引关系图">
 <ellipse cx="323" cy="240" rx="238" ry="198" stroke="#6093c3" stroke-dasharray="4,6" fill="none"/><ellipse cx="323" cy="240" rx="178" ry="149" stroke="#5485b6" stroke-opacity=".5" fill="none"/>
 ${svgNodes.map(x=>x.line).join('')}<ellipse cx="323" cy="240" rx="100" ry="64" fill="#10385c" stroke="#87ead9" stroke-width="1.7"/><text class="name" x="323" y="235" text-anchor="middle">${esc(t)}</text><text x="323" y="261" text-anchor="middle">${nodes.length} 篇施引论文</text>${svgNodes.map(v=>v.dot).join('')}</svg>
 <article class="paperInfo"><div class="eyebrow">${String(k+1).padStart(2,'0')} / ${nodes.length}　　${p.id}</div><h2>${esc(p.title)}</h2><div>${esc(p.authors.slice(0,3).join('、'))}${p.authors.length>3?' 等':''}</div>
 <h3>${esc(after(p))}</h3><div>${rr.steps.map(t=>'第 '+p.windows[t.read].page+' 页').join(' → ')}</div>
 <div>${link(p.url+'#page='+p.ref,'书目第 '+p.ref+' 页')}　${link(data.selected[idx].site,'代表作')}</div>
 <div>${go(plink(p),'查看决策与原句 →',true)}</div></article></div>
 <p class="cap">每个圆点代表一篇施引论文。青色表示实验采用，金色是其他核心判断，浅蓝色表示介绍或转述，灰蓝色表示暂缓判断。连线仅确认引用关系，环上位置不代表影响力大小。</p>`+
 details('查看全部 '+nodes.length+' 个节点',tab(['编号','施引论文','按需组复查'],nodes.map((o,i)=>[i+1,go('#graph/'+o.id,o.title),after(o)]),k));
 $('#pickPaper').onchange=e=>switchHash('#graph/'+e.target.value);
 saveRows(t+'施引关系',['序号','作品','论文编号','题名','调查结果','书目页','来源'],nodes.map((o,i)=>[i+1,t,o.id,o.title,after(o),o.ref,o.url]))
}
function report(){
 const core=ranked.filter(p=>tagged(p.core)),rows=core.map(p=>[names[p.target],go(plink(p,'E',p.modes.E.steps.length),p.title),after(p),keyList(p.core).map(c=>esc(labs[c])+'　'+p.core[c].map(k=>ext(p.url+'#page='+p.windows[k].page,'p.'+p.windows[k].page)).join('、')).join('<br>'),p.profiles.map(v=>esc(v.person)).join('、')||'—']);
 const exp=[];
 for(const p of ranked)for(const [c,ar]of Object.entries({...p.core,...p.more}))for(const k of ar)exp.push([p.id,names[p.target],p.title,labs[c],k,p.windows[k].page,p.url+'#page='+p.windows[k].page,p.url+'#page='+p.ref,p.profiles.map(v=>v.person).join('、'),p.windows[k].sha]);
 page.innerHTML=`<h2>三篇论文使用了 MAPS，涉及两组作者</h2>
 <p class="intro">以王瑞老师在上海交通大学的署名为起点，追查两篇代表作在 2020 至 2026 年的后续引用。在 44 篇能同时核对正文与书目的论文中，三篇有实验采用证据。没有确认的扩展不等于不存在扩展。</p>
 <div class="leaf"><article class="level"><h3>MAPS 的三种用途</h3><p>推理训练工作把 MAPS 用于生成训练材料，幽默翻译以它为比较基线，CompTra 研究也将它列入对照。第一篇与第三篇的作者相同，署名顺序不同。</p>${go('#graph/maps','查看 38 篇施引论文 →')}</article>
 <article class="level"><h3>领域适应综述的传播</h3><p>后续综述记述了版本沿革。专项追查还发现，混合微调的提出句早于 2020 年的综述。将转述写成首创会把贡献归错对象。</p>${go('#impact','沿参考文献 [20] 回查 →')}</article></div>`+
 box('逐条核对判断与出处',tab(['目标','施引论文','复核结论','证据页','核对过的署名'],rows)+note('共 7 篇具有核心判断，包含 1 篇简称冲突。另有 7 篇仅支持介绍或转述，30 篇暂缓判断。评价可能同时指向多种方法，比较仅限原论文任务。'))+
 box('证据触发的作者身份回查',`<p>按需组共触发 6 次署名回查，阅读过程中 4 次，同窗复查后 2 次。以下 3 篇能用存档中的公开资料交叉确认。研究团队参与的证据不足以说明个人态度。</p>`+core.filter(p=>p.profiles.length).map(p=>details(esc(p.profiles[0].person)+'　'+esc(entry[p.id]||p.id),link(p.url+'#page=1','论文首页')+lookup(p))).join(''))+
 box('调查范围和未决事项',`<p>索引日期 ${esc(data.snapshot)}。153 条候选中有 52 篇取得可解析全文，44 篇纳入主调查。上游检索、未取得全文、未读窗口和作者身份材料都会影响结论。全部为程序记录，未完成人工语义核验。</p>
 <p>选作 S4 与按需 E 合计 ${data.chain.sjtu} 个不同请求、${fmt(data.chain.total_tokens)} Token。E 读了 86 窗，覆盖 69 个可定位标记中的 54 个，复核未增加阅读。</p>`)+
 `<div class="navend">${go('#agent/pool','查看全部候选去向 →')}${go('#agent/validation','核对实验与限制 →')}${go('#impact/community','开源与社区证据 →')}</div>`;
 saveRows('结构化证据索引',['编号','代表作','施引论文','类别','窗口','页码','原文','书目','署名核验','本窗摘要'],exp)
}

const refs=(source,items)=>items.map(k=>{
 const t=source[k];return ext(t.source||t.url,k+'　'+(t.action||t.title)+'　'+(t.loc||(t.page!=='0'?'第 '+t.page+' 页':'主页')))
}).join('<br>');
function impact(){
 const tests=data.tests,extra=data.extra;
 const withdrawals=data.withdrawals;
 page.innerHTML=tabs(['impact','community'],'impact')+`<h2>如果一篇论文把方法的出处写错了呢？</h2>
 <p class="intro">沿着同一条方法线索回查三份文献。以下是专项取证，和五组在相同预算下阅读的 44 篇论文分开统计。</p>
 <div class="leaf"><article class="level"><div class="eyebrow">01　/　施引论文</div><h3>先保留一个待核实的说法</h3>
 <p>低资源翻译论文把混合微调的提出归给 Chu 和 Wang 的综述。第 33 页书目确实指向 2020 年版，但还需要查综述自己怎么说。</p>${ext(tests.D1.source,'原句 · 第 4 页')}　${ext(tests.D9.source,'书目 · 第 33 页')}</article>
 <article class="level"><div class="eyebrow">02　/　回查综述</div><h3>追到编号 [20]</h3>
 <p>综述将提出动作归给了 [20]。文末书目指向 Chu、Dabre 与 Kurohashi 早在 2017 年发表的研究，需要撤回“综述首创”的推断。</p>${ext(tests.S1.source,'综述 · 第 6 页')}　${ext(tests.S3.source,'[20] · 第 11 页')}</article></div>
 <div class="callout"><b>03　/　查原作</b>　2017 年论文首页明确提出混合微调。可据此说明 2020 年综述的传播作用，无法把方法首创归给这篇综述。　${ext(tests.P1.source,'2017 年原作 · 第 1 页')}</div>`+
 box('署名和个人评价能否画等号？',`<p>一篇 EMNLP 论文把 MAPS 的候选译文用于重排序。先把正文的 He 等人与文末题名对应，再核对作者页、哈工大教师主页和中国计算机学会会士名单。可确认 2021 年 CCF 会士刘挺参与了这项研究。论文署名不能单独证明其个人评价。</p>${details('查看正文、书目、署名与两处身份来源',refs(tests,['L2','L3','L9','L1','H1','F1']))}`)+
 box('撤去关键证据，哪一部分判断会改变？',`<p>选择案例，切换原材料和撤回实验。结论来自保存的五组专项记录，切换时不发起新的模型请求。</p>
 <div class="lineup"><label class="labeltxt">案例<select id="withdrawItem">${withdrawals.map((v,i)=>choice(i,v.name,0)).join('')}</select></label>
 <div class="pillsChoice"><button type="button" id="present" aria-pressed="true">保留材料</button><button type="button" id="removeFact" aria-pressed="false">撤去关键材料</button></div></div>
 <div id="verdict" class="callout" aria-live="polite"></div><div id="factSources"></div>
 ${note('Google 与 NovelTrans 属于论文中的研究或实验。企业参与署名、论文实现和产品上线是不同事实。CompTra 与主调查重合，避免重复计数。')}`)+
 `<div class="navend">${go('#agent/report','返回主调查结论')}${go('#impact/community','查代码、数据卡和传播记录 →',true)}</div>`;
 let removed=false;
 function draw(){
  const v=withdrawals[Number($('#withdrawItem').value)],key=v.evidence,source=extra[key];
  $('#present').setAttribute('aria-pressed',!removed);$('#removeFact').setAttribute('aria-pressed',removed);
  $('#verdict').innerHTML=`<b>${removed?'撤去':'保留'} ${esc(key)}　${esc(source.action)}　</b>${esc(removed?v.without:v.supported)}`;
  $('#factSources').innerHTML=details('回看关键材料与其余来源　·　'+esc(v.name),refs(extra,keyList(extra).filter(k=>k[0]===key[0])))
 }
 $('#withdrawItem').onchange=()=>{removed=false;draw()};
 $('#present').onclick=()=>{removed=false;draw()};$('#removeFact').onclick=()=>{removed=true;draw()};draw();
 saveRows('专项撤回实验',['案例','撤回编号','保留关键材料','撤去后','关键材料定位','原始链接'],withdrawals.map(v=>[v.name,v.evidence,v.supported,v.without,extra[v.evidence].loc,extra[v.evidence].url]))
}
function community(){
 const x=data.extlinks,r=data.extra,allCards=[...data.cards.map(c=>({...c,origin:'论文链接'})),...x.more.map(c=>({...c,origin:'仓库补查',result:'单独列为生成方法'}))];
 const counts=data.catalog;
 page.innerHTML=tabs(['impact','community'],'community')+
 `<h2>从一次论文提及，追到真正调用 MAPS 的代码</h2>
 <p class="intro">代码路径、数据生成和社区传播分别核对。它们可以解释方法如何受到关注，不计入主调查的三篇采用。</p>
 <div class="leaf"><article class="level"><div class="eyebrow">GitHub　/　论文与实现</div><h3>方法参数如何变成实际调用</h3><p>CompTra 论文公开仓库，说明文档把 MAPS 与目标工作对应。源码根据参数进入调用分支，再构造示例、关键词和主题三类提示。源码只能证明存在实现路径。</p>${ext(r.C1.url,'论文')}　${ext(r.C2.url,'说明文档')}　${ext(r.C3.url,'调用分支')}　${ext(r.C4.url,'函数体')}</article>
 <article class="level"><div class="eyebrow">Hugging Face　/　演示</div><h3>发布过的演示是否仍在运行</h3><p>MAPS 原作给出仓库地址，仓库回链论文并公布演示。Space 的应用代码同样指向论文与仓库。${esc(x.asof)} 采集时处于暂停状态，未执行推理。</p>${ext(r.O1.url,'原作')}　${ext(r.O3.url,'仓库回链')}　${ext(r.O4.url,'发布记录')}　${ext(x.space,'演示代码')}</article></div>`+
 box('模型卡和数据卡提供的证据不同',`<p>在 ${esc(x.sampleDate)} 的 22 个模型样本中，${counts['model sample/未命中']} 个模型卡没有找到目标，${counts['model sample/缺卡']} 个缺卡。仅凭这次抽样无法断言其他模型卡从未提到 MAPS。</p>
 <p>由论文链接找到 8 张数据卡，1 张把 MAPS 单列为生成方法，1 张组合使用，另外 6 张仅关联论文。沿仓库另确认 3 张专用数据卡。</p>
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
 ...data.cards.map(r=>['Hugging Face',r.id,'#impact/community',r.result]),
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
 if(first==='graph')return ['graph',second==='E16'?'M250304554':second];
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
 section=name==='home'?'home':'agent';document.body.dataset.screen=section;
 const active=mainPage[name]||name;
 nav.innerHTML=mainRoutes.map(k=>`<a href="#${routes[k]}" ${active===k?'aria-current="page"':''}>${esc(pages[k][0])}</a>`).join('');
 $('#export').disabled=true;
 const [label,sub]=pages[name];
 $('#heading').textContent=label;$('#sub').textContent=sub;document.title='ScholarInsight · '+(name==='home'?'学者洞察':label);
 page.innerHTML='';window.scrollTo(0,0);
 scene.set(section==='home');wings.sync();
 try{show[name](...args)}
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
