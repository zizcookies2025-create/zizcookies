// زيزكوكيز · الجرد: رصيد كل صنف من دفترة، وإدخال الكمية الفعلية، والفرق يتسجّل في دفترة بعد اعتماد الإدارة
// يُحمَّل قبل الكود الرئيسي في index.html ويستخدم دواله المشتركة (S, SB, esc, fmt, draft, render, toast, brandHead, printHTML…) وقت التشغيل.
// القراءة والتسجيل في دفترة عبر دالة الخادم daftra-stock، ومفتاح دفترة ما يوصل للمتصفح.
const STK_ROLES=['owner','admin','production','accounting'],STK_APPROVE=['owner','admin'];
let STK=null,stkBusy=false,stkLoading=false,stkFailed=false;
const stkCan=()=>STK_ROLES.includes(myRole()),stkCanApprove=()=>STK_APPROVE.includes(myRole());
const STK_ST={pending:['بانتظار الاعتماد','prog'],applying:['جارٍ التسوية','prog'],applied:['تمت التسوية في دفترة','done'],partial:['تسوية جزئية','prog'],failed:['فشلت التسوية','new'],rejected:['مرفوض','new']};
const stkErr=d=>{const e=d&&d.error||'';return e==='no_key'?'مفتاح دفترة غير محفوظ':e==='role'?'صلاحيتك ما تسمح بالجرد':e==='approve_role'?'الاعتماد للمالك والمدير فقط':e==='input'?'اكتب الكمية الفعلية لصنف واحد على الأقل':e==='done_already'?'هذا الجرد اتعامل معه من قبل':/daftra/.test(e)?'دفترة رفضت الطلب: '+e.slice(0,160):'تعذّر الاتصال. حاول مرة ثانية'};
async function stkLoad(force){
  if(stkLoading||((STK||stkFailed)&&!force))return;stkLoading=true;stkFailed=false;render();
  try{const {data,error}=await SB.functions.invoke('daftra-stock',{body:{action:'stock'}});
    if(error||!data||!data.ok){stkFailed=true;toast(stkErr(data));return}
    STK={stores:data.stores,products:data.products.sort((a,b)=>a.name.localeCompare(b.name,'ar')),at:Date.now()};
    if(!draft.stkStore||!STK.stores.some(s=>s.id===+draft.stkStore))draft.stkStore=(STK.stores.find(s=>s.id===1)||STK.stores[0]||{}).id;
  }catch(e){stkFailed=true;toast(stkErr())}finally{stkLoading=false;render()}}
/* رصيد صنف من دفترة لصفحة الأصناف: مجموع كل المستودعات، وتحته توزيعه على المستودعات */
function stkBalCell(x){
  if(!x||!x.daftraId||!stkCan())return '<span class="muted">—</span>';
  if(!STK){if(stkFailed)return '<span class="muted">—</span>';if(!stkLoading)setTimeout(()=>stkLoad(false),0);return '<span class="muted">⏳</span>'}
  const p=STK.products.find(q=>q.id===+x.daftraId);
  if(!p)return '<span class="muted" title="الصنف ما يتتبّع مخزون في دفترة">—</span>';
  const parts=STK.stores.map(s=>[s.name,p.bal[s.id]||0]).filter(a=>Math.abs(a[1])>0.0001),tot=parts.reduce((a,b)=>a+b[1],0);
  return `<b style="color:${tot<0?'var(--bad,#b3261e)':'inherit'}">${fmt(tot)}</b>${parts.length>1||(parts.length===1&&tot<0)?`<br><small class="muted">${parts.map(a=>esc(a[0])+' '+fmt(a[1])).join(' · ')}</small>`:parts.length===1?`<br><small class="muted">${esc(parts[0][0])}</small>`:''}`}
