// زيزكوكيز · تسجيل طلب المندوب
// الطلب الواحد فيه أكثر من صنف: يضيف الأصناف، ثم يراجعها، ثم يؤكد فتُسجَّل كلها دفعة واحدة برقم طلب متسلسل لكل مندوب.
// كل صنف يبقى سجلًا مستقلًا في orders (نفس الشكل السابق)، ويجمعها oid (الطلب) و ono (رقمه) و line (ترتيب الصنف).
// يُحمَّل قبل الكود الرئيسي في index.html ويستخدم دواله المشتركة وقت التشغيل.
const ordLines=()=>draft.ordLines&&draft.ordLines.length?draft.ordLines:(draft.ordLines=[{p:'',q:'',n:''}]);
const ordMyRep=()=>myRole()==='rep'&&myAssign()&&myAssign().rep?String(myAssign().rep):'';
const ordRep=()=>ordMyRep()||draft.ordRep||'';
const ordNextNo=rep=>S.orders.reduce((a,x)=>String(x.user||'')===String(rep)?Math.max(a,num(x.ono)):a,0)+1;
const ordUnit=p=>p?((p.contents||[]).length?'بوكس':p.unit||''):'';
const ordChip=x=>x.ono?`<br><span class="chip new" style="font-size:.75rem">طلب ${fmt(x.ono)}</span>`:'';
const ordSteps=n=>`<div class="actions" style="gap:6px;grid-column:1/-1">${['الأصناف','المراجعة والتأكيد'].map((t,i)=>`<span class="chip ${i===n?'new':i<n?'done':''}">${i+1}. ${t}</span>`).join('')}</div>`;
function vOrderForm(){
  const L=ordLines(),rep=ordRep();
  if(draft.ordStep==='review'){
    return `<div class="card" style="display:flex;flex-direction:column;gap:12px;border:2px solid var(--accent)">${ordSteps(1)}
      <div class="sechead" style="margin:0"><h3>راجع الطلب قبل التسجيل</h3><span class="sub">طلب رقم ${fmt(ordNextNo(rep))} · ${esc(userName(rep))} · ${esc(dayLabel(day))}</span></div>
      ${tbl('<th>#</th><th>الصنف</th><th class="n">الكمية</th><th>ملاحظة</th>',L.map((l,i)=>{const p=byId('products',l.p);return `<tr><td>${i+1}</td><td><b>${esc(pName(l.p))}</b></td><td class="n"><b>${fmt(num(l.q))}</b> <span class="muted">${esc(ordUnit(p))}</span></td><td class="wrap">${esc(l.n)||'<span class="muted">—</span>'}</td></tr>`}),`<td></td><td>عدد الأصناف</td><td class="n">${fmt(L.length)}</td><td></td>`,'')}
      <div class="actions"><button type="button" class="pri wr" id="ordConfirm">✓ تأكيد وتسجيل الطلب</button><button type="button" id="ordBack">رجوع للتعديل</button></div></div>`}
  const prods=sortByName(S.products);
  return `<form class="entry card" id="fOrder">${ordSteps(0)}
    <div class="fld" style="grid-column:1/-1;max-width:340px"><label for="o-c">المندوب</label><select id="o-c" required>${ordMyRep()?`<option value="${esc(rep)}" selected>${esc(userName(rep))}</option>`:userOptions().replace(`value="${esc(rep)}"`,`value="${esc(rep)}"${rep?' selected':''}`)}</select></div>
    <div class="lines" style="grid-column:1/-1;display:flex;flex-direction:column;gap:10px">${L.map((l,i)=>{const p=byId('products',l.p);return `<div class="line" style="display:flex;flex-wrap:wrap;gap:8px;align-items:center"><b class="muted" style="min-width:20px">${i+1}</b>
      <select id="ol-p-${i}" data-ol="${i}" data-k="p" aria-label="الصنف ${i+1}" style="flex:2 1 200px;min-width:0">${opt(prods,l.p,'اختر الصنف')}</select>
      <input id="ol-q-${i}" data-ol="${i}" data-k="q" type="number" step="any" min="0" inputmode="decimal" placeholder="الكمية" value="${esc(l.q)}" aria-label="كمية الصنف ${i+1}" style="width:100px"><span class="u">${esc(ordUnit(p))}</span>
      <input id="ol-n-${i}" data-ol="${i}" data-k="n" placeholder="ملاحظة (اختياري)" value="${esc(l.n)}" aria-label="ملاحظة الصنف ${i+1}" style="flex:1 1 140px;min-width:0">
      ${L.length>1?`<button type="button" class="sm ghost" data-olrm="${i}" aria-label="إزالة الصنف ${i+1}">✕</button>`:''}</div>`}).join('')}</div>
    <div class="actions" style="grid-column:1/-1"><button type="button" id="ordAdd">+ إضافة صنف</button><button class="pri" type="submit">التالي: مراجعة الطلب</button></div>
  </form>`}
