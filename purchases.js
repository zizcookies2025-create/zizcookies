// زيزكوكيز · المشتريات: تصوير فاتورة المورد وتسجيلها في دفترة مباشرة
// يُحمَّل قبل الكود الرئيسي في index.html ويستخدم دواله المشتركة (S, SB, esc, fmt, draft, render…) وقت التشغيل.
// التسجيل في دفترة يتم عبر دالة الخادم daftra-purchase، ومفتاح دفترة ما يوصل للمتصفح.
const PUR_ROLES=['owner','admin','accounting','production'],PUR_POST=['owner','admin','accounting'];
const PUR_PAY={cash:'💵 نقدي',bank:'🏦 بنك',credit:'📒 آجل'};
let purCapBusy=false;const purRowBusy=new Set();
let PUR_LK=null,purBusy=false,purLkBusy=false,purLkTried=false;
const DAFTRA_PUR_URL=id=>`https://wwwsalh112233442025.daftra.com/owner/purchase_invoices/view/${encodeURIComponent(id)}`;
const purCan=()=>PUR_ROLES.includes(myRole()),purPost=()=>PUR_POST.includes(myRole());
const purIsPdf=x=>/^data:application\/pdf|\.pdf$/.test(x||'');
async function purLookups(force){
  if(purLkBusy||(PUR_LK&&!force))return;purLkBusy=true;render();
  try{const {data,error}=await SB.functions.invoke('daftra-purchase',{body:{action:'lookups'}});
    if(error||!data||!data.ok){toast(purErr(data));return}
    PUR_LK={suppliers:data.suppliers.sort((a,b)=>a.name.localeCompare(b.name,'ar')),products:data.products.sort((a,b)=>a.name.localeCompare(b.name,'ar')),at:Date.now()};
  }catch(e){toast(purErr())}finally{purLkBusy=false;render()}}
const purErr=d=>{const e=d&&d.error||'';return e==='no_key'?'مفتاح دفترة غير محفوظ. احفظه من تبويب الصلاحيات':e==='role'?'صلاحيتك ما تسمح بتسجيل المشتريات':e==='input'?'اختر المورد وأضف صنف بكمية وسعر':e==='pay'?'اختر طريقة الدفع: نقدي أو بنك':e==='photo'?'أرفق صورة الفاتورة أو ملف PDF':e==='size'?'الملف كبير جدًا (الحد 8 ميقا)':e==='done'?'هذي الفاتورة تسجّلت أو انلغت من قبل':e==='nolink'?'ما لقيت فاتورة شراء بهذا الرقم في دفترة':e==='no'?'اكتب رقم الفاتورة في دفترة':/daftra/.test(e)?'دفترة رفضت الفاتورة: '+e.replace(/^Error:\s*/,'').slice(0,160):'تعذّر الاتصال. تأكد من الإنترنت وحاول مرة ثانية'};
const purProd=name=>{const n=String(name||'').trim();return PUR_LK&&PUR_LK.products.find(p=>p.name===n||`${p.name} #${p.code}`===n)};
const purLineTotal=l=>num(l.q)*num(l.pr)/(draft.purIncl?1.15:1);
const purPayPick=(cur,opts,key)=>`<div role="group" aria-label="طريقة الدفع" style="display:flex;gap:8px;flex-wrap:wrap">${opts.map(k=>`<button type="button" class="${cur===k?'pri':''}" data-${key}="${k}" aria-pressed="${cur===k}" style="flex:1;min-width:100px;min-height:52px;font-size:1.05rem;font-weight:700">${PUR_PAY[k]}</button>`).join('')}</div>`;
const purPick=(id,cam,ic,tx)=>`<label for="${id}" style="flex:1;min-width:130px;min-height:104px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;cursor:pointer;border:2px dashed var(--accent);border-radius:14px;padding:12px;font-weight:700;text-align:center;color:var(--ink)"><span style="font-size:2.2rem;line-height:1.1" aria-hidden="true">${ic}</span>${tx}<input id="${id}" type="file" accept="${cam?'image/*':'image/*,application/pdf,.pdf'}"${cam?' capture="environment"':''} style="position:absolute;width:1px;height:1px;opacity:0"></label>`;
function purCapCard(){const f=draft.pcPhoto;
  return `<section class="sec"><h3>📷 صوّر فاتورة للتسجيل</h3><div class="card" style="display:flex;flex-direction:column;gap:12px">
    ${f?`<div class="actions">${purIsPdf(f)?`<span class="chip done" style="font-size:.95rem">📄 ${esc(draft.pcFile||'ملف PDF')}</span>`:`<img src="${f}" alt="صورة الفاتورة" style="max-height:200px;max-width:100%;border-radius:8px;border:1px solid var(--line)">`}<button type="button" class="sm ghost" data-pcno="1">✕ تغيير الصورة</button></div>`
      :`<div style="display:flex;gap:10px;flex-wrap:wrap">${purPick('pc-cam',true,'📷','صوّر الفاتورة')}${purPick('pc-file',false,'🖼️','صورة محفوظة أو PDF')}</div>`}
    <div class="fld"><label>كيف اندفعت؟</label>${purPayPick(draft.pcPay,['cash','bank'],'pcpay')}</div>
    <div class="fld"><label for="pc-x">ملاحظة (اختياري)</label><input id="pc-x" placeholder="مثال: اسم المورد"></div>
    <button type="button" class="pri" data-pcsave="1" style="min-height:48px"${purCapBusy?' disabled':''}>${purCapBusy?'⏳ جارٍ الحفظ…':'📤 حفظ للتسجيل'}</button></div></section>`}