/* only items that have a balance are listed, unless the user asks for all of them or searches by name */
const stkHas=v=>Math.abs(num(v))>0.004;
const stkAllBtn=()=>`<button type="button" class="sm" data-stkall="1">${draft.stkAll?'📦 اللي لها رصيد فقط':'إظهار كل الأصناف'}</button>`;
function stkShown(x){if(draft.stkAll||!STK||!stkCan()||!x.daftraId||draft.itemFilter==='inactive')return true;
  const p=STK.products.find(q=>q.id===+x.daftraId);return !!p&&Object.values(p.bal).some(stkHas)}
const stkBalNote=()=>!stkCan()?'':`<span class="actions"><small class="muted">${STK?'رصيد المخزون من دفترة · آخر تحديث '+new Date(STK.at).toLocaleTimeString('ar-SA',{hour:'2-digit',minute:'2-digit'}):stkLoading?'⏳ جارٍ تحميل الأرصدة من دفترة…':''}</small><button type="button" class="sm" data-stkload="1"${stkLoading?' disabled':''}>🔄 تحديث الأرصدة</button></span>`;
/* finished products (the app's own products list) in each Daftra warehouse, only those that have a balance */
function finStockBlock(raw){
  if(!stkCan())return '';
  if(!STK&&!stkLoading&&!stkFailed)setTimeout(()=>stkLoad(false),0);
  const r2=n=>Math.round(n*100)/100,head=`<div class="sechead"><h3>${raw?'🧂 رصيد المواد لكل مستودع':'📦 رصيد المنتج التام لكل مستودع'}</h3>${stkBalNote()}</div>`;
  if(!STK)return `<section class="sec">${head}<p class="muted">${stkLoading?'⏳ جارٍ تحميل الأرصدة من دفترة…':'ما تحمّلت الأرصدة من دفترة. اضغط "تحديث الأرصدة".'}</p></section>`;
  const fin=new Set(S.products.filter(p=>p.daftraId).map(p=>+p.daftraId)),P=STK.products.filter(p=>fin.has(p.id)===!raw),neg=[];
  const cards=STK.stores.map(s=>{const L=P.map(p=>({n:p.name,c:catOf(p),q:r2(p.bal[s.id]||0)}));L.filter(x=>x.q<0).forEach(x=>neg.push(`${x.n} (${s.name}: ${fmt(x.q)})`));
    const R=L.filter(x=>x.q>0).sort((a,b)=>b.q-a.q);if(!R.length)return '';
    const line=x=>`<tr><td>${esc(x.n)}</td><td class="n"><b>${fmt(x.q)}</b></td></tr>`,cs=[...new Set(R.map(x=>x.c))].sort((a,b)=>catRank(a)-catRank(b)||a.localeCompare(b,'ar'));
    const body=raw?cs.flatMap(c=>{const G=R.filter(x=>x.c===c);return [`<tr><th colspan="2" scope="colgroup" style="text-align:start;background:color-mix(in srgb,var(--accent) 12%,transparent)">${esc(c)} <small class="muted">${fmt(G.length)} صنف</small></th></tr>`,...G.map(line)]}):R.map(line);
    return `<details class="card" open><summary style="cursor:pointer;font-weight:700">${esc(s.name)} <span class="chip done">${fmt(R.length)} صنف</span></summary><div style="margin-top:8px">${tbl('<th>الصنف</th><th class="n">الرصيد</th>',body,'','')}</div></details>`}).filter(Boolean);
  return `<section class="sec">${head}<span class="muted" style="font-size:.85rem">الأصناف اللي لها رصيد فقط، حسب دفترة الآن.</span>
  ${cards.length?`<div class="grid2">${cards.join('')}</div>`:`<p class="muted">${raw?'ما فيه مواد لها رصيد في دفترة.':'ما فيه منتج تام له رصيد في دفترة.'}</p>`}
  ${neg.length?`<div class="note">⚠️ رصيد بالسالب في دفترة: ${esc(neg.join('، '))}</div>`:''}</section>`}
