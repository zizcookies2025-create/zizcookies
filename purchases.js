// زيزكوكيز · المشتريات: تصوير فاتورة المورد وتسجيلها في دفترة مباشرة
// يُحمَّل قبل الكود الرئيسي في index.html ويستخدم دواله المشتركة (S, SB, esc, fmt, draft, render…) وقت التشغيل.
// التسجيل في دفترة يتم عبر دالة الخادم daftra-purchase، ومفتاح دفترة ما يوصل للمتصفح.
const PUR_ROLES=['owner','admin','accounting','production'];
let PUR_LK=null,purBusy=false,purLkBusy=false;
const DAFTRA_PUR_URL=id=>`https://wwwsalh112233442025.daftra.com/owner/purchase_invoices/view/${encodeURIComponent(id)}`;
const purCan=()=>PUR_ROLES.includes(myRole());
async function purLookups(force){
  if(purLkBusy||(PUR_LK&&!force))return;purLkBusy=true;render();
  try{const {data,error}=await SB.functions.invoke('daftra-purchase',{body:{action:'lookups'}});
    if(error||!data||!data.ok){toast(purErr(data));return}
    PUR_LK={suppliers:data.suppliers.sort((a,b)=>a.name.localeCompare(b.name,'ar')),products:data.products.sort((a,b)=>a.name.localeCompare(b.name,'ar')),at:Date.now()};
  }catch(e){toast(purErr())}finally{purLkBusy=false;render()}}