function purWaitCard(x){const busy=purRowBusy.has(x.id),post=x.status==='posting';
  return `<div class="card" style="display:flex;flex-direction:column;gap:6px;border-inline-start:4px solid var(--warn)">
    <div class="sechead" style="margin:0"><b>${PUR_PAY[x.pay]||''}</b><span class="chip prog">${post?'تأكد من دفترة قبل ما تعيد':'بانتظار التسجيل'}</span></div>
    <span class="muted" style="font-size:.88rem">صوّرها ${esc(x.byName||'')} ${esc(timeOf(x.createdAt))} · ${esc(x.date)}</span>
    ${x.notes?`<span>📝 ${esc(x.notes)}</span>`:''}
    <div class="actions"><button type="button" class="sm" data-purpic="${esc(x.id)}">${purIsPdf(x.photo)?'📄 ملف الفاتورة':'🖼️ صورة الفاتورة'}</button>
      ${purPost()?`${post?'':`<button type="button" class="sm pri" data-purdo="${esc(x.id)}"${busy?' disabled':''}>✍️ سجّلها في دفترة</button>`}<button type="button" class="sm" data-purlink="${esc(x.id)}"${busy?' disabled':''}>🔗 مسجّلة في دفترة</button>`:''}
      ${!post&&(purPost()||(ME&&x.createdBy===ME))?`<button type="button" class="sm ghost" data-purcancel="${esc(x.id)}"${busy?' disabled':''}>✕ إلغاء</button>`:''}</div></div>`}