/* counted quantities stay on this device (per user) until the count is sent, so a refresh never loses a half-done count */
const cntKey=()=>'cnt-'+(ME||'');
const cntKeep=()=>{try{localStorage.setItem(cntKey(),JSON.stringify(draft.stkC||{}))}catch(e){}};
const stkCounts=st=>{const k=String(st||draft.stkStore||'');if(!draft.stkC){try{draft.stkC=JSON.parse(localStorage.getItem(cntKey())||'{}')||{}}catch(e){draft.stkC={}}}return draft.stkC[k]||(draft.stkC[k]={})};
const cntNoRestore=()=>document.querySelectorAll('[id^="sk-"],#stk-q,#stk-n').forEach(el=>el.removeAttribute('id'));
const cntFilled=(st)=>Object.values(stkCounts(st)).filter(v=>v!==undefined&&v!=='').length;
const cntPending=()=>S.stock.filter(x=>x.status==='pending');
/* the banner on top of every page for management while a count waits */
function cntBanner(){if(!stkCanApprove()||view==='count')return '';const P=cntPending();if(!P.length)return '';
  return `<div class="note" style="font-weight:700;display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;border-inline-start:4px solid var(--warn)">📋 ${fmt(P.length)} جرد بانتظار اعتمادك · ${esc([...new Set(P.map(x=>x.store))].join('، '))}<a class="sm pri" href="#count" style="padding:6px 12px;border-radius:8px;text-decoration:none">راجع الآن</a></div>`}
/* balances page */
function vStock(){
  if(!stkCan())return '<div class="note">المخزون للمالك والمدير والإنتاج والمحاسبة.</div>';
  return `<div class="sechead"><h2>📦 المخزون</h2><span class="sub">رصيد كل مستودع حسب دفترة الآن</span></div>
  <div class="note" style="display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap">تبغى تجرد مستودع؟<a class="sm pri" href="#count" style="padding:6px 12px;border-radius:8px;text-decoration:none">📋 افتح الجرد</a></div>
  ${finStockBlock()}${STK?finStockBlock(true):''}`}
