// زيزكوكيز · العملاء بدون فواتير
// يقارن قائمة عملاء دفترة (meta/daftra-snap-clients من المزامنة) بفواتير المبيعات في النظام،
// ويعرض العملاء اللي ما صدرت لهم فاتورة في آخر 30/60/90 يوم حتى اليوم المختار، مع آخر فاتورة ومندوبها.
// يُحمَّل قبل الكود الرئيسي ويستخدم دواله المشتركة (S, draft, day, esc, fmt, tbl, userName, myRole, loadXLSX…) وقت التشغيل.
const DC_SKIP=/^عميل نقدي$/;
/* client type from the name: Qutoof branches, cafés, other shops; internal accounts (samples, reps) are left out */
const DC_INTERNAL=/^عينات$|مندوب|^صالح$|^مهند$|^سلة$/;
const DC_CAFE=/مقهى|كافي|كوفي|قهوة|قهوه|مشروبات|coffee|cafe|café|روست|الكوب|بارنيز|بارينز|كرك|one step/i;
const DC_CATS={qt:['قطوف','🍪'],shop:['المحلات','🏪'],cafe:['الكافيهات','☕']};
const dcCat=n=>/قطوف/.test(n)?'qt':DC_CAFE.test(n)?'cafe':'shop';
const dcKey=s=>String(s||'').replace(/\s+/g,' ').trim();
function dcShift(iso,n){const d=new Date(iso+'T12:00:00');d.setDate(d.getDate()+n);return d.toISOString().slice(0,10)}
function dcDays(a,b){return Math.round((new Date(b+'T12:00:00')-new Date(a+'T12:00:00'))/864e5)}
/* every client with its last invoice up to the chosen day */
function dcData(){
  const span=+(draft.dcSpan||30),to=day,from=dcShift(to,-(span-1));
  const last={};
  S.sales.forEach(x=>{const c=dcKey(x.client);if(!c||!x.date||x.date>to)return;const o=last[c];if(!o||x.date>o.d)last[c]={d:x.date,u:String(x.user||''),inv:x.invoice||''}});
  const snap=(S.meta.find(x=>x.id==='daftra-snap-clients')||{}).items;
  let list;
  if(snap&&myRole()!=='rep'){
    list=Object.entries(snap).map(([id,v])=>({id,name:dcKey(v.name),city:dcKey(v.city),phone:dcKey(v.phone),off:v.active==='موقوف'}));
  }else{ /* a rep, or no Daftra snapshot yet: the clients known from the invoices in the system */
    const city={},phone={};if(snap)Object.values(snap).forEach(v=>{const n=dcKey(v.name);city[n]=dcKey(v.city);phone[n]=dcKey(v.phone)});
    list=Object.keys(last).map(n=>({id:n,name:n,city:city[n]||'',phone:phone[n]||'',off:false}));
  }
  const seen=new Set();
  const rows=list.filter(c=>c.name&&!DC_SKIP.test(c.name)&&!DC_INTERNAL.test(c.name)&&!c.off&&!seen.has(c.name)&&seen.add(c.name)).map(c=>{const l=last[c.name];return {...c,cat:dcCat(c.name),last:l?l.d:'',u:l?l.u:'',inv:l?l.inv:'',ago:l?dcDays(l.d,to):null}});
  const active=rows.filter(c=>c.last&&c.last>=from),miss=rows.filter(c=>!(c.last&&c.last>=from));
  miss.sort((a,b)=>(a.last?0:1)-(b.last?0:1)||(b.last||'').localeCompare(a.last||'')||a.name.localeCompare(b.name,'ar'));
  return {span,from,to,rows,active,miss,snap:!!snap};
}
const dcBucket=c=>!c.last?3:c.ago<=60?1:c.ago<=120?2:3;
function vDormant(){
  const D0=dcData(),q=dcKey(draft.dcQ||'').toLowerCase(),rep=draft.dcRep||'',bk=+(draft.dcBk||0),cat=draft.dcCat||'';
  const ccnt=k=>D0.miss.filter(c=>!k||c.cat===k).length,call=k=>D0.rows.filter(c=>!k||c.cat===k).length;
  const cb=(k,lb,ic)=>`<button type="button" class="sm${cat===k?' pri':''}" data-dccat="${k||'all'}">${ic} ${lb} <b>${fmt(ccnt(k))}</b><span class="muted" style="font-size:.78rem"> / ${fmt(call(k))}</span></button>`;
  const D=cat?{...D0,rows:D0.rows.filter(c=>c.cat===cat),miss:D0.miss.filter(c=>c.cat===cat)}:D0;
  let rows=D.miss;
  if(q)rows=rows.filter(c=>(c.name+' '+c.city+' '+c.phone).toLowerCase().includes(q));
  if(rep)rows=rows.filter(c=>c.u===rep);
  if(bk)rows=rows.filter(c=>dcBucket(c)===bk);
  const cnt=k=>D.miss.filter(c=>dcBucket(c)===k).length;
  const sb=(k,lb)=>`<button type="button" class="sm${D.span===k?' pri':''}" data-dcspan="${k}">${lb}</button>`;
  const bb=(k,lb,n)=>`<button type="button" class="sm${bk===k?' pri':''}" data-dcbk="${k}">${lb} <b>${fmt(n)}</b></button>`;
  const reps=[...new Set(D.miss.map(c=>c.u).filter(Boolean))].map(u=>({u,n:userName(u)})).sort((a,b)=>String(a.n).localeCompare(String(b.n),'ar'));
  const tone={1:'var(--accent)',2:'#c2410c',3:'var(--muted, #888)'};
  const agoTxt=c=>c.last?`${fmt(c.ago)} يوم`:'—';
  const body=tbl('<th class="n">#</th><th>العميل</th><th>النوع</th><th>المدينة / الحي</th><th>الجوال</th><th>آخر فاتورة</th><th class="n">من كم يوم</th><th>المندوب</th>',
    rows.map((c,i)=>`<tr><td class="n">${i+1}</td><td style="border-inline-start:4px solid ${tone[dcBucket(c)]}">${esc(c.name)}</td><td>${DC_CATS[c.cat][1]} ${DC_CATS[c.cat][0]}</td><td>${esc(c.city)}</td><td>${c.phone?`<a href="tel:${esc(c.phone.replace(/[^\d+٠-٩]/g,''))}">${esc(c.phone)}</a>`:''}</td><td>${c.last?esc(c.last)+(c.inv?` <span class="muted" style="font-size:.8rem">#${esc(c.inv)}</span>`:''):'<span class="muted">لا توجد فاتورة في النظام</span>'}</td><td class="n">${agoTxt(c)}</td><td>${c.u?esc(userName(c.u)):''}</td></tr>`),
    '', 'كل العملاء صدرت لهم فواتير في هذه الفترة 👏');
  return `<div class="sechead"><h2>عملاء بدون فواتير${cat?' · '+DC_CATS[cat][0]:''} · آخر ${fmt(D.span)} يوم</h2><span class="sub">من ${esc(dayLabel(D.from))} إلى ${esc(dayLabel(D.to))} · ${fmt(D.miss.length)} من ${fmt(D.rows.length)} عميل ما صدرت لهم فاتورة</span></div>
  <div class="card actions" style="flex-wrap:wrap;gap:8px"><span class="muted">النوع:</span>${cb('','الكل','👥')}${cb('qt','قطوف','🍪')}${cb('shop','المحلات','🏪')}${cb('cafe','الكافيهات','☕')}</div>
  <div class="card actions" style="flex-wrap:wrap;gap:8px"><span class="muted">الفترة:</span>${sb(30,'آخر 30 يوم')}${sb(60,'آخر 60 يوم')}${sb(90,'آخر 90 يوم')}
    <button type="button" class="sm" data-dcxlsx="1">⬇ تصدير Excel</button></div>
  <div class="card actions" style="flex-wrap:wrap;gap:8px"><span class="muted">آخر فاتورة:</span>${bb(0,'الكل',D.miss.length)}${bb(1,'خلال شهرين',cnt(1))}${bb(2,'من 2 إلى 4 أشهر',cnt(2))}${bb(3,'أقدم أو ما فيه',cnt(3))}
    <input id="dcQ" type="search" placeholder="بحث بالاسم أو المدينة أو الجوال" value="${esc(draft.dcQ||'')}" style="min-width:220px">
    ${reps.length?`<select id="dcRep" aria-label="المندوب"><option value="">كل المناديب</option>${reps.map(r=>`<option value="${esc(r.u)}"${rep===r.u?' selected':''}>${esc(r.n)}</option>`).join('')}</select>`:''}</div>
  ${D.snap||myRole()==='rep'?'':'<div class="note">قائمة عملاء دفترة لسا ما وصلت من المزامنة، فالقائمة الحالية فيها العملاء اللي لهم فواتير في النظام فقط.</div>'}
  <section class="sec">${body}</section>
  <p class="muted" style="font-size:.82rem">تُحسب الفواتير من بيانات دفترة المتزامنة في النظام (بدون المرتجعات) حتى اليوم المختار في الشريط فوق. العملاء الموقوفين والعميل النقدي غير محسوبين.</p>`}
async function dcExport(){
  const D0=dcData(),cat=draft.dcCat||'',D=cat?{...D0,miss:D0.miss.filter(c=>c.cat===cat)}:D0;let X;try{X=await loadXLSX()}catch(e){toast('تعذر تحميل مكتبة Excel');return}
  const lab={1:'آخر فاتورة خلال شهرين',2:'آخر فاتورة من 2 إلى 4 أشهر',3:'أقدم من 4 أشهر أو ما فيه فاتورة'};
  const aoa=[[`عملاء بدون فواتير آخر ${D.span} يوم (${D.from} إلى ${D.to})`],[],['#','العميل','النوع','المدينة / الحي','الجوال','آخر فاتورة','رقم الفاتورة','من كم يوم','المندوب','الفئة','ملاحظة المتابعة']];
  D.miss.forEach((c,i)=>aoa.push([i+1,c.name,DC_CATS[c.cat][0],c.city,c.phone,c.last||'لا توجد',c.inv,c.ago==null?'':c.ago,c.u?userName(c.u):'',lab[dcBucket(c)],'']));
  const ws=X.utils.aoa_to_sheet(aoa);ws['!cols']=[{wch:5},{wch:50},{wch:10},{wch:18},{wch:14},{wch:12},{wch:10},{wch:10},{wch:16},{wch:28},{wch:28}];
  const wb=X.utils.book_new();wb.Workbook={Views:[{RTL:true}]};X.utils.book_append_sheet(wb,ws,'بدون فواتير');
  X.writeFile(wb,`عملاء-بدون-فواتير${cat?'-'+DC_CATS[cat][0]:''}-${D.to}.xlsx`)}
document.addEventListener('input',e=>{const t=e.target;if(t.id==='dcQ'){draft.dcQ=t.value;clearTimeout(window._dcT);window._dcT=setTimeout(()=>{render();const el=document.getElementById('dcQ');if(el){el.focus();const n=el.value.length;el.setSelectionRange(n,n)}},300)}});
document.addEventListener('change',e=>{const t=e.target;if(t.id==='dcRep'){draft.dcRep=t.value;render()}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.dcspan){draft.dcSpan=+d.dcspan;render();return}
  if(d.dccat){draft.dcCat=d.dccat==='all'?'':d.dccat;draft.dcRep='';render();return}
  if(d.dcbk!==undefined){draft.dcBk=+d.dcbk;render();return}
  if(d.dcxlsx){dcExport();return}});
