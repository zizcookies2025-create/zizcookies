// زيزكوكيز · التحويلات البنكية من العملاء
// المندوب يرفع صورة التحويل، يحدد تاريخه والعملاء والمبلغ لكل عميل. الإدارة تتأكد إن المبلغ وصل البنك وتعتمد،
// وعند الاعتماد يتسجّل في دفترة على حساب كل عميل بنفس تاريخ التحويل (بنك الراجحي): يسدّد فواتيره المفتوحة من الأقدم، والباقي رصيد له.
// كل الكتابة تتم عبر دالة الخادم daftra-transfer، ومفتاح دفترة ما يوصل للمتصفح.
// يُحمَّل قبل الكود الرئيسي ويستخدم دواله المشتركة (S, SB, draft, esc, fmt, num, day, toast, render, shrinkPic, sbU, canDecide…) وقت التشغيل.
const TRF_SUBMIT=['owner','admin','accounting','rep'];
const TRF_ST={pending:['بانتظار اعتماد الإدارة','prog'],posting:['جارٍ التسجيل في دفترة','prog'],partial:['تسجّل جزء منه · راجع دفترة','prog'],approved:['معتمد · تسجّل في دفترة','done'],rejected:['مرفوض','']};
let trfBusy=false;const trfDecBusy=new Set();
const trfCan=()=>TRF_SUBMIT.includes(myRole());
const trfMoney=v=>fmt(Math.round(num(v)*100)/100)+' ر.س';
/* the Daftra client list from the sync, each with a label that is unique even when two clients share a name */
function trfClients(){
  const snap=(S.meta.find(x=>x.id==='daftra-snap-clients')||{}).items||{},seen={},L=[];
  Object.entries(snap).forEach(([id,v])=>{const n=String(v.name||'').replace(/\s+/g,' ').trim();if(!n||v.active==='موقوف')return;(seen[n]=seen[n]||[]).push(id);L.push({id,n})});
  L.forEach(c=>c.lb=seen[c.n].length>1?`${c.n} #${c.id}`:c.n);
  return L.sort((a,b)=>a.lb.localeCompare(b.lb,'ar'))}
function trfBalance(name){const bd=S.meta.find(x=>x.id==='daftra-balances');const v=bd&&bd.items&&bd.items[name];return v?+v.b||0:0}
const trfPending=()=>S.transfers.filter(x=>x.status==='pending');
function trfErr(d){const e=d&&d.error||'';
  return e==='no_key'?'مفتاح دفترة غير محفوظ':e==='role'?'صلاحيتك ما تسمح بهذا':e==='date'?'تاريخ التحويل غير صحيح أو في المستقبل':e==='photo'?'أرفق صورة التحويل':e==='input'?'أضف عميل واحد على الأقل بمبلغ':e==='client'?'عميل غير موجود في دفترة':e==='size'?'الصورة كبيرة جدًا':e==='unsure'?'ما تأكد التسجيل. راجع حساب العميل في دفترة قبل أي تسجيل جديد':e==='done'?'هذا التحويل انعمل له اعتماد أو رفض من قبل':e==='reason'?'اكتب سبب الرفض':/daftra/.test(e)?'دفترة رفضت التسجيل: '+e.replace(/^Error:\s*/,'').slice(0,160):'تعذّر الاتصال. تأكد من الإنترنت وحاول مرة ثانية'}