const CNT_IC='<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 2h6v4H9z"/><path d="M8.5 11l1.200 1.200L12 10M14 11.500h2M8.500 16l1.200 1.200L12 15M14 16.500h2"/>';
/* stocktaking: one tile for each warehouse, then the count sheet of the chosen one */
function vCount(){
  if(!stkCan())return '<div class="note">الجرد للمالك والمدير والإنتاج والمحاسبة.</div>';
  if(!STK&&!stkLoading&&!stkFailed)setTimeout(()=>stkLoad(false),0);
  if(STK&&draft.cntOpen)return cntSheet();
  const all=[...S.stock].sort((a,b)=>(b.createdAt||0)-(a.createdAt||0)),f=+draft.cntLog||0,list=all.filter(x=>!f||+x.store_id===f).slice(0,30);
  const tile=s=>{const n=STK.products.filter(p=>stkHas(p.bal[s.id])).length,k=cntFilled(s.id),mine=all.filter(x=>+x.store_id===s.id),p=mine.filter(x=>x.status==='pending').length,last=mine.find(x=>x.status!=='rejected');
    return `<button type="button" class="card" data-cntopen="${s.id}" style="display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;cursor:pointer;padding:18px 10px;height:auto;white-space:normal;color:var(--ink);font:inherit">
      <svg viewBox="0 0 24 24" aria-hidden="true" style="width:38px;height:38px;fill:none;stroke:var(--accent);stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round">${CNT_IC}</svg>
      <b style="font-size:1.05rem">${esc(s.name)}</b><small class="muted">${fmt(n)} صنف له رصيد</small>
      <small class="muted">${last?'آخر جرد '+esc(last.date):'ما انجرد من قبل'}</small>
      ${k?`<span class="chip prog">جرد ما اكتمل · ${fmt(k)} صنف</span>`:''}${p?`<span class="chip low">${fmt(p)} بانتظار الاعتماد</span>`:''}</button>`};
  return `<div class="sechead"><h2>📋 الجرد</h2><span class="sub">اختر المستودع واكتب الكمية الفعلية. ما يتغيّر شي في دفترة إلا بعد اعتماد الإدارة</span></div>
  <section class="sec"><div class="sechead"><h3>المستودعات</h3><button type="button" class="sm" data-stkload="1"${stkLoading?' disabled':''}>🔄 تحديث من دفترة</button></div>
  ${STK?`<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px">${STK.stores.map(tile).join('')}</div>`:`<p class="muted">${stkLoading||!stkFailed?'⏳ جارٍ تحميل المستودعات من دفترة…':'ما تحمّلت المستودعات. اضغط "تحديث من دفترة".'}</p>`}</section>
  <section class="sec"><div class="sechead"><h3>سجل الجرد</h3>${STK&&all.length?`<select id="cnt-log" aria-label="المستودع في السجل" style="width:auto"><option value="">كل المستودعات</option>${STK.stores.map(s=>`<option value="${s.id}"${s.id===f?' selected':''}>${esc(s.name)}</option>`).join('')}</select>`:''}</div>${list.length?list.map(stkCard).join(''):'<p class="muted">ما فيه جرد مسجّل للحين.</p>'}</section>`}
const cntSendTxt=st=>`✓ إرسال الجرد للاعتماد (${fmt(cntFilled(st))} صنف)`;
function cntDiff(p,st){const v=stkCounts(st)[p.id];if(v===undefined||v==='')return '';const d=num(v)-(p.bal[st]||0);
  return Math.abs(d)<0.0001?'<span class="muted">✓ مطابق</span>':`<span style="color:${d>0?'var(--good)':'var(--bad,#b3261e)'}">فرق <bdi dir="ltr">${d>0?'+':''}${fmt(d)}</bdi></span>`}
function cntKpis(st){const C=stkCounts(st),has=p=>C[p.id]!==undefined&&C[p.id]!=='',E=STK.products.filter(has),left=STK.products.filter(p=>stkHas(p.bal[st])&&!has(p)).length;
  const D=E.filter(p=>Math.abs(num(C[p.id])-(p.bal[st]||0))>0.0001),val=D.reduce((a,p)=>a+(num(C[p.id])-(p.bal[st]||0))*p.cost,0);
  return `<div class="kpi" style="--c:var(--accent)"><span class="lb">انجرد</span><span class="v">${fmt(E.length)}</span><span class="s">${left?`باقي ${fmt(left)} صنف له رصيد`:'اكتملت الأصناف اللي لها رصيد'}</span></div>
    <div class="kpi" style="--c:${D.length?'var(--warn)':'var(--good)'}"><span class="lb">فيها فرق</span><span class="v">${fmt(D.length)}</span><span class="s">قيمة الفرق ${fmt(Math.round(val))} ر.س تقريبًا</span></div>`}
/* typing a quantity updates its row and the totals in place, so moving to the next box is never interrupted */
function cntPaint(id){const st=+draft.stkStore,p=STK&&STK.products.find(x=>x.id===+id);if(!p)return;
  const c=document.querySelector(`[data-cntd="${p.id}"]`),k=document.querySelector('[data-cntkpi]'),b=document.querySelector('[data-stksave]');
  if(c)c.innerHTML=cntDiff(p,st);if(k)k.innerHTML=cntKpis(st);if(b&&!stkBusy){b.disabled=!cntFilled(st);b.textContent=cntSendTxt(st)}}
/* item categories come from Daftra; until the server sends them, finished products and materials are told apart by the app's own list */
const CNT_CATS=['المنتجات','المواد الخام','المواد المساعدة','المواد'],CNT_NOCAT='غيرها';
function catOf(p){if(p.cat)return p.cat;if(STK.products.some(x=>x.cat))return CNT_NOCAT;return S.products.some(x=>+x.daftraId===p.id)?'المنتجات':'المواد'}
const catRank=c=>{const i=CNT_CATS.indexOf(c);return c===CNT_NOCAT?99:i<0?50:i};
function cntCats(L){const M=new Map();L.forEach(p=>{const c=catOf(p);M.set(c,(M.get(c)||0)+1)});return [...M].sort((a,b)=>catRank(a[0])-catRank(b[0])||a[0].localeCompare(b[0],'ar'))}
function cntSheet(){
  const st=+draft.stkStore,store=STK.stores.find(s=>s.id===st)||{},C=stkCounts(),q=String(draft.stkQ||'').trim(),has=p=>C[p.id]!==undefined&&C[p.id]!=='';
  const entered=STK.products.filter(has);
  const base=STK.products.filter(p=>q?p.name.includes(q)||String(p.code).includes(q):draft.stkAll||stkHas(p.bal[st])||has(p));
  const pend=cntPending().filter(x=>+x.store_id===st).length;
  const cats=cntCats(base),cat=cats.some(c=>c[0]===draft.cntCat)?draft.cntCat:'',prods=cat?base.filter(p=>catOf(p)===cat):base;
  const chip=(k,t,n)=>`<button type="button" class="sm${k===cat?' pri':''}" data-cntcat="${esc(k)}" aria-pressed="${k===cat}">${esc(t)} (${fmt(n)})</button>`;
  const row=p=>{const sys=p.bal[st]||0,v=C[p.id],h=has(p);return `<tr style="border-top:1px solid var(--line)"><td style="padding:6px 8px">${esc(p.name)}${p.code?` <small class="muted">#${esc(p.code)}</small>`:''}</td>
      <td style="padding:6px 8px;text-align:center">${fmt(sys)}</td>
      <td style="padding:4px 8px;text-align:center"><input id="sk-${p.id}" data-stkc="${p.id}" type="number" min="0" step="any" inputmode="decimal" value="${esc(h?v:'')}" placeholder="—" aria-label="الكمية الفعلية لـ ${esc(p.name)}" style="width:88px;text-align:center"><div data-cntd="${p.id}" style="font-weight:700;font-size:.9rem;min-height:1.4em">${cntDiff(p,st)}</div></td></tr>`};
  const rows=cats.filter(c=>!cat||c[0]===cat).map(c=>`<tr><th colspan="3" scope="colgroup" style="text-align:start;padding:7px 8px;background:color-mix(in srgb,var(--accent) 12%,transparent)">${esc(c[0])} <small class="muted">${fmt(c[1])} صنف</small></th></tr>`+base.filter(p=>catOf(p)===c[0]).map(row).join('')).join('');
  return `<div class="sechead"><h2>📋 جرد ${esc(store.name||'')}</h2><button type="button" class="sm" data-cntback="1">→ كل المستودعات</button></div>
  ${pend?`<div class="note">فيه ${fmt(pend)} جرد لهذا المستودع ينتظر الاعتماد. راجعه قبل ما ترسل جرد جديد.</div>`:''}
  <div class="kpis" data-cntkpi="1">${cntKpis(st)}</div>
  <section class="sec"><div class="entry card">
    <div class="fld" style="grid-column:1/-1"><label for="stk-q">بحث</label><input id="stk-q" value="${esc(draft.stkQ||'')}" placeholder="اسم الصنف أو الكود"></div>
    ${cats.length>1?`<div class="actions" role="group" aria-label="التصنيف" style="grid-column:1/-1;flex-wrap:wrap">${chip('','كل التصنيفات',base.length)}${cats.map(c=>chip(c[0],c[0],c[1])).join('')}</div>`:''}
    <div class="actions" style="grid-column:1/-1;justify-content:space-between"><span class="muted" style="font-size:.88rem">${q?`نتائج البحث: ${fmt(prods.length)} صنف`:draft.stkAll?`كل الأصناف: ${fmt(prods.length)}`:`الأصناف اللي لها رصيد هنا: ${fmt(prods.length)}`}</span><span class="actions">${stkAllBtn()}<button type="button" class="sm" data-stkload="1"${stkLoading?' disabled':''}>🔄 تحديث الأرصدة</button></span></div>
    <div style="grid-column:1/-1"><div style="overflow:auto;max-height:60vh;border:1px solid var(--line);border-radius:10px"><table class="tbl" style="width:100%;border-collapse:collapse;font-size:.92rem">
    <thead style="position:sticky;top:0;background:var(--surface,#fff);z-index:1"><tr><th style="text-align:start;padding:8px">الصنف</th><th style="padding:8px">رصيد دفترة</th><th style="padding:8px">الفعلي والفرق</th></tr></thead><tbody>${rows||`<tr><td colspan="3" class="muted" style="padding:10px">${q?'ما فيه أصناف مطابقة للبحث':'ما فيه أصناف لها رصيد في هذا المستودع. اضغط "إظهار كل الأصناف" لو لقيت فيه شي.'}</td></tr>`}</tbody></table></div>
    <small class="muted">الصنف الفاضي ما يتغيّر. إذا الصنف خلص اكتب 0. الكميات محفوظة في هذا الجهاز لين ترسل الجرد، والإرسال يشمل كل التصنيفات.</small></div>
    <div class="fld" style="grid-column:1/-1"><label for="stk-n">ملاحظات</label><input id="stk-n" value="${esc(draft.stkNote||'')}" placeholder="مثال: جرد نهاية الشهر"></div>
    <div class="actions" style="grid-column:1/-1;justify-content:space-between"><button type="button" class="sm ghost" data-stkclear="1">مسح الكميات</button>
      <button type="button" class="pri" data-stksave="1"${stkBusy||!entered.length?' disabled':''}>${stkBusy?'⏳ جارٍ الحفظ…':cntSendTxt(st)}</button></div>
  </div></section>`}
function stkCard(x){const [t,c]=STK_ST[x.status]||[x.status,'prog'],ch=(x.lines||[]).filter(l=>Math.abs(l.diff)>0.0001);
  return `<div class="card" style="display:flex;flex-direction:column;gap:6px;border-inline-start:4px solid ${c==='done'?'var(--good)':c==='new'?'var(--bad,#b3261e)':'var(--warn)'}">
   <div class="sechead" style="margin:0"><b>📦 ${esc(x.store)} · ${esc(x.date)}</b><span class="chip ${c}">${t}</span></div>
   <span class="muted" style="font-size:.88rem">${fmt((x.lines||[]).length)} صنف مجرود · ${fmt(ch.length)} فيها فرق · قيمة الفرق ${fmt(Math.round(x.value||0))} ر.س · جرده ${esc(x.byName||'')}${x.decidedByName?` · ${x.status==='rejected'?'رفضه':'اعتمده'} ${esc(x.decidedByName)}`:''}</span>
   ${x.note?`<span>📝 ${esc(x.note)}</span>`:''}${x.reason?`<span>سبب الرفض: ${esc(x.reason)}</span>`:''}
   ${ch.length?`<details${x.status==='pending'&&stkCanApprove()?' open':''}><summary>الفروقات</summary><div style="display:flex;flex-direction:column;gap:2px;margin-top:6px;font-size:.9rem">${ch.map(l=>`<span>${l.ok===false?'❌':l.ok?'✓':'•'} ${esc(l.name)}: دفترة ${fmt(l.system)} ← الفعلي ${fmt(l.counted)} <b style="color:${l.diff>0?'var(--good)':'var(--bad,#b3261e)'}">(${l.diff>0?'+':''}${fmt(l.diff)})</b>${l.err?` <small class="muted">${esc(l.err)}</small>`:''}</span>`).join('')}</div></details>`:''}
   <div class="actions">${x.status==='pending'&&stkCanApprove()?`<button type="button" class="sm pri" data-stkapply="${esc(x.id)}">✓ اعتماد وتسوية في دفترة</button><button type="button" class="sm ghost" data-stkreject="${esc(x.id)}">✕ رفض</button>`:''}<button type="button" class="sm ghost" data-stkprint="${esc(x.id)}">🖨️ PDF</button></div></div>`}
async function stkSave(){
  if(stkBusy||!STK)return;const st=+draft.stkStore,C=stkCounts();
  const lines=STK.products.filter(p=>C[p.id]!==undefined&&C[p.id]!=='').map(p=>({product_id:p.id,counted:num(C[p.id])}));
  if(!lines.length){toast(stkErr({error:'input'}));return}
  if(lines.some(l=>l.counted<0)){toast('الكمية ما تكون بالسالب');return}
  const ch=lines.filter(l=>{const p=STK.products.find(x=>x.id===l.product_id);return Math.abs(l.counted-(p.bal[st]||0))>0.0001}).length;
  const store=(STK.stores.find(s=>s.id===st)||{}).name||'';
  if(!confirm(`إرسال جرد ${store}:\n${lines.length} صنف مجرود، منها ${ch} فيها فرق.\n\nما يتغيّر شي في دفترة إلا بعد اعتماد المالك أو المدير. متأكد؟`))return;
  stkBusy=true;render();
  try{const {data,error}=await SB.functions.invoke('daftra-stock',{body:{action:'save',store_id:st,lines,note:draft.stkNote||''}});
    if(error||!data||!data.ok){toast(stkErr(data));return}
    draft.stkC[String(st)]={};cntKeep();draft.stkNote='';draft.stkQ='';draft.cntOpen=false;cntNoRestore();
    toast(`✓ تسجّل الجرد وينتظر الاعتماد (${fmt(data.changed)} صنف فيها فرق)`);
  }catch(e){toast(stkErr())}finally{stkBusy=false;render()}}
async function stkDecide(id,apply){
  const x=byId('stock',id);if(!x||stkBusy)return;let reason='';
  const ch=(x.lines||[]).filter(l=>Math.abs(l.diff)>0.0001);
  if(apply){if(!confirm(`اعتماد جرد ${x.store} (${x.date}):\nيتسجّل في دفترة ${ch.length} حركة مخزون (إضافة أو خصم) لتصير الأرصدة مثل الكمية الفعلية.\nقيمة الفرق التقريبية: ${fmt(Math.round(x.value||0))} ر.س\n\nمتأكد؟`))return}
  else{reason=prompt('سبب الرفض (اختياري):','');if(reason===null)return}
  stkBusy=true;render();
  try{const {data,error}=await SB.functions.invoke('daftra-stock',{body:{action:apply?'apply':'reject',id,reason}});
    if(error||!data||!data.ok){toast(stkErr(data));return}
    if(apply){toast(data.failed?`⚠️ تسجّلت ${fmt(data.posted)} حركة، و${fmt(data.failed)} ما تسجّلت. شوف التفاصيل`:`✓ تمت التسوية في دفترة (${fmt(data.posted)} حركة)`);stkLoad(true)}else toast('تم رفض الجرد');
  }catch(e){toast(stkErr())}finally{stkBusy=false;render()}}
function stkPrint(id){const x=byId('stock',id);if(!x)return;const lc=l=>{if(l.cat)return l.cat;const p=STK&&STK.products.find(q=>q.id===+l.product_id);return p?catOf(p):''},PL=[...(x.lines||[])].sort((a,b)=>catRank(lc(a))-catRank(lc(b)));const [t]=STK_ST[x.status]||[x.status];
  printHTML(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>جرد ${esc(x.store)} ${esc(x.date)}</title><style>@page{size:A4 portrait;margin:12mm}body{font-family:system-ui,"Segoe UI",Tahoma,Arial,sans-serif;color:#222;font-size:11px;margin:0}.sub{color:#666}
  table{width:100%;border-collapse:collapse;margin:8px 0}th,td{border:1px solid #bbb;padding:4px 6px;text-align:start}th{background:#f1ece4}td.n{text-align:center}.sig{display:flex;gap:30px;margin-top:28px}.sig div{flex:1;border-top:1px solid #999;padding-top:4px;text-align:center}</style></head><body>
  ${brandHead('زيزكوكيز · محضر جرد مخزون <small style="font-size:11px;color:#666">STK</small>',`${esc(x.store)} · ${esc(x.date)} · مرجع ${esc(x.id)} · الحالة: ${esc(t)}`)}
  <table><tr><th>جرده</th><td>${esc(x.byName||'')}</td><th>${x.status==='rejected'?'رفضه':'اعتمده'}</th><td>${esc(x.decidedByName||'—')}</td></tr><tr><th>ملاحظات</th><td colspan="3">${esc(x.note||'')}</td></tr></table>
  <table><tr><th>#</th><th>الصنف</th><th>التصنيف</th><th>رصيد دفترة</th><th>الكمية الفعلية</th><th>الفرق</th><th>التكلفة</th><th>قيمة الفرق</th></tr>
  ${PL.map((l,i)=>`<tr><td class="n">${i+1}</td><td>${esc(l.name)}</td><td>${esc(lc(l))}</td><td class="n">${fmt(l.system)}</td><td class="n">${fmt(l.counted)}</td><td class="n">${l.diff>0?'+':''}${fmt(l.diff)}</td><td class="n">${fmt(l.cost)}</td><td class="n">${fmt(Math.round(l.diff*l.cost*100)/100)}</td></tr>`).join('')}
  <tr><th colspan="7">إجمالي قيمة الفرق</th><td class="n"><b>${fmt(Math.round((x.value||0)*100)/100)}</b></td></tr></table>
  <div class="sig"><div>أمين المستودع</div><div>المحاسب</div><div>اعتماد المدير</div></div></body></html>`)}
