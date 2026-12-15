// زيزكوكيز · فريق المبيعات: عملاء جدد
// البحث في المصادر (خرائط قوقل، انستقرام، قوقل) → تسجيل العميل المحتمل → رسالة مخصصة جاهزة
// (واتساب، إيميل، مكالمة) يرسلها المندوب بنفسه بضغطة → متابعة الحالة. والبروفايل الموحد لكل القنوات برقم التواصل.
// المجموعة leads في جدول docs. يُحمَّل قبل الكود الرئيسي ويستخدم دواله المشتركة (S, draft, esc, fmt, tbl, put, del, toast, ME, userName, render…) وقت التشغيل.
const LD_PHONE='0555004374', LD_WA='966555004374';
const LD_ST={new:['جديد','#64748b'],contacted:['تم التواصل','#0e7490'],replied:['رد علينا','#7c3aed'],sample:['استلم عينة','#b45309'],won:['صار عميل','#15803d'],lost:['غير مهتم','#b91c1c']};
const LD_TYPES={cafe:'كافيه',shop:'محل حلويات',market:'سوبرماركت / بقالة',roast:'محمصة',hotel:'فندق / مطعم',office:'شركة / مكتب',other:'أخرى'};
const LD_SRC={maps:'خرائط قوقل',insta:'انستقرام',tiktok:'تيك توك',google:'بحث قوقل',ref:'توصية عميل',visit:'زيارة ميدانية',expo:'معرض / فعالية',other:'أخرى'};
const ldKey=s=>String(s||'').replace(/\s+/g,' ').trim();
/* 05xxxxxxxx / 5xxxxxxxx / +9665… → 9665xxxxxxxx for wa.me */
function ldIntl(p){let d=String(p||'').replace(/\D/g,'');if(d.startsWith('00'))d=d.slice(2);if(d.startsWith('0'))d='966'+d.slice(1);else if(d.length===9&&d.startsWith('5'))d='966'+d;return d.length>=11?d:''}
const ldMine=x=>x.owner===ME;
/* what we offer each customer type */
const LD_OFFER={cafe:'الكوكيز بأنواعه والكوكيز المجمّد',roast:'الكوكيز بأنواعه والكوكيز المجمّد',shop:'جميع أصنافنا من الكوكيز والبيتفور والحلويات',market:'جميع أصنافنا من الكوكيز والبيتفور والحلويات',hotel:'كوكيز التوزيعات والضيافة',office:'كوكيز التوزيعات والضيافة',other:'الكوكيز بأنواعه والبيتفور الفاخر'};
function ldMsg(x,kind){
  const un=ME?userName(ME):'',who=un&&un!==ME&&un!=='غير محدد'?un:'فريق المبيعات',t=LD_TYPES[x.type]||'محلكم',n=ldKey(x.name);
  if(x.msg&&kind!=='call')return x.msg;
  const off=LD_OFFER[x.type]||LD_OFFER.other;
  if(kind==='call')return `السلام عليكم، معك ${who} من مصنع إمداد الحلوى للحلويات.\nأكلم ${n}؟ نوفّر لكم ${off} بأسعار الجملة، ونوصّل لكم.\nأقدر أرسل لكم عينة تتذوقونها؟ ومتى الوقت المناسب أمرّ عليكم؟\nللطلب والاستفسار: ${LD_PHONE}`;
  return `السلام عليكم ${n} 🌷\nمعك ${who} من مصنع إمداد الحلوى للحلويات.\nنوفّر لكم ${off}، بأسعار الجملة مع التوصيل.\nيسعدنا نرسل لكم عينة للتذوق 🍪\nللطلب والاستفسار واتساب أو اتصال: ${LD_PHONE}`;
}
const LD_BIO={
  insta:['انستقرام','مصنع إمداد الحلوى للحلويات 🍪\nكوكيز وبيتفور طازج يومياً\nجملة وتجزئة · توصيل · عينات للمحلات والكافيهات\n📞 واتساب واتصال: '+LD_PHONE+'\nwa.me/'+LD_WA],
  tiktok:['تيك توك','كوكيز وبيتفور طازج 🍪 جملة وتجزئة\nللطلب: '+LD_PHONE],
  snap:['سناب شات','مصنع إمداد الحلوى للحلويات 🍪 كوكيز وبيتفور طازج\nللطلب واتساب: '+LD_PHONE],
  x:['إكس (تويتر)','مصنع إمداد الحلوى للحلويات 🍪 جملة للمحلات والكافيهات وتجزئة · توصيل · للطلب: '+LD_PHONE+' · wa.me/'+LD_WA],
  gbp:['قوقل (الملف التجاري)','مصنع إمداد الحلوى للحلويات. نخبز يومياً بوكس الكلاسيك والميكس والبايتس والبيتفور الفاخر، ونورّد بالجملة للمحلات والكافيهات والسوبرماركت مع التوصيل، ونستقبل طلبات التجزئة والمناسبات. للطلب والاستفسار: '+LD_PHONE],
  wab:['واتساب للأعمال','مصنع إمداد الحلوى للحلويات 🍪 كوكيز وبيتفور طازج · جملة وتجزئة · توصيل. أرسل لنا طلبك هنا أو اتصل: '+LD_PHONE],
  sig:['توقيع الإيميل','مصنع إمداد الحلوى للحلويات\nواتساب واتصال: '+LD_PHONE+' · wa.me/'+LD_WA]
};
/* quick searches in the sources; the rep opens them and adds the shops found */
function ldSources(){const c=ldKey(draft.ldCity||'جدة'),Q=['كافيهات','محلات حلويات','سوبرماركت','محامص','فنادق','مطاعم'];
  const maps=q=>'https://www.google.com/maps/search/'+encodeURIComponent(q+' '+c),g=q=>'https://www.google.com/search?q='+encodeURIComponent(q);
  return `<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><label>المدينة <input id="ld-city" value="${esc(c)}" style="width:120px"></label>
  ${Q.map(q=>`<a class="ldA" target="_blank" rel="noopener" href="${maps(q)}">📍 ${q}</a>`).join('')}
  <a class="ldA" target="_blank" rel="noopener" href="${g('site:instagram.com كافيه '+c)}">📸 كافيهات انستقرام</a>
  <a class="ldA" target="_blank" rel="noopener" href="${g('site:tiktok.com كافيه جديد '+c)}">🎵 كافيهات تيك توك</a>
  <a class="ldA" target="_blank" rel="noopener" href="${g('افتتاح كافيه جديد '+c)}">🆕 افتتاحات جديدة</a></div>
  <p class="muted" style="font-size:.8rem;margin:6px 0 0">افتح البحث، واختر المحل، وسجّله تحت في «عميل جديد». النظام ينبهك لو العميل مسجل قبل أو موجود في دفترة.</p>`}