function trfCard(x,dec){const st=TRF_ST[x.status]||[x.status,''],busy=trfDecBusy.has(x.id);
  const col=x.status==='approved'?'var(--good)':x.status==='rejected'?'var(--bad,#dc2626)':'var(--warn)';
  return `<div class="card" style="display:flex;flex-direction:column;gap:6px;border-inline-start:4px solid ${col}">
    <div class="sechead" style="margin:0"><b>🏦 ${trfMoney(x.total)}</b><span class="chip ${st[1]}">${esc(st[0])}</span></div>
    <span class="muted" style="font-size:.88rem">تاريخ التحويل ${esc(x.date)}${x.ref?' · مرجع '+esc(x.ref):''} · رفعه ${esc(x.byName||'')} ${esc(timeOf(x.createdAt))}</span>
    <div>${(x.lines||[]).map(l=>`<div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><span>👤 ${esc(l.client)}</span><b>${trfMoney(l.amount)}</b></div>${(l.posted||[]).length?`<div class="muted" style="font-size:.8rem;padding-inline-start:18px">${l.posted.map(p=>p.kind==='invoice'?`سداد فاتورة ${esc(p.invoice)}: ${trfMoney(p.amount)}`:`رصيد على حسابه: ${trfMoney(p.amount)}`).join(' · ')}</div>`:''}`).join('')}</div>
    ${x.note?`<span>📝 ${esc(x.note)}</span>`:''}
    ${x.status==='rejected'&&x.reason?`<span style="color:#b91c1c">سبب الرفض: ${esc(x.reason)} · ${esc(x.decidedName||'')}</span>`:''}
    ${x.status==='approved'?`<span class="muted" style="font-size:.85rem">اعتمده ${esc(x.decidedName||'')} ${x.decidedAt?esc(new Date(x.decidedAt).toLocaleDateString('ar',{day:'numeric',month:'short'})):''}</span>`:''}
    ${x.error&&x.status!=='approved'?`<span style="color:#b91c1c;font-size:.85rem">⚠️ ${esc(trfErr({error:x.error}))}</span>`:''}
    <div class="actions"><button type="button" class="sm" data-trfpic="${esc(x.id)}">🖼️ إشعار التحويل</button>
      ${dec&&x.status==='pending'?`<button type="button" class="sm pri" data-trfok="${esc(x.id)}"${busy?' disabled':''}>${busy?'⏳ جارٍ التسجيل في دفترة…':'✓ وصل البنك · اعتمد'}</button><button type="button" class="sm ghost" data-trfno="${esc(x.id)}"${busy?' disabled':''}>✕ رفض</button>`:''}
      ${dec&&x.status==='partial'&&!x.unsure?`<button type="button" class="sm pri" data-trfok="${esc(x.id)}"${busy?' disabled':''}>${busy?'⏳ جارٍ التسجيل في دفترة…':'↻ أكمل تسجيل الباقي'}</button>`:''}</div>
    ${x.status==='partial'&&x.unsure?'<span style="color:#b91c1c;font-size:.85rem">⚠️ ما تأكد التسجيل. راجع حساب العميل في دفترة قبل أي تسجيل جديد</span>':''}</div>`}
