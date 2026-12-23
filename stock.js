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
function finStockBlock(){
  if(!stkCan())return '';
  if(!STK&&!stkLoading&&!stkFailed)setTimeout(()=>stkLoad(false),0);
  const r2=n=>Math.round(n*100)/100,head=`<div class="sechead"><h3>📦 رصيد المنتج التام لكل مستودع</h3>${stkBalNote()}</div>`;
  if(!STK)return `<section class="sec">${head}<p class="muted">${stkLoading?'⏳ جارٍ تحميل الأرصدة من دفترة…':'ما تحمّلت الأرصدة من دفترة. اضغط "تحديث الأرصدة".'}</p></section>`;
  const fin=new Set(S.products.filter(p=>p.daftraId).map(p=>+p.daftraId)),P=STK.products.filter(p=>fin.has(p.id)),neg=[];
  const cards=STK.stores.map(s=>{const L=P.map(p=>({n:p.name,q:r2(p.bal[s.id]||0)}));L.filter(x=>x.q<0).forEach(x=>neg.push(`${x.n} (${s.name}: ${fmt(x.q)})`));
    const R=L.filter(x=>x.q>0).sort((a,b)=>b.q-a.q);if(!R.length)return '';
    return `<details class="card" open><summary style="cursor:pointer;font-weight:700">${esc(s.name)} <span class="chip done">${fmt(R.length)} صنف</span></summary><div style="margin-top:8px">${tbl('<th>الصنف</th><th class="n">الرصيد</th>',R.map(x=>`<tr><td>${esc(x.n)}</td><td class="n"><b>${fmt(x.q)}</b></td></tr>`),'','')}</div></details>`}).filter(Boolean);
  return `<section class="sec">${head}<span class="muted" style="font-size:.85rem">الأصناف اللي لها رصيد فقط، حسب دفترة الآن.</span>
  ${cards.length?`<div class="grid2">${cards.join('')}</div>`:'<p class="muted">ما فيه منتج تام له رصيد في دفترة.</p>'}
  ${neg.length?`<div class="note">⚠️ رصيد بالسالب في دفترة: ${esc(neg.join('، '))}</div>`:''}</section>`}