/* already a lead, or already a Daftra client? */
function ldDup(name,phone){const n=ldKey(name),p=ldIntl(phone);
  const lead=S.leads.find(x=>(n&&ldKey(x.name)===n)||(p&&ldIntl(x.phone)===p));if(lead)return 'مسجل قبل في العملاء الجدد ('+(LD_ST[lead.status]||LD_ST.new)[0]+')';
  const snap=(S.meta.find(x=>x.id==='daftra-snap-clients')||{}).items;
  if(snap&&Object.values(snap).some(v=>(n&&ldKey(v.name)===n)||(p&&ldIntl(v.phone)===p)))return 'هذا عميل موجود في دفترة';return ''}
const ldOpt=(o,v)=>Object.entries(o).map(([k,t])=>`<option value="${k}"${k===v?' selected':''}>${t}</option>`).join('');
function ldRow(x){const st=LD_ST[x.status]||LD_ST.new,wa=ldIntl(x.phone),last=(x.log||[]).slice(-1)[0];
  const open=draft.ldOpen===x.id;
  return `<tr><td><b>${esc(x.name)}</b><div class="muted" style="font-size:.78rem">${esc(LD_TYPES[x.type]||'')}${x.city?' · '+esc(x.city):''}${x.src?' · '+esc(LD_SRC[x.src]||''):''}</div></td>
  <td><span class="chip" style="background:${st[1]}1f;color:${st[1]}">${st[0]}</span>${last?`<div class="muted" style="font-size:.74rem">${esc(last.ch)} · ${new Date(last.at).toLocaleDateString('ar-SA-u-ca-gregory')}</div>`:''}</td>
  <td>${esc(x.owner?userName(x.owner):'—')}</td>
  <td><div style="display:flex;gap:4px;flex-wrap:wrap">
    ${wa?`<button type="button" class="sm pri" data-ldsend="wa" data-id="${x.id}">واتساب</button><button type="button" class="sm ghost" data-ldsend="call" data-id="${x.id}">اتصال</button>`:''}
    ${x.email?`<button type="button" class="sm ghost" data-ldsend="mail" data-id="${x.id}">إيميل</button>`:''}
    ${x.insta?`<a class="ldA" target="_blank" rel="noopener" href="https://instagram.com/${esc(String(x.insta).replace(/^@/,''))}" data-ldlog="انستقرام" data-id="${x.id}">انستقرام</a>`:''}
    <button type="button" class="sm ghost" data-ldopen="${x.id}">${open?'إخفاء':'التفاصيل'}</button></div></td></tr>
  ${open?`<tr><td colspan="4"><div class="ldG">
    <label>الحالة <select id="ld-st-${x.id}">${ldOpt(Object.fromEntries(Object.entries(LD_ST).map(([k,v])=>[k,v[0]])),x.status||'new')}</select></label>
    <label>الجوال <input id="ld-ph-${x.id}" value="${esc(x.phone||'')}" inputmode="tel"></label>
    <label>الإيميل <input id="ld-em-${x.id}" value="${esc(x.email||'')}" type="email"></label>
    <label>انستقرام <input id="ld-ig-${x.id}" value="${esc(x.insta||'')}" placeholder="@shop"></label></div>
    <label style="display:flex;flex-direction:column;gap:3px;margin-top:8px;font-size:.85rem">نص الرسالة (يتعدل قبل الإرسال)<textarea id="ld-msg-${x.id}" rows="6" style="width:100%">${esc(ldMsg(x,'wa'))}</textarea></label>
    <label style="display:flex;flex-direction:column;gap:3px;margin-top:8px;font-size:.85rem">ملاحظات<textarea id="ld-nt-${x.id}" rows="2" style="width:100%">${esc(x.notes||'')}</textarea></label>
    <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap"><button type="button" class="sm pri" data-ldsave="${x.id}">حفظ</button>
    <button type="button" class="sm ghost" data-ldai="${x.id}">✨ اكتب رسالة مخصصة بالذكاء</button>
    <button type="button" class="sm ghost" data-ldcopy="call" data-id="${x.id}">نسخ نص المكالمة</button>
    ${!x.owner||ldMine(x)||canDo('leadsAdmin')?`<button type="button" class="sm ghost" data-lddel="${x.id}">حذف</button>`:''}</div>
    ${(x.log||[]).length?`<div class="muted" style="font-size:.78rem;margin-top:6px">السجل: ${(x.log||[]).slice(-6).map(l=>esc(l.ch)+' · '+esc(userName(l.by))+' · '+new Date(l.at).toLocaleDateString('ar-SA-u-ca-gregory')).join(' ← ')}</div>`:''}
  </td></tr>`:''}`}