/* this module's own events */
document.addEventListener('input',e=>{const t=e.target;if(t.dataset&&t.dataset.stkc!==undefined){stkCounts()[t.dataset.stkc]=t.value;cntKeep();cntPaint(t.dataset.stkc);return}
  if(t.id==='stk-n'){draft.stkNote=t.value;return}
  if(t.id==='stk-q'){draft.stkQ=t.value;clearTimeout(window.__stkQ);window.__stkQ=setTimeout(()=>{const el=document.getElementById('stk-q'),pos=el&&el.selectionStart;document.querySelectorAll('[id^="sk-"]').forEach(el=>el.removeAttribute('id'));render();const n=document.getElementById('stk-q');if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch(_){}}},250)}});
document.addEventListener('change',e=>{const t=e.target;if(t.id==='cnt-log'){draft.cntLog=t.value;render();return}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;
  if(b.dataset.stkload){stkLoad(true);return}
  if(b.dataset.cntopen){draft.stkStore=+b.dataset.cntopen;draft.cntOpen=true;draft.cntCat='';draft.stkQ='';draft.stkNote='';cntNoRestore();render();window.scrollTo({top:0});return}
  if(b.dataset.cntback){draft.cntOpen=false;draft.stkQ='';cntNoRestore();render();window.scrollTo({top:0});return}
  if(b.dataset.stkall){draft.stkAll=!draft.stkAll;document.querySelectorAll('[id^="sk-"]').forEach(el=>el.removeAttribute('id'));render();return}
  if(b.dataset.cntcat!==undefined){draft.cntCat=b.dataset.cntcat;cntNoRestore();render();return}
  if(b.dataset.stksave){stkSave();return}
  if(b.dataset.stkclear){if(confirm('مسح كل الكميات المكتوبة لهذا المستودع؟')){draft.stkC[String(draft.stkStore)]={};cntKeep();document.querySelectorAll('[id^="sk-"]').forEach(el=>el.removeAttribute('id'));render()}return}
  if(b.dataset.stkapply){stkDecide(b.dataset.stkapply,true);return}
  if(b.dataset.stkreject){stkDecide(b.dataset.stkreject,false);return}
  if(b.dataset.stkprint){stkPrint(b.dataset.stkprint);return}});