/* step 1 → 2: every line needs a product and a quantity; untouched lines are dropped */
function ordReview(){
  if(!ordMyRep())draft.ordRep=val('o-c');
  if(!ordRep()){toast('اختر المندوب صاحب الطلب');return}
  const L=ordLines().filter(l=>l.p||String(l.q).trim()||String(l.n).trim());
  if(!L.length){toast('أضف صنفًا واحدًا على الأقل');return}
  const bad=ordLines().findIndex(l=>(l.p||String(l.q).trim()||String(l.n).trim())&&(!l.p||!(num(l.q)>0)));
  if(bad>=0){toast(`الصنف رقم ${bad+1}: اختر الصنف واكتب كمية أكبر من صفر`);return}
  const dup=L.find((l,i)=>L.findIndex(k=>k.p===l.p)!==i);
  if(dup){toast(`"${pName(dup.p)}" مكرر في الطلب. اجمع الكمية في سطر واحد`);return}
  draft.ordLines=L;draft.ordIds=L.map(()=>uid());draft.ordOid=uid();draft.ordStep='review';skipRestore=true;render()}
/* step 2 → saved: all lines go in one insert, so the order is saved whole or not at all */
async function ordSave(b){
  if(!canWrite||!canDo('orders')){toast('صلاحيتك لا تسمح بتسجيل الطلبات');return}
  let d=day,w=orderWindow(d);if(w==='closed'){d=nextOpenDay();w=orderWindow(d)}
  const rep=ordRep(),L=ordLines(),now=Date.now(),ono=ordNextNo(rep);
  const rows=L.map((l,i)=>({id:draft.ordIds[i],date:d,productId:l.p,qty:num(l.q),user:rep,note:String(l.n||'').trim(),status:'new',window:w==='on'?'on':'late',approval:'pending',createdBy:ME||'',oid:draft.ordOid,ono,line:i+1,createdAt:now+i,updatedAt:now}));
  b.disabled=true;b.textContent='⏳ جارٍ التسجيل…';
  const {data,error}=await SB.from('docs').insert(rows.map(r=>({col:'orders',id:r.id,data:r}))).select();
  /* the same ids are reused on a retry, so a duplicate-key answer means the first try did reach the server */
  if(error&&error.code!=='23505'||!error&&(!data||data.length!==rows.length)){handleErr(error);render();return}
  if(data)data.forEach(r=>applyRow(r));
  draft.ordLines=null;draft.ordRep='';draft.ordStep='';draft.ordIds=null;draft.ordOid='';skipRestore=true;
  const moved=d!==day;if(moved){day=d;$('#day').value=d}
  render();
  toast(`تم تسجيل الطلب رقم ${ono} (${rows.length} صنف) وينتظر موافقة الإنتاج${moved?' · انتقل إلى '+dayLabel(d)+' لأن اليوم مغلق':''}`)}
document.addEventListener('input',e=>{const t=e.target;if(t.dataset&&t.dataset.ol!==undefined){const l=ordLines()[+t.dataset.ol];if(l)l[t.dataset.k]=t.value}});
document.addEventListener('change',e=>{const t=e.target;if(t.id==='o-c'){draft.ordRep=t.value;return}
  if(t.dataset&&t.dataset.ol!==undefined&&t.dataset.k==='p'){const l=ordLines()[+t.dataset.ol];if(l){l.p=t.value;render()}}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;
  if(b.id==='ordAdd'){ordLines().push({p:'',q:'',n:''});render();const el=document.getElementById('ol-p-'+(ordLines().length-1));if(el)el.focus();return}
  if(b.dataset.olrm!==undefined){ordLines().splice(+b.dataset.olrm,1);reindex('ol');render();return}
  if(b.id==='ordBack'){draft.ordStep='';skipRestore=true;render();return}
  if(b.id==='ordConfirm'){ordSave(b);return}
  if(b.dataset.apprb){approveAllOrders(b,onDay('orders',day).filter(x=>x.oid===b.dataset.apprb&&ordAppr(x)==='pending'))}});