function vLeads(){
  const q=ldKey(draft.ldQ||'').toLowerCase(),f=draft.ldSt||'',mine=!!draft.ldMine;
  let L=S.leads.slice().sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
  const cnt=k=>S.leads.filter(x=>(x.status||'new')===k).length;
  if(f)L=L.filter(x=>(x.status||'new')===f);if(mine)L=L.filter(ldMine);
  if(q)L=L.filter(x=>[x.name,x.city,x.phone,x.email,x.insta,x.notes].join(' ').toLowerCase().includes(q));
  const won=cnt('won'),tot=S.leads.length;
  const fb=(k,t)=>`<button type="button" class="sm${f===k?' pri':''}" data-ldst="${k}">${t} <b>${fmt(k?cnt(k):tot)}</b></button>`;
  const dupMsg=draft.ldDup?`<div class="muted" style="color:#b45309">⚠️ ${esc(draft.ldDup)}</div>`:'';
  return `<section class="sec"><div class="sechead"><h3>🤝 فريق المبيعات · عملاء جدد</h3><span class="sub">${fmt(tot)} عميل محتمل · ${fmt(won)} صاروا عملاء${tot?' ('+Math.round(won/tot*100)+'%)':''} · رقم التواصل في كل الرسائل ${LD_PHONE}</span></div>
  <div style="display:flex;gap:6px;flex-wrap:wrap">${fb('','الكل')}${Object.entries(LD_ST).map(([k,v])=>fb(k,v[0])).join('')}
  <button type="button" class="sm${mine?' pri':' ghost'}" data-ldmine="1">عملائي فقط</button></div></section>
  <section class="sec"><div class="sechead"><h3>🔎 البحث في المصادر</h3></div>${ldSources()}</section>
  <section class="sec"><div class="sechead"><h3>➕ عميل جديد</h3></div>
  <div class="ldG">
   <label>اسم المحل / الكافيه <input id="ld-n" placeholder="كافيه الورد"></label>
   <label>النوع <select id="ld-t">${ldOpt(LD_TYPES,'cafe')}</select></label>
   <label>المدينة / الحي <input id="ld-c" placeholder="جدة · الروضة"></label>
   <label>الجوال <input id="ld-p" inputmode="tel" placeholder="05xxxxxxxx"></label>
   <label>الإيميل <input id="ld-e" type="email" placeholder="shop@example.com"></label>
   <label>انستقرام <input id="ld-i" placeholder="@shop"></label>
   <label>المصدر <select id="ld-s">${ldOpt(LD_SRC,'maps')}</select></label>
   <label>ملاحظات <input id="ld-o" placeholder="صاحب المحل أبو فهد، يفتح 4 العصر"></label></div>
  ${dupMsg}<div style="display:flex;margin-top:8px"><button type="button" class="pri" id="ldAdd">إضافة العميل</button></div></section>
  <section class="sec"><div class="sechead"><h3>📋 العملاء المحتملين</h3><input id="ld-q" type="search" placeholder="🔍 ابحث بالاسم أو المدينة أو الجوال" value="${esc(draft.ldQ||'')}" style="max-width:260px"></div>
  ${L.length?tbl('<th>العميل</th><th>الحالة</th><th>المندوب</th><th>تواصل</th>',L.map(ldRow),'',''):'<p class="muted">ما فيه عملاء بهذا الفلتر. ابدأ من «البحث في المصادر» فوق.</p>'}</section>
  <section class="sec"><div class="sechead"><h3>🪪 البروفايل في كل القنوات</h3><span class="sub">نص موحد برقم التواصل ${LD_PHONE}. انسخه والصقه في البايو أو الوصف لكل قناة</span></div>
  ${Object.entries(LD_BIO).map(([k,[t,v]])=>`<div style="border:1px solid var(--line);border-radius:10px;padding:8px 10px;margin:6px 0"><div style="display:flex;justify-content:space-between;align-items:center"><b>${t}</b><button type="button" class="sm ghost" data-ldbio="${k}">نسخ</button></div><div style="white-space:pre-line;font-size:.88rem">${esc(v)}</div></div>`).join('')}</section>`;
}
async function ldCopy(t){try{await navigator.clipboard.writeText(t);toast('تم النسخ')}catch(e){toast('تعذر النسخ، انسخه يدوياً')}}
async function ldLog(x,ch,extra){const log=(x.log||[]).concat([{at:Date.now(),ch,by:ME}]);
  const status=(!x.status||x.status==='new')?'contacted':x.status;await put('leads',{...x,...(extra||{}),log,status,owner:x.owner||ME},{flow:true})}