function vTransfers(){
  if(!trfCan())return '<div class="note">التحويلات البنكية للمناديب والمحاسبة والإدارة.</div>';
  const C=trfClients(),lines=draft.trfLines||(draft.trfLines=[{c:'',a:''}]),dec=canDecide();
  const tot=lines.reduce((s,l)=>s+num(l.a),0);
  const all=[...S.transfers].sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
  const pend=all.filter(x=>x.status==='pending'||x.status==='posting'||x.status==='partial');
  const cut=shiftDay(day,-60),done=all.filter(x=>(x.status==='approved'||x.status==='rejected')&&String(x.date||'')>=cut);
  const mon=day.slice(0,7),monOk=all.filter(x=>x.status==='approved'&&String(x.date||'').startsWith(mon));
  const form=`<section class="sec"><h3>➕ تحويل جديد</h3>
   <form class="entry card" id="fTrf">
    <div class="fld" style="grid-column:1/-1"><label>صورة التحويل أو ملف PDF (إلزامي)</label>
      ${draft.trfPhoto?`<div class="actions" style="margin-top:6px">${/^data:application\/pdf/.test(draft.trfPhoto)?`<span class="chip done" style="font-size:.95rem">📄 ${esc(draft.trfFile||'ملف PDF')}</span>`:`<img src="${draft.trfPhoto}" alt="صورة التحويل" style="max-height:180px;border-radius:8px;border:1px solid var(--line)">`}<button type="button" class="sm ghost" data-trfnopic="1">✕ إزالة الملف</button></div>`:`<div style="display:flex;gap:10px;flex-wrap:wrap">${purPick('trf-cam',true,'📷','صوّر الإشعار')}${purPick('trf-img',false,'🖼️','صورة محفوظة أو PDF')}</div><small class="muted">لازم يكون المبلغ والتاريخ واضحين</small>`}</div>
    <div class="fld"><label for="trf-d">تاريخ التحويل</label><input id="trf-d" type="date" max="${esc(todayISO())}" value="${esc(draft.trfDate||day)}"></div>
    <div class="fld"><label for="trf-r">رقم العملية / المرجع (اختياري)</label><input id="trf-r" value="${esc(draft.trfRef||'')}"></div>
    <div class="lines" style="grid-column:1/-1"><label>العملاء والمبالغ</label>${lines.map((l,i)=>{const c=C.find(c=>c.lb===l.c),b=c?trfBalance(c.n):0;
      return `<div class="line" style="grid-template-columns:1fr auto"><input style="grid-column:1/-1" data-trfl="${i}" data-k="c" list="trfCli" placeholder="العميل (اكتب واختر)" value="${esc(l.c)}" aria-label="العميل"><input data-trfl="${i}" data-k="a" type="number" min="0" step="any" inputmode="decimal" placeholder="المبلغ" value="${esc(l.a)}" aria-label="المبلغ"><button type="button" class="sm ghost" data-trfrm="${i}" aria-label="إزالة">✕</button></div>
      ${l.c?`<small class="muted" style="display:block;margin:-2px 0 6px">${c?`الرصيد المستحق عليه في دفترة: <b>${trfMoney(b)}</b>`:'⚠️ اختر العميل من القائمة'}</small>`:''}`}).join('')}
      <div><button type="button" class="sm" data-trfadd="1">+ عميل آخر</button></div></div>
    <datalist id="trfCli">${C.map(c=>`<option value="${esc(c.lb)}">`).join('')}</datalist>
    <div class="fld" style="grid-column:1/-1"><label for="trf-x">ملاحظات</label><input id="trf-x" value="${esc(draft.trfNote||'')}"></div>
    <div class="actions" style="grid-column:1/-1;justify-content:space-between"><b style="font-size:1.1rem">إجمالي التحويل: ${trfMoney(tot)}</b>
      <button class="pri" type="submit"${trfBusy?' disabled':''}>${trfBusy?'⏳ جارٍ الرفع…':'📤 رفع للاعتماد'}</button></div>
   </form></section>`;
  const wait=`<section class="sec"><h3>⏳ بانتظار الاعتماد</h3>${pend.length?pend.map(x=>trfCard(x,dec)).join(''):'<p class="muted">ما فيه تحويلات بانتظار الاعتماد.</p>'}</section>`;
  return `<div class="sechead"><h2>🏦 التحويلات البنكية</h2><span class="sub">ارفع صورة التحويل، والإدارة تعتمده بعد ما يوصل البنك، ويتسجّل على حساب العميل في دفترة بنفس تاريخ التحويل</span></div>
  <div class="kpis"><div class="kpi" style="--c:var(--warn)"><span class="lb">بانتظار الاعتماد</span><span class="v">${fmt(pend.length)}</span><span class="s">${trfMoney(pend.reduce((s,x)=>s+num(x.total),0))}</span></div>
   <div class="kpi" style="--c:var(--good)"><span class="lb">المعتمد في ${esc(mon)}</span><span class="v">${fmt(monOk.length)}</span><span class="s">${trfMoney(monOk.reduce((s,x)=>s+num(x.total),0))}</span></div></div>
  ${dec&&pend.length?wait+form:form+wait}
  <section class="sec"><h3>آخر 60 يوم</h3>${done.length?done.map(x=>trfCard(x,false)).join(''):'<p class="muted">ما فيه تحويلات معتمدة أو مرفوضة في آخر 60 يوم.</p>'}</section>`}
/* the banner on top of every page for management while transfers wait */
function trfBanner(){if(!canDecide()||!S.transfers||view==='transfers')return '';const P=trfPending();if(!P.length)return '';
  return `<div class="note" style="font-weight:700;display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;border-inline-start:4px solid var(--warn)">🏦 ${fmt(P.length)} تحويل بنكي بانتظار تأكيد وصوله للبنك · ${trfMoney(P.reduce((s,x)=>s+num(x.total),0))}<a class="sm pri" href="#transfers" style="padding:6px 12px;border-radius:8px;text-decoration:none">راجع الآن</a></div>`}
async function trfPhotoPick(file){if(!file)return;try{const pdf=file.type==='application/pdf'||/\.pdf$/i.test(file.name||'');
    if(pdf&&file.size>8*1024*1024){toast('ملف PDF كبير جدًا (الحد 8 ميقا)');return}
    const blob=pdf?new Blob([file],{type:'application/pdf'}):await shrinkPic(file);draft.trfFile=file.name||'';draft.trfPhoto=await new Promise(ok=>{const fr=new FileReader();fr.onload=()=>ok(fr.result);fr.readAsDataURL(blob)});render()}catch(e){toast('تعذّر قراءة الملف')}}