function vPurchases(){
  if(!purCan())return '<div class="note">تسجيل المشتريات للمالك والمدير والمحاسبة والإنتاج.</div>';
  const open=purPost()&&!!draft.purForm;if(open&&!PUR_LK&&!purLkBusy&&!purLkTried){purLkTried=true;setTimeout(()=>purLookups(false),0)}
  const lines=draft.purLines||(draft.purLines=[{p:'',q:'',pr:''}]),sub=lines.reduce((a,l)=>a+purLineTotal(l),0);
  const mon=day.slice(0,7),wait=S.purchases.filter(x=>x.status==='pending'||x.status==='posting').sort((a,b)=>(a.createdAt||0)-(b.createdAt||0)),list=S.purchases.filter(x=>(!x.status||x.status==='done')&&String(x.date||'').startsWith(mon)).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
  const monTot=list.reduce((a,x)=>a+num(x.total),0);
  const sup=PUR_LK?PUR_LK.suppliers:[],prods=PUR_LK?PUR_LK.products:[];
  const src=draft.purFrom&&byId('purchases',draft.purFrom);
  const form=!open?(purPost()?'<p><button type="button" data-purform="1">✍️ تسجيل فاتورة كاملة في دفترة</button></p>':''):`<section class="sec" id="purFormSec"><div class="sechead"><h3>🧾 تسجيل فاتورة في دفترة</h3><span class="actions"><button type="button" class="sm" data-purlk="1">${purLkBusy?'⏳ جارٍ التحميل من دفترة…':'🔄 تحديث الموردين والأصناف من دفترة'}</button><button type="button" class="sm ghost" data-purform="0">✕ إغلاق</button></span></div>
   <form class="entry card" id="fPur">
    <div class="fld" style="grid-column:1/-1">${src?`<div class="actions"><span class="chip prog">الصورة المحفوظة · ${esc(src.byName||'')} · ${esc(src.date)}${src.notes?' · '+esc(src.notes):''}</span><button type="button" class="sm" data-purpic="${esc(src.id)}">🖼️ افتح الصورة</button></div>`:`<label for="pu-img">📷 صورة الفاتورة أو PDF</label><input id="pu-img" type="file" accept="image/*,application/pdf,.pdf">
      ${draft.purPhoto?`<div class="actions" style="margin-top:6px">${purIsPdf(draft.purPhoto)?'<span class="chip done">📄 ملف PDF</span>':`<img src="${draft.purPhoto}" alt="صورة الفاتورة" style="max-height:160px;border-radius:8px;border:1px solid var(--line)"><button type="button" class="sm" data-purread="1"${purReading?' disabled':''}>🤖 اقرأ الفاتورة</button>`}<button type="button" class="sm ghost" data-purnopic="1">✕ إزالة الصورة</button></div>`:''}`}</div>
    ${purReadBox()}
    <div class="fld"><label for="pu-s">المورد</label><select id="pu-s" required><option value="">${PUR_LK?'اختر المورد':'جارٍ تحميل الموردين…'}</option>${sup.map(s=>`<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></div>
    <div class="fld"><label for="pu-d">تاريخ الفاتورة</label><input id="pu-d" type="date" value="${esc(day)}"></div>
    <div class="fld"><label for="pu-n">رقم فاتورة المورد</label><input id="pu-n" placeholder="الرقم المكتوب على فاتورته"></div>
    <div class="fld" style="grid-column:1/-1"><label style="display:flex;gap:8px;align-items:center;cursor:pointer"><input type="checkbox" id="pu-incl"${draft.purIncl?' checked':''} style="width:20px;height:20px"> الأسعار اللي بكتبها شاملة الضريبة 15%</label></div>
    <div class="lines" style="grid-column:1/-1">${lines.map((l,i)=>`<div class="line" style="grid-template-columns:1fr 1fr auto"><input style="grid-column:1/-1" id="pl-p-${i}" data-purl="${i}" data-k="p" list="purProds" placeholder="الصنف (اكتب واختر)" value="${esc(l.p)}" aria-label="الصنف"><input id="pl-q-${i}" data-purl="${i}" data-k="q" type="number" min="0" step="any" inputmode="decimal" placeholder="الكمية" value="${esc(l.q)}"><input id="pl-r-${i}" data-purl="${i}" data-k="pr" type="number" min="0" step="any" inputmode="decimal" placeholder="سعر الوحدة" value="${esc(l.pr)}"><button type="button" class="sm ghost" data-purrm="${i}" aria-label="إزالة">✕</button></div>`).join('')}
      <div><button type="button" class="sm" data-puradd="1">+ صنف آخر</button></div></div>
    <datalist id="purProds">${prods.map(p=>`<option value="${esc(p.code?`${p.name} #${p.code}`:p.name)}">`).join('')}</datalist>
    <div class="fld" style="grid-column:1/-1"><label>طريقة الدفع</label>${purPayPick(draft.purPay,['cash','bank','credit'],'purpay')}<small class="muted">نقدي من الخزينة الأساسية، وبنك من الراجحي. الآجل يبقى دين للمورد</small></div>
    <div class="fld" style="grid-column:1/-1"><label for="pu-x">ملاحظات</label><input id="pu-x"></div>
    <div class="actions" style="grid-column:1/-1;justify-content:space-between"><span><b>قبل الضريبة:</b> ${fmt(sub)} · <b>الضريبة:</b> ${fmt(sub*0.15)} · <b style="font-size:1.1rem">الإجمالي: ${fmt(sub*1.15)} ر.س</b></span>
      <button class="pri" type="submit"${purBusy?' disabled':''}>${purBusy?'⏳ جارٍ التسجيل في دفترة…':'✓ تسجيل في دفترة'}</button></div>
   </form></section>`;
  return `<div class="sechead"><h2>🧾 المشتريات</h2><span class="sub">صوّر الفاتورة وحدد نقدي أو بنك، وبعدها تتسجّل في دفترة</span></div>
  ${purCapCard()}
  <div class="kpis"><div class="kpi" style="--c:var(--accent)"><span class="lb">مشتريات ${esc(mon)}</span><span class="v">${fmt(monTot)}</span><span class="s">ر.س شامل الضريبة · ${fmt(list.length)} فاتورة من التطبيق</span></div><div class="kpi" style="--c:var(--warn)"><span class="lb">بانتظار التسجيل</span><span class="v">${fmt(wait.length)}</span><span class="s">فاتورة مصوّرة</span></div></div>
  ${wait.length?`<section class="sec"><h3>⏳ بانتظار التسجيل</h3>${wait.map(purWaitCard).join('')}</section>`:''}
  ${form}
  <section class="sec"><h3>الفواتير المسجّلة من التطبيق · ${esc(mon)}</h3>${list.length?list.map(x=>`<div class="card" style="display:flex;flex-direction:column;gap:6px;border-inline-start:4px solid ${x.daftraId?'var(--good)':'var(--warn)'}">
    <div class="sechead" style="margin:0"><b>🧾 ${esc(x.supplier)}</b><span class="actions">${x.daftraId?`<a class="chip done" href="${DAFTRA_PUR_URL(x.daftraId)}" target="_blank" rel="noopener">دفترة #${esc(x.daftraNo||x.daftraId)}</a>`:'<span class="chip prog">بدون رقم دفترة</span>'}${x.pay?`<span class="chip">${PUR_PAY[x.pay]||''}</span>`:''}<b>${fmt(x.total)} ر.س</b></span></div>
    ${(x.pay==='cash'||x.pay==='bank')&&num(x.total)-num(x.paid)>0.05?`<span style="color:#b91c1c">⚠️ المسدد في دفترة ${fmt(num(x.paid))} ر.س من ${fmt(x.total)}. راجع السداد</span>`:''}
    <span class="muted" style="font-size:.88rem">${esc(x.date)}${x.supplierNo?' · فاتورة المورد '+esc(x.supplierNo):''} · سجّلها ${esc(x.byName||'')} ${esc(timeOf(x.createdAt))}</span>
    <span style="font-size:.9rem">${(x.items||[]).map(i=>`${esc(i.item)} × ${fmt(i.quantity)} @ ${fmt(i.unit_price)}`).join('، ')}</span>
    ${x.notes?`<span>📝 ${esc(x.notes)}</span>`:''}
    <div class="actions">${x.photo?`<button type="button" class="sm" data-purpic="${esc(x.id)}">🖼️ صورة الفاتورة</button>`:''}<button type="button" class="sm ghost" data-purprint="${esc(x.id)}">🖨️ PDF</button></div></div>`).join(''):'<p class="muted">ما فيه فواتير مسجّلة من التطبيق في هذا الشهر.</p>'}</section>`}
async function purFile(file){const pdf=file.type==='application/pdf'||/\.pdf$/i.test(file.name||'');
  if(pdf&&file.size>8*1024*1024){toast('ملف PDF كبير جدًا (الحد 8 ميقا)');return ''}
  const blob=pdf?new Blob([file],{type:'application/pdf'}):await shrinkPic(file);
  return new Promise((ok,no)=>{const fr=new FileReader();fr.onload=()=>ok(fr.result);fr.onerror=no;fr.readAsDataURL(blob)})}
async function purPhotoPick(file){if(!file)return;try{const d=await purFile(file);if(!d)return;draft.purPhoto=d;draft.purRead=null;render()}catch(e){toast('تعذّر قراءة الصورة')}}
async function purCapPick(file){if(!file)return;try{const d=await purFile(file);if(!d)return;draft.pcPhoto=d;draft.pcFile=file.name||'';render()}catch(e){toast('تعذّر قراءة الصورة')}}
/* photo + cash/bank only: kept in the app until someone records it in Daftra */
async function purCapSave(){if(purCapBusy)return;
  if(!draft.pcPhoto){toast('صوّر الفاتورة أو اختر ملفها');return}
  if(!draft.pcPay){toast('اختر طريقة الدفع: نقدي أو بنك');return}
  purCapBusy=true;const note=val('pc-x');render();
  try{const {data,error}=await SB.functions.invoke('daftra-purchase',{body:{action:'capture',photo:draft.pcPhoto,pay:draft.pcPay,date:todayISO(),note}});
    if(error||!data||!data.ok){toast(await purFail(error,data));return}
    if(data.rec&&!S.purchases.some(x=>x.id===data.id))S.purchases.push(data.rec);
    draft.pcPhoto='';draft.pcFile='';draft.pcPay='';clear(['pc-x']);skipRestore=true;toast('✓ انحفظت الفاتورة بانتظار التسجيل');
  }catch(e){toast(purErr())}finally{purCapBusy=false;render()}}
/* a refusal arrives as an error object; its reason is in the response body */
async function purFail(error,data){if(data&&data.error)return purErr(data);try{return purErr(await error.context.json())}catch(e){return purErr()}}
async function purRow(id,body,okMsg){if(purRowBusy.has(id))return;purRowBusy.add(id);render();
  try{const {data,error}=await SB.functions.invoke('daftra-purchase',{body:{...body,id}});
    if(error||!data||!data.ok){toast(await purFail(error,data));return}toast(okMsg(data));
  }catch(e){toast(purErr())}finally{purRowBusy.delete(id);try{await loadAll()}catch(e){}render()}}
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
  if(!draft.purPay){toast('اختر طريقة الدفع: نقدي أو بنك أو آجل');return}
  const sup=PUR_LK.suppliers.find(s=>String(s.id)===supplier_id),tot=items.reduce((a,x)=>a+x.quantity*x.unit_price,0)*1.15;
  if(!draft.purPhoto&&!draft.purFrom&&!confirm('ما أرفقت صورة الفاتورة. تسجّل بدون صورة؟'))return;
  if(!confirm(`تسجيل فاتورة مشتريات في دفترة:\nالمورد: ${sup?sup.name:''}\nعدد الأصناف: ${items.length}\nالإجمالي: ${fmt(tot)} ر.س شامل الضريبة\nالدفع: ${draft.purPay==='cash'?'نقدي من الخزينة الأساسية':draft.purPay==='bank'?'بنك الراجحي':'آجل بدون سداد'}\n\nمتأكد؟`))return;
  purBusy=true;render();
  try{const {data,error}=await SB.functions.invoke('daftra-purchase',{body:{action:'create',supplier_id,date:val('pu-d')||day,supplier_no:val('pu-n'),notes:val('pu-x'),items,pay:draft.purPay,from:draft.purFrom||'',photo:draft.purFrom?'':draft.purPhoto||''}});
    if(error||!data||!data.ok){toast(await purFail(error,data));return}
    const short=data.pay!=='credit'&&num(data.total)-num(data.paid)>0.05;
    draft.purLines=[{p:'',q:'',pr:''}];draft.purPhoto='';draft.purRead=null;draft.purPay='';draft.purFrom='';draft.purForm=false;clear(['pu-s','pu-n','pu-x']);skipRestore=true;
    toast(`✓ تسجّلت في دفترة${data.daftraNo?' برقم '+data.daftraNo:''} · ${fmt(data.total)} ر.س${short?' · ⚠️ السداد ما اكتمل، راجعه في دفترة':''}`);
  }catch(e){toast(purErr())}finally{purBusy=false;try{await loadAll()}catch(e){}render()}}
async function purShowPhoto(id){const x=byId('purchases',id);picOpen('daftra-purchase',id,x&&x.photo,'صورة الفاتورة')}
/* photo viewer inside the app (phones block a window opened after a wait) · used by purchases and transfers */
async function picOpen(fn,id,path,title){toast('⏳ جارٍ فتح الصورة…');
  try{const {data,error}=await SB.functions.invoke(fn,{body:{action:'photo',id}});if(error||!data||!data.ok){toast('تعذّر فتح الصورة');return}
    const url=esc(sbU(data.url)),pdf=purIsPdf(path),d=document.createElement('div');d.id='purView';d.setAttribute('role','dialog');d.setAttribute('aria-label',title);
    d.style.cssText='position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.88);display:flex;flex-direction:column;gap:10px;padding:12px;padding-top:calc(12px + env(safe-area-inset-top))';
    d.innerHTML=`<div style="display:flex;gap:8px;justify-content:space-between"><button type="button" data-purclose="1">✕ إغلاق</button><a href="${url}" target="_blank" rel="noopener" style="color:#fff;padding:8px">فتح الملف ↗</a></div><div style="flex:1;overflow:auto;text-align:center">${pdf?`<p style="color:#fff">اضغط «فتح الملف» لعرض ملف PDF</p>`:`<img src="${url}" alt="${esc(title)}" style="max-width:100%">`}</div>`;
    document.getElementById('purView')?.remove();document.body.appendChild(d)}catch(e){toast('تعذّر فتح الصورة')}}
async function purPrint(id){const x=byId('purchases',id);if(!x)return;let img='';
  if(x.photo&&!purIsPdf(x.photo)){try{const {data}=await SB.functions.invoke('daftra-purchase',{body:{action:'photo',id}});if(data&&data.ok)img=sbU(data.url)}catch(e){}}
  const sub=(x.items||[]).reduce((a,i)=>a+num(i.quantity)*num(i.unit_price),0);
  printHTML(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>مشتريات ${esc(x.daftraNo||x.id)}</title><style>@page{size:A4 portrait;margin:12mm}body{font-family:system-ui,"Segoe UI",Tahoma,Arial,sans-serif;color:#222;font-size:11px;margin:0}.sub{color:#666}
  table{width:100%;border-collapse:collapse;margin:8px 0}th,td{border:1px solid #bbb;padding:5px 7px;text-align:start}th{background:#f1ece4}td.n{text-align:center}img.inv{max-width:100%;max-height:150mm;border:1px solid #ccc;margin-top:10px}</style></head><body>
  ${brandHead('زيزكوكيز · فاتورة مشتريات <small style="font-size:11px;color:#666">PUR</small>',`رقم دفترة ${esc(x.daftraNo||'—')} · مرجع التطبيق ${esc(x.id)} · ${esc(x.date)}`)}
  <table><tr><th>المورد</th><td>${esc(x.supplier)}</td><th>رقم فاتورة المورد</th><td>${esc(x.supplierNo||'—')}</td></tr><tr><th>طريقة الدفع</th><td colspan="3">${esc((PUR_PAY[x.pay]||'—').replace(/^\S+ /,''))}</td></tr><tr><th>سجّلها</th><td>${esc(x.byName||'')}</td><th>الملاحظات</th><td>${esc(x.notes||'')}</td></tr></table>
  <table><tr><th>#</th><th>الصنف</th><th>الكمية</th><th>سعر الوحدة</th><th>الإجمالي</th></tr>${(x.items||[]).map((i,k)=>`<tr><td class="n">${k+1}</td><td>${esc(i.item)}</td><td class="n">${fmt(i.quantity)}</td><td class="n">${fmt(i.unit_price)}</td><td class="n">${fmt(num(i.quantity)*num(i.unit_price))}</td></tr>`).join('')}
  <tr><th colspan="4">قبل الضريبة</th><td class="n">${fmt(sub)}</td></tr><tr><th colspan="4">ضريبة القيمة المضافة 15%</th><td class="n">${fmt(sub*0.15)}</td></tr><tr><th colspan="4">الإجمالي</th><td class="n"><b>${fmt(x.total)}</b></td></tr></table>
  ${img?`<img class="inv" src="${esc(img)}" alt="صورة الفاتورة">`:''}</body></html>`)}
/* this module's own events */
document.addEventListener('submit',e=>{if(e.target.id==='fPur'){e.preventDefault();savePurchase()}});
document.addEventListener('input',e=>{const t=e.target;if(t.dataset&&t.dataset.purl!==undefined){const L=draft.purLines||(draft.purLines=[{p:'',q:'',pr:''}]);if(L[+t.dataset.purl])L[+t.dataset.purl][t.dataset.k]=t.value}});
document.addEventListener('change',e=>{const t=e.target;if(t.id==='pc-cam'||t.id==='pc-file'){purCapPick(t.files&&t.files[0]);t.value='';return}
  if(t.id==='pu-img'){purPhotoPick(t.files&&t.files[0]);t.value='';return}
  if(t.id==='pu-incl'){draft.purIncl=t.checked;render();return}
  if(t.dataset&&t.dataset.purl!==undefined&&t.dataset.k!=='p')render()});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;
  if(b.dataset.purclose){document.getElementById('purView')?.remove();return}
  if(b.dataset.pcpay){draft.pcPay=b.dataset.pcpay;render();return}
  if(b.dataset.purpay){draft.purPay=b.dataset.purpay;render();return}
  if(b.dataset.pcno){draft.pcPhoto='';draft.pcFile='';render();return}
  if(b.dataset.pcsave){purCapSave();return}
  if(b.dataset.purform!==undefined){draft.purForm=b.dataset.purform==='1';draft.purFrom='';purLkTried=false;render();return}
  if(b.dataset.purdo){const x=byId('purchases',b.dataset.purdo);if(!x)return;draft.purForm=true;draft.purFrom=x.id;draft.purPay=x.pay;draft.purPhoto='';purLkTried=false;render();const d=document.getElementById('pu-d');if(d)d.value=x.date||day;document.getElementById('purFormSec')?.scrollIntoView({behavior:'smooth'});return}
  if(b.dataset.purlink){const no=(prompt('رقم فاتورة الشراء في دفترة؟')||'').trim();if(no)purRow(b.dataset.purlink,{action:'link',daftra_no:no},d=>`✓ انربطت بفاتورة دفترة ${d.daftraNo} · ${d.supplier} · ${fmt(d.total)} ر.س`);return}
  if(b.dataset.purcancel){if(confirm('إلغاء هذي الفاتورة المصوّرة؟'))purRow(b.dataset.purcancel,{action:'cancel'},()=>'تم الإلغاء');return}
  if(b.dataset.purlk){purLookups(true);return}
  if(b.dataset.puradd){(draft.purLines=draft.purLines||[]).push({p:'',q:'',pr:''});render();return}
  if(b.dataset.purrm!==undefined){draft.purLines.splice(+b.dataset.purrm,1);if(!draft.purLines.length)draft.purLines=[{p:'',q:'',pr:''}];document.querySelectorAll('[id^="pl-"]').forEach(el=>el.removeAttribute('id'));render();return}
  if(b.dataset.purnopic){draft.purPhoto='';draft.purRead=null;render();return}
  if(b.dataset.purread){purRead();return}
  if(b.dataset.purpic){purShowPhoto(b.dataset.purpic);return}
  if(b.dataset.purprint){purPrint(b.dataset.purprint);return}});