document.addEventListener('input',e=>{const t=e.target;if(!t||!t.id)return;
  if(t.id==='ld-q'){draft.ldQ=t.value;clearTimeout(window._ldT);window._ldT=setTimeout(()=>{const p=t.selectionStart;render();const n=document.getElementById('ld-q');if(n){n.focus();try{n.setSelectionRange(p,p)}catch(_){}}},250)}
  if(t.id==='ld-city')draft.ldCity=t.value;
  if(t.id==='ld-n'||t.id==='ld-p'){const n=document.getElementById('ld-n'),p=document.getElementById('ld-p');const d=ldDup(n&&n.value,p&&p.value);if(d!==(draft.ldDup||'')){draft.ldDup=d}}
});
document.addEventListener('change',e=>{if(e.target&&e.target.id==='ld-city')render()});
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-ldst],[data-ldmine],#ldAdd,[data-ldsend],[data-ldopen],[data-ldsave],[data-ldai],[data-ldcopy],[data-lddel],[data-ldbio],[data-ldlog]');if(!b)return;
  const X=id=>S.leads.find(x=>x.id===id);
  if(b.dataset.ldlog){const x=X(b.dataset.id);if(x)ldLog(x,b.dataset.ldlog);return}
  if(b.dataset.ldst!=null){draft.ldSt=b.dataset.ldst;return render()}
  if(b.dataset.ldmine){draft.ldMine=!draft.ldMine;return render()}
  if(b.dataset.ldbio){return ldCopy(LD_BIO[b.dataset.ldbio][1])}
  if(b.dataset.ldopen){draft.ldOpen=draft.ldOpen===b.dataset.ldopen?'':b.dataset.ldopen;['msg','nt','st','ph','em','ig'].forEach(k=>{const el=document.getElementById('ld-'+k+'-'+b.dataset.ldopen);if(el)el.removeAttribute('id')});return render()}
  if(b.id==='ldAdd'){const v=k=>ldKey((document.getElementById('ld-'+k)||{}).value);const name=v('n');
    if(!name){toast('اكتب اسم المحل');return}if(!v('p')&&!v('e')&&!v('i')){toast('أضف جوال أو إيميل أو حساب انستقرام للتواصل');return}
    const d=ldDup(name,v('p'));if(d&&!confirm(d+'. تضيفه برضو؟'))return;
    const ok=await put('leads',{name,type:(document.getElementById('ld-t')||{}).value||'other',city:v('c'),phone:v('p'),email:v('e'),insta:v('i'),src:(document.getElementById('ld-s')||{}).value||'other',notes:v('o'),status:'new',owner:ME,log:[]});
    if(ok){['n','c','p','e','i','o'].forEach(k=>{const el=document.getElementById('ld-'+k);if(el)el.value=''});draft.ldDup='';toast('تمت الإضافة. افتح «التفاصيل» وأرسل الرسالة')}return}
  const x=X(b.dataset.id||b.dataset.ldsave||b.dataset.ldai||b.dataset.lddel);if(!x)return;
  const box=document.getElementById('ld-msg-'+x.id),msg=box?box.value:ldMsg(x,'wa');
  if(b.dataset.ldsend==='wa'){const n=ldIntl(x.phone);if(!n){toast('رقم الجوال غير صحيح');return}const q='?phone='+n+'&text='+encodeURIComponent(msg);
    if(/Android|iPhone|iPad|iPod/i.test(navigator.userAgent))window.open('https://wa.me/'+n+'?text='+encodeURIComponent(msg),'_blank','noopener');
    else window.open('https://web.whatsapp.com/send'+q,'zizwa');return ldLog(x,'واتساب')}
  if(b.dataset.ldsend==='call'){ldCopy(ldMsg(x,'call'));location.href='tel:'+String(x.phone).replace(/[^\d+]/g,'');return ldLog(x,'اتصال')}
  if(b.dataset.ldsend==='mail'){location.href='mailto:'+encodeURIComponent(x.email)+'?subject='+encodeURIComponent('مصنع إمداد الحلوى للحلويات · كوكيز وبيتفور لـ '+x.name)+'&body='+encodeURIComponent(msg);return ldLog(x,'إيميل')}
  if(b.dataset.ldcopy==='call')return ldCopy(ldMsg(x,'call'));
  if(b.dataset.ldsave){const g=k=>{const el=document.getElementById('ld-'+k+'-'+x.id);return el?el.value:undefined};
    const o={...x,status:g('st')||x.status,phone:ldKey(g('ph')),email:ldKey(g('em')),insta:ldKey(g('ig')),notes:g('nt')||''};const m=g('msg');if(m!=null&&m.trim()!==ldMsg({...x,msg:''},'wa').trim())o.msg=m;else delete o.msg;
    if(await put('leads',o,{flow:true}))toast('تم الحفظ');return}
  if(b.dataset.ldai){b.disabled=true;b.textContent='✨ جارٍ الكتابة…';
    const ask=`اكتب رسالة واتساب قصيرة (5 أسطر كحد أقصى) بلهجة سعودية مهذبة من مندوب مصنع إمداد الحلوى للحلويات لعميل جديد محتمل. نوفّر لهذا العميل: ${LD_OFFER[x.type]||LD_OFFER.other}، بأسعار الجملة مع التوصيل.\nالعميل: ${x.name}\nالنوع: ${LD_TYPES[x.type]||''}\nالمدينة: ${x.city||''}\nملاحظات: ${x.notes||'—'}\nاسم المندوب: ${userName(ME)}\nاعرض عينة للتذوق، واختم برقم التواصل ${LD_PHONE} كما هو. لا تعد بأسعار أو خصومات محددة. اكتب نص الرسالة فقط.`;
    try{const {data,error}=await SB.functions.invoke('ai-team',{body:{mode:'ask',dept:'sales',messages:[{role:'user',content:ask}]}});
      if(error||!data||!data.ok||!data.text){toast('تعذر توليد الرسالة، استخدم النص الجاهز')}
      else{let t=String(data.text).trim();if(!t.includes(LD_PHONE))t+='\nللطلب والاستفسار: '+LD_PHONE;const el=document.getElementById('ld-msg-'+x.id);if(el)el.value=t;toast('جاهزة. راجعها واضغط حفظ أو أرسلها')}}
    catch(_){toast('تعذر توليد الرسالة')}b.disabled=false;b.textContent='✨ اكتب رسالة مخصصة بالذكاء';return}
  if(b.dataset.lddel){if(!confirm('حذف '+x.name+' من العملاء الجدد؟'))return;if(await del('leads',x.id))toast('تم الحذف');return}
});