const purErr=d=>{const e=d&&d.error||'';return e==='no_key'?'مفتاح دفترة غير محفوظ. احفظه من تبويب الصلاحيات':e==='role'?'صلاحيتك ما تسمح بتسجيل المشتريات':e==='input'?'اختر المورد وأضف صنف بكمية وسعر':/daftra/.test(e)?'دفترة رفضت الفاتورة: '+e.replace(/^Error:\s*/,'').slice(0,160):'تعذّر الاتصال. تأكد من الإنترنت وحاول مرة ثانية'};
const purProd=name=>{const n=String(name||'').trim();return PUR_LK&&PUR_LK.products.find(p=>p.name===n||`${p.name} #${p.code}`===n)};
const purLineTotal=l=>num(l.q)*num(l.pr)/(draft.purIncl?1.15:1);
function vPurchases(){
  if(!purCan())return '<div class="note">تسجيل المشتريات للمالك والمدير والمحاسبة والإنتاج.</div>';
  if(!PUR_LK&&!purLkBusy)setTimeout(()=>purLookups(false),0);
  const lines=draft.purLines||(draft.purLines=[{p:'',q:'',pr:''}]),sub=lines.reduce((a,l)=>a+purLineTotal(l),0);
  const mon=day.slice(0,7),list=S.purchases.filter(x=>String(x.date||'').startsWith(mon)).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
  const monTot=list.reduce((a,x)=>a+num(x.total),0);
  const sup=PUR_LK?PUR_LK.suppliers:[],prods=PUR_LK?PUR_LK.products:[];
  const form=`<section class="sec"><div class="sechead"><h3>🧾 تسجيل فاتورة مشتريات</h3><button type="button" class="sm" data-purlk="1">${purLkBusy?'⏳ جارٍ التحميل من دفترة…':'🔄 تحديث الموردين والأصناف من دفترة'}</button></div>
   <form class="entry card" id="fPur">
    <div class="fld" style="grid-column:1/-1"><label for="pu-img">📷 صورة الفاتورة</label><input id="pu-img" type="file" accept="image/*" capture="environment">
      ${draft.purPhoto?`<div class="actions" style="margin-top:6px"><img src="${draft.purPhoto}" alt="صورة الفاتورة" style="max-height:160px;border-radius:8px;border:1px solid var(--line)"><button type="button" class="sm" data-purread="1"${purReading?' disabled':''}>🤖 اقرأ الفاتورة مرة ثانية</button><button type="button" class="sm ghost" data-purnopic="1">✕ إزالة الصورة</button></div>`:'<small class="muted">صوّر الفاتورة كاملة وواضحة، وأنا أقرأها وأعبّي البيانات عنك</small>'}</div>
    ${purReadBox()}
    <div class="fld"><label for="pu-s">المورد</label><select id="pu-s" required><option value="">${PUR_LK?'اختر المورد':'جارٍ تحميل الموردين…'}</option>${sup.map(s=>`<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></div>
    <div class="fld"><label for="pu-d">تاريخ الفاتورة</label><input id="pu-d" type="date" value="${esc(day)}"></div>
    <div class="fld"><label for="pu-n">رقم فاتورة المورد</label><input id="pu-n" placeholder="الرقم المكتوب على فاتورته"></div>
    <div class="fld" style="grid-column:1/-1"><label style="display:flex;gap:8px;align-items:center;cursor:pointer"><input type="checkbox" id="pu-incl"${draft.purIncl?' checked':''} style="width:20px;height:20px"> الأسعار اللي بكتبها شاملة الضريبة 15%</label></div>
    <div class="lines" style="grid-column:1/-1">${lines.map((l,i)=>`<div class="line" style="grid-template-columns:minmax(0,2fr) 90px 110px auto"><input id="pl-p-${i}" data-purl="${i}" data-k="p" list="purProds" placeholder="الصنف (اكتب واختر)" value="${esc(l.p)}" aria-label="الصنف"><input id="pl-q-${i}" data-purl="${i}" data-k="q" type="number" min="0" step="any" inputmode="decimal" placeholder="الكمية" value="${esc(l.q)}"><input id="pl-r-${i}" data-purl="${i}" data-k="pr" type="number" min="0" step="any" inputmode="decimal" placeholder="سعر الوحدة" value="${esc(l.pr)}"><button type="button" class="sm ghost" data-purrm="${i}" aria-label="إزالة">✕</button></div>`).join('')}
      <div><button type="button" class="sm" data-puradd="1">+ صنف آخر</button></div></div>
    <datalist id="purProds">${prods.map(p=>`<option value="${esc(p.code?`${p.name} #${p.code}`:p.name)}">`).join('')}</datalist>
    <div class="fld" style="grid-column:1/-1"><label for="pu-x">ملاحظات</label><input id="pu-x"></div>
    <div class="actions" style="grid-column:1/-1;justify-content:space-between"><span><b>قبل الضريبة:</b> ${fmt(sub)} · <b>الضريبة:</b> ${fmt(sub*0.15)} · <b style="font-size:1.1rem">الإجمالي: ${fmt(sub*1.15)} ر.س</b></span>
      <button class="pri" type="submit"${purBusy?' disabled':''}>${purBusy?'⏳ جارٍ التسجيل في دفترة…':'✓ تسجيل في دفترة'}</button></div>
   </form></section>`;
  return `<div class="sechead"><h2>🧾 المشتريات</h2><span class="sub">الفاتورة تنسجل في دفترة مباشرة وتنحفظ صورتها هنا</span></div>
  <div class="kpis"><div class="kpi" style="--c:var(--accent)"><span class="lb">مشتريات ${esc(mon)}</span><span class="v">${fmt(monTot)}</span><span class="s">ر.س شامل الضريبة · ${fmt(list.length)} فاتورة من التطبيق</span></div></div>
  ${form}
  <section class="sec"><h3>الفواتير المسجّلة من التطبيق · ${esc(mon)}</h3>${list.length?list.map(x=>`<div class="card" style="display:flex;flex-direction:column;gap:6px;border-inline-start:4px solid ${x.daftraId?'var(--good)':'var(--warn)'}">
    <div class="sechead" style="margin:0"><b>🧾 ${esc(x.supplier)}</b><span class="actions">${x.daftraId?`<a class="chip done" href="${DAFTRA_PUR_URL(x.daftraId)}" target="_blank" rel="noopener">دفترة #${esc(x.daftraNo||x.daftraId)}</a>`:'<span class="chip prog">بدون رقم دفترة</span>'}<b>${fmt(x.total)} ر.س</b></span></div>
    <span class="muted" style="font-size:.88rem">${esc(x.date)}${x.supplierNo?' · فاتورة المورد '+esc(x.supplierNo):''} · سجّلها ${esc(x.byName||'')} ${esc(timeOf(x.createdAt))}</span>
    <span style="font-size:.9rem">${(x.items||[]).map(i=>`${esc(i.item)} × ${fmt(i.quantity)} @ ${fmt(i.unit_price)}`).join('، ')}</span>
    ${x.notes?`<span>📝 ${esc(x.notes)}</span>`:''}
    <div class="actions">${x.photo?`<button type="button" class="sm" data-purpic="${esc(x.id)}">🖼️ صورة الفاتورة</button>`:''}<button type="button" class="sm ghost" data-purprint="${esc(x.id)}">🖨️ PDF</button></div></div>`).join(''):'<p class="muted">ما فيه فواتير مسجّلة من التطبيق في هذا الشهر.</p>'}</section>`}
async function purPhotoPick(file){if(!file)return;try{const blob=await shrinkPic(file);draft.purPhoto=await new Promise(ok=>{const fr=new FileReader();fr.onload=()=>ok(fr.result);fr.readAsDataURL(blob)});draft.purRead=null;render();purRead()}catch(e){toast('تعذّر قراءة الصورة')}}
/* read the photo with Claude on the server and fill the form; the person reviews it before anything goes to Daftra */
let purReading=false;
async function purRead(){
  if(purReading||!draft.purPhoto)return;purReading=true;render();
  try{if(!PUR_LK)await purLookups(false);for(let t=0;!PUR_LK&&t<40;t++)await new Promise(ok=>setTimeout(ok,500));
    const {data,error}=await SB.functions.invoke('daftra-purchase',{body:{action:'read',photo:draft.purPhoto}});
    if(error||!data||!data.ok){const e=data&&data.error;toast(e==='no_ai_key'?'القراءة التلقائية تحتاج مفتاح Claude API (المالك يضيفه). عبّي الفاتورة يدويًا':e==='unreadable'?'ما قدرت أقرأ الفاتورة. صوّرها أوضح أو عبّيها يدويًا':'تعذّرت قراءة الفاتورة. عبّيها يدويًا');return}
    const inv=data.invoice||{},P=PUR_LK?PUR_LK.products:[],disp=p=>p.code?`${p.name} #${p.code}`:p.name;
    const lines=(inv.items||[]).filter(x=>x.quantity>0).map(x=>{const p=P.find(p=>p.id===x.product_id);return{p:p?disp(p):x.name,q:String(x.quantity),pr:String(x.unit_price),miss:!p}});
    if(lines.length){draft.purLines=lines;document.querySelectorAll('[id^="pl-"]').forEach(el=>el.removeAttribute('id'))}draft.purIncl=false;const inc=document.getElementById('pu-incl');if(inc)inc.checked=false;
    const sub=lines.reduce((a,l)=>a+num(l.q)*num(l.pr),0);
    draft.purRead={supplier:inv.supplier_name||'',supOk:!!inv.supplier_id,total:+inv.total||0,calc:Math.round(sub*1.15*100)/100,miss:lines.filter(l=>l.miss).map(l=>l.p),notes:inv.notes||''};
    render();
    const set=(id,v)=>{const el=document.getElementById(id);if(el&&v)el.value=v};
    set('pu-s',inv.supplier_id?String(inv.supplier_id):'');set('pu-d',/^\d{4}-\d{2}-\d{2}$/.test(inv.date||'')?inv.date:'');set('pu-n',inv.invoice_no||'');
    toast('✓ قريت الفاتورة. راجع البيانات قبل التسجيل');
  }catch(e){toast('تعذّرت قراءة الفاتورة. عبّيها يدويًا')}finally{purReading=false;render()}}
const purReadBox=()=>{const r=draft.purRead;if(purReading)return '<div class="note" style="grid-column:1/-1">⏳ جارٍ قراءة الفاتورة… لحظات</div>';if(!r)return '';
  const diff=r.total&&Math.abs(r.total-r.calc)>1;
  return `<div class="note" style="grid-column:1/-1;display:flex;flex-direction:column;gap:4px">🤖 <b>عبّيت البيانات من الصورة. راجعها قبل التسجيل.</b>
    ${r.supOk?'':`<span>⚠️ المورد «${esc(r.supplier)}» ما لقيته في دفترة. اختره من القائمة.</span>`}
    ${r.miss.length?`<span>⚠️ أصناف ما لقيتها في دفترة: ${r.miss.map(esc).join('، ')}. اختر الصنف الصحيح من القائمة.</span>`:''}
    ${r.total?`<span>${diff?'⚠️':'✓'} إجمالي الفاتورة ${fmt(r.total)} ر.س · المحسوب ${fmt(r.calc)} ر.س${diff?' (فيه فرق، راجع الأسعار والكميات)':''}</span>`:''}
    ${r.notes?`<span>📝 ${esc(r.notes)}</span>`:''}</div>`};
async function savePurchase(){
  if(purBusy)return;if(!PUR_LK){toast('انتظر تحميل الموردين والأصناف من دفترة');return}
  const supplier_id=val('pu-s');if(!supplier_id){toast('اختر المورد');return}
  const bad=[],items=[];(draft.purLines||[]).forEach(l=>{if(!l.p&&!l.q&&!l.pr)return;const p=purProd(l.p);if(!p||num(l.q)<=0||l.pr===''){bad.push(l.p||'سطر');return}
    items.push({product_id:p.id,item:p.name,quantity:num(l.q),unit_price:+(num(l.pr)/(draft.purIncl?1.15:1)).toFixed(4)})});
  if(bad.length){toast('صنف غير موجود في دفترة أو بدون كمية وسعر: '+bad[0]);return}
  if(!items.length){toast('أضف صنف واحد على الأقل');return}
  const sup=PUR_LK.suppliers.find(s=>String(s.id)===supplier_id),tot=items.reduce((a,x)=>a+x.quantity*x.unit_price,0)*1.15;
  if(!draft.purPhoto&&!confirm('ما أرفقت صورة الفاتورة. تسجّل بدون صورة؟'))return;
  if(!confirm(`تسجيل فاتورة مشتريات في دفترة:\nالمورد: ${sup?sup.name:''}\nعدد الأصناف: ${items.length}\nالإجمالي: ${fmt(tot)} ر.س شامل الضريبة\n\nمتأكد؟`))return;
  purBusy=true;render();
  try{const {data,error}=await SB.functions.invoke('daftra-purchase',{body:{action:'create',supplier_id,date:val('pu-d')||day,supplier_no:val('pu-n'),notes:val('pu-x'),items,photo:draft.purPhoto||''}});
    if(error||!data||!data.ok){toast(purErr(data));return}
    draft.purLines=[{p:'',q:'',pr:''}];draft.purPhoto='';draft.purRead=null;clear(['pu-s','pu-n','pu-x']);skipRestore=true;
    toast(`✓ تسجّلت في دفترة${data.daftraNo?' برقم '+data.daftraNo:''} · ${fmt(data.total)} ر.س`);
  }catch(e){toast(purErr())}finally{purBusy=false;render()}}
async function purShowPhoto(id){try{const {data,error}=await SB.functions.invoke('daftra-purchase',{body:{action:'photo',id}});if(error||!data||!data.ok){toast('تعذّر فتح الصورة');return}window.open(sbU(data.url),'_blank','noopener')}catch(e){toast('تعذّر فتح الصورة')}}
async function purPrint(id){const x=byId('purchases',id);if(!x)return;let img='';
  if(x.photo){try{const {data}=await SB.functions.invoke('daftra-purchase',{body:{action:'photo',id}});if(data&&data.ok)img=sbU(data.url)}catch(e){}}
  const sub=(x.items||[]).reduce((a,i)=>a+num(i.quantity)*num(i.unit_price),0);
  printHTML(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>مشتريات ${esc(x.daftraNo||x.id)}</title><style>@page{size:A4 portrait;margin:12mm}body{font-family:system-ui,"Segoe UI",Tahoma,Arial,sans-serif;color:#222;font-size:11px;margin:0}.sub{color:#666}
  table{width:100%;border-collapse:collapse;margin:8px 0}th,td{border:1px solid #bbb;padding:5px 7px;text-align:start}th{background:#f1ece4}td.n{text-align:center}img.inv{max-width:100%;max-height:150mm;border:1px solid #ccc;margin-top:10px}</style></head><body>
  ${brandHead('زيزكوكيز · فاتورة مشتريات <small style="font-size:11px;color:#666">PUR</small>',`رقم دفترة ${esc(x.daftraNo||'—')} · مرجع التطبيق ${esc(x.id)} · ${esc(x.date)}`)}
  <table><tr><th>المورد</th><td>${esc(x.supplier)}</td><th>رقم فاتورة المورد</th><td>${esc(x.supplierNo||'—')}</td></tr><tr><th>سجّلها</th><td>${esc(x.byName||'')}</td><th>الملاحظات</th><td>${esc(x.notes||'')}</td></tr></table>
  <table><tr><th>#</th><th>الصنف</th><th>الكمية</th><th>سعر الوحدة</th><th>الإجمالي</th></tr>${(x.items||[]).map((i,k)=>`<tr><td class="n">${k+1}</td><td>${esc(i.item)}</td><td class="n">${fmt(i.quantity)}</td><td class="n">${fmt(i.unit_price)}</td><td class="n">${fmt(num(i.quantity)*num(i.unit_price))}</td></tr>`).join('')}
  <tr><th colspan="4">قبل الضريبة</th><td class="n">${fmt(sub)}</td></tr><tr><th colspan="4">ضريبة القيمة المضافة 15%</th><td class="n">${fmt(sub*0.15)}</td></tr><tr><th colspan="4">الإجمالي</th><td class="n"><b>${fmt(x.total)}</b></td></tr></table>
  ${img?`<img class="inv" src="${esc(img)}" alt="صورة الفاتورة">`:''}</body></html>`)}
/* this module's own events */
document.addEventListener('submit',e=>{if(e.target.id==='fPur'){e.preventDefault();savePurchase()}});
document.addEventListener('input',e=>{const t=e.target;if(t.dataset&&t.dataset.purl!==undefined){const L=draft.purLines||(draft.purLines=[{p:'',q:'',pr:''}]);if(L[+t.dataset.purl])L[+t.dataset.purl][t.dataset.k]=t.value}});
document.addEventListener('change',e=>{const t=e.target;if(t.id==='pu-img'){purPhotoPick(t.files&&t.files[0]);t.value='';return}
  if(t.id==='pu-incl'){draft.purIncl=t.checked;render();return}
  if(t.dataset&&t.dataset.purl!==undefined&&t.dataset.k!=='p')render()});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;
  if(b.dataset.purlk){purLookups(true);return}
  if(b.dataset.puradd){(draft.purLines=draft.purLines||[]).push({p:'',q:'',pr:''});render();return}
  if(b.dataset.purrm!==undefined){draft.purLines.splice(+b.dataset.purrm,1);if(!draft.purLines.length)draft.purLines=[{p:'',q:'',pr:''}];document.querySelectorAll('[id^="pl-"]').forEach(el=>el.removeAttribute('id'));render();return}
  if(b.dataset.purnopic){draft.purPhoto='';draft.purRead=null;render();return}
  if(b.dataset.purread){purRead();return}
  if(b.dataset.purpic){purShowPhoto(b.dataset.purpic);return}
  if(b.dataset.purprint){purPrint(b.dataset.purprint);return}});