const stkCounts=()=>{const k=String(draft.stkStore||'');draft.stkC=draft.stkC||{};return draft.stkC[k]||(draft.stkC[k]={})};
function vStock(){
  if(!stkCan())return '<div class="note">الجرد للمالك والمدير والإنتاج والمحاسبة.</div>';
  if(!STK&&!stkLoading&&!stkFailed)setTimeout(()=>stkLoad(false),0);
  const st=+draft.stkStore,C=stkCounts(),q=String(draft.stkQ||'').trim();
  const prods=STK?STK.products.filter(p=>q?p.name.includes(q)||String(p.code).includes(q):draft.stkAll||stkHas(p.bal[st])||(C[p.id]!==undefined&&C[p.id]!=='')):[];
  const entered=STK?STK.products.filter(p=>C[p.id]!==undefined&&C[p.id]!==''):[];
  const diffs=entered.filter(p=>Math.abs(num(C[p.id])-(p.bal[st]||0))>0.0001),val=diffs.reduce((a,p)=>a+(num(C[p.id])-(p.bal[st]||0))*p.cost,0);
  const list=[...S.stock].sort((a,b)=>(b.createdAt||0)-(a.createdAt||0)).slice(0,30);
  const pend=list.filter(x=>x.status==='pending').length;
  const table=!STK?`<p class="muted">${stkLoading?'⏳ جارٍ تحميل الأرصدة من دفترة…':'ما تحمّلت الأرصدة.'}</p>`:`<div style="overflow:auto;max-height:60vh;border:1px solid var(--line);border-radius:10px"><table class="tbl" style="width:100%;border-collapse:collapse;font-size:.92rem">
    <thead style="position:sticky;top:0;background:var(--card,#fff);z-index:1"><tr><th style="text-align:start;padding:8px">الصنف</th><th style="padding:8px">رصيد دفترة</th><th style="padding:8px">الكمية الفعلية</th><th style="padding:8px">الفرق</th></tr></thead><tbody>
    ${prods.map(p=>{const sys=p.bal[st]||0,v=C[p.id],has=v!==undefined&&v!=='',d=has?num(v)-sys:0;return `<tr style="border-top:1px solid var(--line)"><td style="padding:6px 8px">${esc(p.name)}${p.code?` <small class="muted">#${esc(p.code)}</small>`:''}</td>
      <td style="padding:6px 8px;text-align:center">${fmt(sys)}</td>
      <td style="padding:4px 8px;text-align:center"><input id="sk-${p.id}" data-stkc="${p.id}" type="number" min="0" step="any" inputmode="decimal" value="${esc(has?v:'')}" placeholder="—" aria-label="الكمية الفعلية لـ ${esc(p.name)}" style="width:96px;text-align:center"></td>
      <td style="padding:6px 8px;text-align:center;font-weight:700;color:${!has||Math.abs(d)<0.0001?'var(--muted)':d>0?'var(--good)':'var(--bad,#b3261e)'}">${!has?'':Math.abs(d)<0.0001?'✓':(d>0?'+':'')+fmt(d)}</td></tr>`}).join('')||`<tr><td colspan="4" class="muted" style="padding:10px">${q?'ما فيه أصناف مطابقة للبحث':'ما فيه أصناف لها رصيد في هذا المستودع'}</td></tr>`}
    </tbody></table></div>`;
  return `<div class="sechead"><h2>📦 الجرد والمخزون</h2><span class="sub">رصيد كل صنف من دفترة، وتكتب الكمية الفعلية، والفرق يتسجّل في دفترة بعد اعتماد الإدارة</span></div>
  <div class="kpis"><div class="kpi" style="--c:var(--accent)"><span class="lb">أصناف مجرودة الآن</span><span class="v">${fmt(entered.length)}</span><span class="s">منها ${fmt(diffs.length)} فيها فرق</span></div>
    <div class="kpi" style="--c:${val<0?'var(--bad,#b3261e)':'var(--good)'}"><span class="lb">قيمة الفرق التقريبية</span><span class="v">${fmt(Math.round(val))}</span><span class="s">ر.س بمتوسط التكلفة</span></div>
    <div class="kpi" style="--c:var(--warn)"><span class="lb">جرد بانتظار الاعتماد</span><span class="v">${fmt(pend)}</span><span class="s">${stkCanApprove()?'اعتمدها من تحت':'ينتظر المالك أو المدير'}</span></div></div>
  ${finStockBlock()}
  <section class="sec"><div class="sechead"><h3>📝 جرد جديد</h3><button type="button" class="sm" data-stkload="1">${stkLoading?'⏳ جارٍ التحميل…':'🔄 تحديث الأرصدة من دفترة'}</button></div>
   <div class="entry card">
    <div class="fld"><label for="stk-s">المستودع</label><select id="stk-s">${STK?STK.stores.map(s=>`<option value="${s.id}"${s.id===st?' selected':''}>${esc(s.name)}</option>`).join(''):'<option>…</option>'}</select></div>
    <div class="fld"><label for="stk-q">بحث</label><input id="stk-q" value="${esc(draft.stkQ||'')}" placeholder="اسم الصنف أو الكود"></div>
    <div class="actions" style="grid-column:1/-1;justify-content:space-between"><span class="muted" style="font-size:.88rem">${!STK?'':q?`نتائج البحث: ${fmt(prods.length)} صنف`:draft.stkAll?`كل الأصناف: ${fmt(prods.length)}`:`الأصناف اللي لها رصيد في هذا المستودع: ${fmt(prods.length)}`}</span>${stkAllBtn()}</div>
    <div style="grid-column:1/-1">${table}<small class="muted">اكتب الكمية الفعلية بس للأصناف اللي جردتها. الصنف الفاضي ما يتغيّر.</small></div>
    <div class="fld" style="grid-column:1/-1"><label for="stk-n">ملاحظات</label><input id="stk-n" value="${esc(draft.stkNote||'')}" placeholder="مثال: جرد نهاية الشهر"></div>
    <div class="actions" style="grid-column:1/-1;justify-content:space-between"><button type="button" class="sm ghost" data-stkclear="1">مسح الكميات</button>
      <button type="button" class="pri" data-stksave="1"${stkBusy||!entered.length?' disabled':''}>${stkBusy?'⏳ جارٍ الحفظ…':`✓ إرسال الجرد للاعتماد (${fmt(entered.length)} صنف)`}</button></div>
   </div></section>
  <section class="sec"><h3>سجل الجرد</h3>${list.length?list.map(stkCard).join(''):'<p class="muted">ما فيه جرد مسجّل للحين.</p>'}</section>`}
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
    draft.stkC[String(st)]={};draft.stkNote='';document.querySelectorAll('[id^="sk-"]').forEach(el=>el.removeAttribute('id'));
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
function stkPrint(id){const x=byId('stock',id);if(!x)return;const [t]=STK_ST[x.status]||[x.status];
  printHTML(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>جرد ${esc(x.store)} ${esc(x.date)}</title><style>@page{size:A4 portrait;margin:12mm}body{font-family:system-ui,"Segoe UI",Tahoma,Arial,sans-serif;color:#222;font-size:11px;margin:0}.sub{color:#666}
  table{width:100%;border-collapse:collapse;margin:8px 0}th,td{border:1px solid #bbb;padding:4px 6px;text-align:start}th{background:#f1ece4}td.n{text-align:center}.sig{display:flex;gap:30px;margin-top:28px}.sig div{flex:1;border-top:1px solid #999;padding-top:4px;text-align:center}</style></head><body>
  ${brandHead('زيزكوكيز · محضر جرد مخزون <small style="font-size:11px;color:#666">STK</small>',`${esc(x.store)} · ${esc(x.date)} · مرجع ${esc(x.id)} · الحالة: ${esc(t)}`)}
  <table><tr><th>جرده</th><td>${esc(x.byName||'')}</td><th>${x.status==='rejected'?'رفضه':'اعتمده'}</th><td>${esc(x.decidedByName||'—')}</td></tr><tr><th>ملاحظات</th><td colspan="3">${esc(x.note||'')}</td></tr></table>
  <table><tr><th>#</th><th>الصنف</th><th>رصيد دفترة</th><th>الكمية الفعلية</th><th>الفرق</th><th>التكلفة</th><th>قيمة الفرق</th></tr>
  ${(x.lines||[]).map((l,i)=>`<tr><td class="n">${i+1}</td><td>${esc(l.name)}</td><td class="n">${fmt(l.system)}</td><td class="n">${fmt(l.counted)}</td><td class="n">${l.diff>0?'+':''}${fmt(l.diff)}</td><td class="n">${fmt(l.cost)}</td><td class="n">${fmt(Math.round(l.diff*l.cost*100)/100)}</td></tr>`).join('')}
  <tr><th colspan="6">إجمالي قيمة الفرق</th><td class="n"><b>${fmt(Math.round((x.value||0)*100)/100)}</b></td></tr></table>
  <div class="sig"><div>أمين المستودع</div><div>المحاسب</div><div>اعتماد المدير</div></div></body></html>`)}
/* this module's own events */
document.addEventListener('input',e=>{const t=e.target;if(t.dataset&&t.dataset.stkc!==undefined){stkCounts()[t.dataset.stkc]=t.value;return}
  if(t.id==='stk-n'){draft.stkNote=t.value;return}
  if(t.id==='stk-q'){draft.stkQ=t.value;clearTimeout(window.__stkQ);window.__stkQ=setTimeout(()=>{const el=document.getElementById('stk-q'),pos=el&&el.selectionStart;document.querySelectorAll('[id^="sk-"]').forEach(el=>el.removeAttribute('id'));render();const n=document.getElementById('stk-q');if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch(_){}}},250)}});
document.addEventListener('change',e=>{const t=e.target;if(t.id==='stk-s'){draft.stkStore=+t.value;document.querySelectorAll('[id^="sk-"]').forEach(el=>el.removeAttribute('id'));render();return}
  if(t.dataset&&t.dataset.stkc!==undefined)render()});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;
  if(b.dataset.stkload){stkLoad(true);return}
  if(b.dataset.stkall){draft.stkAll=!draft.stkAll;document.querySelectorAll('[id^="sk-"]').forEach(el=>el.removeAttribute('id'));render();return}
  if(b.dataset.stksave){stkSave();return}
  if(b.dataset.stkclear){if(confirm('مسح كل الكميات المكتوبة لهذا المستودع؟')){draft.stkC[String(draft.stkStore)]={};document.querySelectorAll('[id^="sk-"]').forEach(el=>el.removeAttribute('id'));render()}return}
  if(b.dataset.stkapply){stkDecide(b.dataset.stkapply,true);return}
  if(b.dataset.stkreject){stkDecide(b.dataset.stkreject,false);return}
  if(b.dataset.stkprint){stkPrint(b.dataset.stkprint);return}});