async function trfSave(){
  if(trfBusy)return;const C=trfClients();
  if(!draft.trfPhoto){toast('أرفق صورة التحويل أو ملف PDF');return}
  const date=val('trf-d');if(!date||date>todayISO()){toast('اختر تاريخ التحويل');return}
  const bad=[],lines=[];(draft.trfLines||[]).forEach(l=>{if(!l.c&&!l.a)return;const c=C.find(c=>c.lb===String(l.c).trim());if(!c||num(l.a)<=0){bad.push(l.c||'سطر');return}lines.push({client_id:c.id,amount:num(l.a),lb:c.lb})});
  if(bad.length){toast('اختر العميل من القائمة واكتب المبلغ: '+bad[0]);return}
  if(!lines.length){toast('أضف عميل واحد على الأقل بمبلغ');return}
  const tot=lines.reduce((s,l)=>s+l.amount,0);
  if(!confirm(`رفع تحويل بنكي للاعتماد:\nالتاريخ: ${date}\n${lines.map(l=>`${l.lb}: ${fmt(l.amount)} ر.س`).join('\n')}\nالإجمالي: ${fmt(tot)} ر.س\n\nمتأكد؟`))return;
  trfBusy=true;render();
  try{const {data,error}=await SB.functions.invoke('daftra-transfer',{body:{action:'submit',date,photo:draft.trfPhoto,ref:val('trf-r'),note:val('trf-x'),lines:lines.map(l=>({client_id:l.client_id,amount:l.amount}))}});
    if(error||!data||!data.ok){toast(await trfFail(error,data));return}
    draft.trfLines=[{c:'',a:''}];draft.trfPhoto='';draft.trfRef='';draft.trfNote='';draft.trfDate='';skipRestore=true;
    toast(`✓ انرفع التحويل للاعتماد · ${fmt(data.total)} ر.س`);
  }catch(e){toast(trfErr())}finally{trfBusy=false;render()}}
async function trfDecide(id,ok){const x=S.transfers.find(t=>t.id===id);if(!x||trfDecBusy.has(id))return;let reason='';
  if(ok){if(!confirm(`تأكيد وصول التحويل للبنك وتسجيله في دفترة:\nالتاريخ: ${x.date}\n${(x.lines||[]).map(l=>`${l.client}: ${fmt(l.amount)} ر.س`).join('\n')}\nالإجمالي: ${fmt(x.total)} ر.س\n\nيتسجّل من بنك الراجحي على حساب كل عميل. متأكد؟`))return}
  else{reason=(prompt('سبب الرفض؟')||'').trim();if(!reason)return}
  trfDecBusy.add(id);render();
  try{const {data,error}=await SB.functions.invoke('daftra-transfer',{body:{action:ok?'approve':'reject',id,reason}});
    if(error||!data||!data.ok){toast(await trfFail(error,data));return}
    toast(ok?'✓ تسجّل في دفترة على حساب العميل بتاريخ التحويل':'تم رفض التحويل');
  }catch(e){toast(trfErr())}finally{trfDecBusy.delete(id);try{await loadAll()}catch(e){}render()}}
async function trfFail(error,data){if(data&&data.error)return trfErr(data);try{return trfErr(await error.context.json())}catch(e){return trfErr()}}
function trfShowPhoto(id){const x=S.transfers.find(t=>t.id===id);picOpen('daftra-transfer',id,x&&x.photo,'إشعار التحويل')}
/* this module's own events */
document.addEventListener('submit',e=>{if(e.target.id==='fTrf'){e.preventDefault();trfSave()}});
document.addEventListener('input',e=>{const t=e.target;if(!t.dataset)return;
  if(t.dataset.trfl!==undefined){const L=draft.trfLines||(draft.trfLines=[{c:'',a:''}]);if(L[+t.dataset.trfl])L[+t.dataset.trfl][t.dataset.k]=t.value;return}
  if(t.id==='trf-d')draft.trfDate=t.value;else if(t.id==='trf-r')draft.trfRef=t.value;else if(t.id==='trf-x')draft.trfNote=t.value});
document.addEventListener('change',e=>{const t=e.target;if(t.id==='trf-img'||t.id==='trf-cam'){trfPhotoPick(t.files&&t.files[0]);t.value='';return}
  if(t.dataset&&t.dataset.trfl!==undefined)render()});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;
  if(b.dataset.trfadd){(draft.trfLines=draft.trfLines||[]).push({c:'',a:''});render();return}
  if(b.dataset.trfrm!==undefined){draft.trfLines.splice(+b.dataset.trfrm,1);if(!draft.trfLines.length)draft.trfLines=[{c:'',a:''}];render();return}
  if(b.dataset.trfnopic){draft.trfPhoto='';draft.trfFile='';render();return}
  if(b.dataset.trfpic){trfShowPhoto(b.dataset.trfpic);return}
  if(b.dataset.trfok){trfDecide(b.dataset.trfok,true);return}
  if(b.dataset.trfno){trfDecide(b.dataset.trfno,false);return}});
