// زيزكوكيز · الأشكال الأربعة الاختيارية (أبيض وذهبي، شوكولاتة ليلية، فستق ولوتس، المساعد أولاً):
// واجهة أعلى صفحة اليوم + شريط سفلي للجوال. تشتغل فقط لمن يختار واحد منها، وباقي الأشكال ما تتغير.
const LK_IC={
  spark:'<path d="M12 3l2 6.500L20.500 12 14 14.500 12 21l-2-6.500L3.500 12 10 9.500z"/>',
  more:'<path d="M4 7h16M4 12h16M4 17h16"/>',
  cart:'<circle cx="9" cy="20" r="1.400"/><circle cx="17" cy="20" r="1.400"/><path d="M3 4h2l3 12h10l2-8H7"/>',
  bank:'<path d="M3 10l9-6 9 6zM5 10v8M10 10v8M14 10v8M19 10v8M3 21h18"/>',
  alert:'<path d="M12 4l9 16H3zM12 10v4M12 17h.010"/>',
  list:'<path d="M8 6h12M8 12h12M8 18h12M4 6h.010M4 12h.010M4 18h.010"/>',
  pin:'<path d="M12 21s-7-6.200-7-11.500a7 7 0 0 1 14 0C19 14.800 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>',
  send:'<path d="M20 12H5M11 5l-7 7 7 7"/>',
  cam:'<path d="M4 8h4l2-3h4l2 3h4v11H4z"/><circle cx="12" cy="13" r="3.500"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.700.300-1 .800-1 1.700M12 17h.010"/>',
  sync:'<path d="M21 12a9 9 0 1 1-3-6.700"/><path d="M21 4v5h-5"/>',
  out:'<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 17l-5-5 5-5"/><path d="M5 12h11"/>',
  phone:'<rect x="6" y="2" width="12" height="20" rx="2.500"/><path d="M12 7v7M9 11l3 3 3-3"/>'
};
const LK_CASH='<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.500"/>';
const lkIc=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${LK_IC[k]||k}</svg>`;
const lkOn=()=>document.documentElement.dataset.look||'';

/* the numbers the home page shows; each one only for people who may open its page */
function lkData(){
  const o=onDay('orders',day),q=a=>a.reduce((s,x)=>s+num(x.qty),0),d={oq:q(o),done:q(o.filter(x=>x.status==='done')),n:o.length,rows:[]};
  d.left=Math.max(0,d.oq-d.done);d.pct=d.oq?Math.min(100,Math.round(d.done*100/d.oq)):0;
  if(canTab('sales')){const s=onDay('sales',day),T=totals(s,onDay('returns',day),onDay('collections',day));
    d.sales=T.sg;d.inv=new Set(s.map(x=>x.invoice||x.id)).size;
    d.rows.push({k:'cart',h:'sales',t:'مبيعات اليوم',s:`${fmt(d.inv)} فاتورة`,v:fmt(d.sales)+' ر.س'})}
  if(canTab('transfers')&&typeof trfPending==='function'){d.trf=trfPending().length;
    d.rows.push({k:'bank',h:'transfers',t:canDecide()?'تحويلات تنتظر اعتمادك':'تحويلات تنتظر الاعتماد',s:d.trf?'افتحها وراجع الصورة والمبلغ':'ما فيه شيء ينتظر',v:fmt(d.trf)})}
  if(canTab('expenses')){const E=S.expenses.filter(x=>x.date===day&&x.status!=='rejected'),p=canDecide()?expPending().length:0;d.exp=p;
    d.rows.push({k:LK_CASH,h:'expenses',t:p?'مصروفات تنتظر اعتمادك':'المصروفات اليومية',s:p?`${fmt(p)} مصروف`:'سجّل مصروف من هنا',v:fmt(Math.round(expSum(E)*100)/100)+' ر.س'})}
  if(canTab('stock')){const L=S.materials.filter(m=>!m.inactive&&num(m.min)>0&&materialBalance(m.id)<=num(m.min));d.low=L.length;
    d.rows.push({k:'alert',h:'stock',t:'مواد قربت تخلص',s:L.length?L.slice(0,2).map(m=>m.name).join('، '):'كل المواد فوق الحد الأدنى',v:fmt(d.low)})}
  if(canTab('tasks')){const T=tasksOn(day).filter(seesTask),k=T.filter(t=>(taskState(t,day)||{}).state==='done').length;d.tn=T.length;d.td=k;
    d.rows.push({k:'list',h:'tasks',t:'المهام اليومية',s:T.length?`باقي ${fmt(T.length-k)} من ${fmt(T.length)}`:'ما فيه مهام لهذا اليوم',v:fmt(k)})}
  if(canTab('attendance'))d.rows.push({k:'pin',h:'attendance',t:'الحضور والانصراف',s:'سجّل حضورك من هنا',v:''});
  return d}

const lkRow=r=>`<a class="lk-row" href="#${r.h}">${lkIc(r.k)}<span class="lk-g">${r.t}<small>${esc(r.s)}</small></span><b>${r.v}</b></a>`;
const lkProg=d=>d.done?`جهز ${fmt(d.done)} وباقي ${fmt(d.left)}`:`${fmt(d.n)} طلب مسجّل`;
const lkShort=()=>{try{return new Date(day+'T12:00:00').toLocaleDateString('ar-SA-u-ca-gregory-nu-latn',{weekday:'long',day:'numeric',month:'long'})}catch(e){return day}};
const lkWhen=()=>day===todayISO()?'اليوم':'هذا اليوم';

function lookHome(){
  const L=lkOn();if(!L)return '';
  const d=lkData(),row=h=>d.rows.find(r=>r.h===h),tile=(c,h,t,v,s)=>`<a class="lk-t ${c}" href="#${h}"><span>${t}</span><b>${v}</b><small>${esc(s)}</small></a>`;
  const logo='<img class="lk-logo" src="logo.png" alt="زيزكوكيز" width="56" height="56">';
  if(L==='gold')return `<section class="lk lk-gold"><div class="lk-hero"><div class="lk-ck" aria-hidden="true"></div>${logo}<p class="lk-date">${lkShort()}</p>
    <a class="lk-big" href="#orders"><b>${fmt(d.oq)}</b><span>وحدة مطلوبة ${lkWhen()}</span></a>
    ${d.done?`<div class="lk-bar" role="img" aria-label="جهز ${d.pct}%"><i style="width:${d.pct}%"></i></div>`:''}<p class="lk-date">${lkProg(d)}</p></div>
    <div class="lk-rows">${d.rows.map(lkRow).join('')}</div></section>`;
  if(L==='cocoa'){const t=[];
    if(row('sales'))t.push(tile('','sales','المبيعات',fmt(d.sales),`ر.س، ${fmt(d.inv)} فاتورة`));
    if(row('transfers'))t.push(tile('hot','transfers',canDecide()?'تنتظر اعتمادك':'تنتظر الاعتماد',fmt(d.trf),'تحويلات بنكية'));
    return `<section class="lk lk-cocoa"><div class="lk-ck" aria-hidden="true"></div><div class="lk-hero">${logo}<p class="lk-date">${lkShort()}</p>
    <a class="lk-big" href="#orders"><span>طلبات ${lkWhen()}</span><b>${fmt(d.oq)}</b><span>${lkProg(d)}</span></a></div>
    ${t.length?`<div class="lk-grid">${t.join('')}</div>`:''}<div class="lk-rows">${d.rows.filter(r=>r.h!=='sales'&&r.h!=='transfers').map(lkRow).join('')}</div></section>`}
  if(L==='pist'){const t=[tile('c1','orders','الطلبات',fmt(d.oq),lkProg(d))];
    if(row('sales'))t.push(tile('c2','sales','المبيعات',fmt(d.sales),'ريال '+lkWhen()));
    if(row('transfers'))t.push(tile('c3','transfers','المالية',fmt(d.trf),canDecide()?'تنتظر اعتمادك':'تنتظر الاعتماد'));
    if(row('stock'))t.push(tile('c4','stock','المخزون',fmt(d.low),'مواد قربت تخلص'));
    const cam=canTab('purchases')?{k:'cam',h:'purchases',t:'صوّر فاتورة شراء',s:'وتروح للتسجيل مباشرة',v:''}:canTab('transfers')?{k:'cam',h:'transfers',t:'صوّر تحويل بنكي',s:'ويروح للإدارة تعتمده',v:''}:null;
    return `<section class="lk lk-pist"><div class="lk-photo"><span>${lkShort()}</span><strong>${d.done&&d.left?`باقي ${fmt(d.left)} وحدة<br>على طلبات ${lkWhen()}`:`${fmt(d.oq)} وحدة<br>في طلبات ${lkWhen()}`}</strong></div>
    <div class="lk-grid">${t.join('')}</div><div class="lk-rows">${[cam,row('expenses'),row('tasks'),row('attendance')].filter(Boolean).map(lkRow).join('')}</div></section>`}
  /* ask: the assistant first */
  const G=k=>(NAV_GROUPS.find(g=>g.k===k)||{}).i,apps=[['orders','الطلبات',LK_IC.list],['calc','الإنتاج',G('prod')],['stock','المخزون',G('stock')],['count','الجرد',CNT_IC],['sales','المبيعات',LK_IC.cart],['transfers','المالية',LK_IC.bank],['purchases','المشتريات',LK_IC.cam],['expenses','المصروفات',LK_CASH],['hr','الموارد البشرية',G('hr')],['tasks','المهام','<path d="M4 12l5 5L20 6"/>'],['attendance','الحضور',LK_IC.pin],['myclients','العملاء',G('admin')]].filter(a=>canTab(a[0])).slice(0,12);
  return `<section class="lk lk-ask"><div class="lk-top">${logo}<span class="lk-date">${lkShort()}</span></div><h2>وش تحتاج اليوم؟</h2>
    ${canTab('ai')?`<form id="lkAsk"><label class="lk-sr" for="lk-q">سؤالك للمساعد</label><textarea id="lk-q" rows="2" placeholder="اسأل كلاود عن طريقة أي شيء في الشغل…"></textarea><button type="submit" class="lk-send" aria-label="إرسال السؤال">${lkIc('send')}</button></form>
    <div class="lk-chips"><button type="button" data-lkq="كيف أسجّل مرتجع؟">كيف أسجّل مرتجع؟</button><button type="button" data-lkq="كيف أرفع تحويل بنكي؟">كيف أرفع تحويل بنكي؟</button></div>`:''}
    <a class="lk-order" href="#orders"><span>طلبات ${lkWhen()}<b>${fmt(d.oq)}</b></span><small>${lkProg(d)}</small></a>
    <div class="lk-apps">${apps.map(([h,t,i])=>`<a href="#${h}"><i>${lkIc(i)}</i>${t}</a>`).join('')}</div>
    <div class="lk-rows">${d.rows.filter(r=>(r.h==='transfers'&&d.trf)||(r.h==='expenses'&&d.exp)||(r.h==='stock'&&d.low)).map(lkRow).join('')}</div></section>`}

/* bottom bar (phones): day, production, the assistant, money, more */
function lookNav(){
  lookFirst();
  let n=document.getElementById('lkNav');const ok=lkOn()&&!LOCKED&&mode==='cloud'&&MYPROFILE&&MYPROFILE.role!=='none';
  document.body.classList.toggle('lk-nav',!!ok);document.body.classList.toggle('lk-home',!!ok&&view==='today');
  if(!ok){if(n)n.remove();lkSheet(false);return}
  if(!n){n=document.createElement('nav');n.id='lkNav';n.setAttribute('aria-label','التنقل السريع');document.body.appendChild(n)}
  const links=[...document.querySelectorAll('#tabs a')].filter(a=>!a.hidden),first=g=>links.find(a=>g.tabs.includes(a.getAttribute('href').slice(1)));
  const cur=navGroupOf(view),hot=g=>links.some(a=>g.tabs.includes(a.getAttribute('href').slice(1))&&[...a.querySelectorAll('.chip')].some(c=>!c.hidden&&c.textContent.trim()&&c.textContent.trim()!=='0'));
  const pick=['day','prod','fin','stock','sales','rep'].map(k=>NAV_GROUPS.find(g=>g.k===k)).filter(g=>g&&first(g)).slice(0,3),ai=canTab('ai');
  const NAME={stock:'المخزون'},btn=g=>`<a href="${first(g).getAttribute('href')}"${g.k===cur&&view!=='ai'?' aria-current="true"':''}>${lkIc(g.i)}${NAME[g.k]||g.t}${hot(g)?'<i class="dot" aria-label="فيه جديد"></i>':''}</a>`;
  const b=pick.map(btn);if(ai)b.splice(Math.min(2,b.length),0,`<a class="ai" href="#ai"${view==='ai'?' aria-current="true"':''}><i>${lkIc('spark')}</i>اسأل كلاود</a>`);
  const h=b.join('')+`<button type="button" id="lkMore" aria-haspopup="dialog">${lkIc('more')}المزيد</button>`;
  n.style.gridTemplateColumns=`repeat(${b.length+1},1fr)`;if(n._h!==h){n.innerHTML=h;n._h=h}}

function lkSheet(open){
  let s=document.getElementById('lkSheet');if(!open){if(s)s.remove();return}
  if(s)s.remove();
  const links=[...document.querySelectorAll('#tabs a')].filter(a=>!a.hidden),inst=document.getElementById('installApp');
  const secs=NAV_GROUPS.map(g=>{const A=links.filter(a=>g.tabs.includes(a.getAttribute('href').slice(1)));return A.length?`<h3>${g.t}</h3><div class="lk-links">${A.map(a=>`<a href="${a.getAttribute('href')}">${a.innerHTML.replace(/ id="[^"]*"/g,'')}</a>`).join('')}</div>`:''}).join('');
  s=document.createElement('div');s.id='lkSheet';s.setAttribute('role','dialog');s.setAttribute('aria-modal','true');s.setAttribute('aria-label','كل الأقسام');
  s.innerHTML=`<div class="lk-box"><div class="lk-sh"><b>${esc(personName(ME))}</b><button type="button" class="sm" data-lkx="close">إغلاق</button></div>${secs}
    <h3>شكل التطبيق</h3><div class="lk-links">${zizSkins.list.map(k=>`<button type="button" data-lkskin="${k.id}" aria-pressed="${k.id===(document.documentElement.dataset.skin||'')}"><span class="sk" aria-hidden="true">${k.sw.map(x=>`<i style="background:${x}"></i>`).join('')}</span>${k.name}</button>`).join('')}</div>
    <h3>حسابك والتطبيق</h3><div class="lk-links"><button type="button" data-lkx="hardRefresh">${lkIc('sync')}تحديث التطبيق</button>${inst&&!inst.hidden?`<button type="button" data-lkx="installApp">${lkIc('phone')}تثبيت التطبيق</button>`:''}<button type="button" data-lkx="logout">${lkIc('out')}تسجيل الخروج</button></div></div>`;
  document.body.appendChild(s);s.querySelector('[data-lkx="close"]').focus()}

function lkAskGo(q){q=(q||'').trim();if(!q){toast('اكتب سؤالك أول');return}
  view='ai';history.pushState(null,'','#ai');render();window.scrollTo({top:0});const el=document.getElementById('ai-in');if(el){el.value=q;aiAsk()}}
document.addEventListener('submit',e=>{if(e.target.id!=='lkAsk')return;e.preventDefault();const t=document.getElementById('lk-q');lkAskGo(t&&t.value)});
document.addEventListener('click',e=>{const t=e.target;if(!t.closest)return;
  if(t.closest('#lkMore')){lkSheet(true);return}
  const q=t.closest('[data-lkq]');if(q){lkAskGo(q.dataset.lkq);return}
  const k=t.closest('[data-lkskin]');if(k){lkSheet(false);zizSkins.apply(k.dataset.lkskin);window.scrollTo({top:0});return}
  const x=t.closest('[data-lkx]');if(x){const id=x.dataset.lkx;lkSheet(false);if(id!=='close'){const b=document.getElementById(id);if(b)b.click()}else document.getElementById('lkMore')?.focus();return}
  if(t.id==='lkSheet'||t.closest('#lkSheet a'))lkSheet(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.getElementById('lkSheet')){lkSheet(false);document.getElementById('lkMore')?.focus()}});

/* choosing the look when you come in: small cards on the login page, and once on a device that never chose */
const LK_PICKED='ziz-skin-picked',lkPicked=()=>{try{return !!(localStorage.getItem(LK_PICKED)||localStorage.getItem('ziz-skin'))}catch(e){return true}};
const lkMark=()=>{try{localStorage.setItem(LK_PICKED,'1')}catch(e){}};
const LK_PIC={gold:'look-cookie-1.jpg',cocoa:'look-cookie-2.jpg',pist:'look-bitfor.jpg'};
/* a tiny picture of each look: background, card and accent colours */
const LK_MINI={'':['#f2f4f3','#fff','#0e6b5a','#17211f'],night:['#0d1220','#161d31','#e8c27a','#eef1f7'],bakery:['#fbf5ec','#fff','#7a3e1d','#3a2416'],bold:['#f6f6f4','#fff','#f97316','#1f1f1f'],
  gold:['#fff','#f6f3ec','#c9971c','#241c14'],cocoa:['#26130d','#3a2017','#eeb765','#fbeedd'],pist:['#fffaf2','#f29a3f','#6b1420','#3b0f14'],ask:['#fff','#f5f1f1','#6b1420','#1d1416']};
const lkCards=()=>{const c=document.documentElement.dataset.skin||'';
  return [...zizSkins.list].sort((a,b)=>(b.bar?1:0)-(a.bar?1:0)).map(k=>{const m=LK_MINI[k.id],p=LK_PIC[k.id];
    return `<button type="button" class="lk-card" data-lkpick="${k.id}" aria-pressed="${k.id===c}"><span class="lk-mini" aria-hidden="true" style="background:${m[0]}">${p?`<i class="p ${k.id}" style="background-image:url(${p})"></i>`:`<i class="b" style="background:${m[2]}"></i>`}<i class="n" style="background:${m[3]}"></i><span><i style="background:${m[1]}"></i><i style="background:${m[2]}"></i></span></span>${k.name}</button>`}).join('')};
function lookLogin(show){const b=document.getElementById('lockSkins');if(!b)return;b.hidden=!show;if(show)b.innerHTML=`<b>اختر شكل التطبيق</b><div class="lk-cards">${lkCards()}</div>`}
function lookFirst(){
  if(LOCKED||mode!=='cloud'||!MYPROFILE||MYPROFILE.role==='none'||lkPicked()||document.getElementById('lkPick'))return;
  const d=document.createElement('div');d.id='lkPick';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-labelledby','lkPickT');
  d.innerHTML=`<div class="lk-pbox"><h2 id="lkPickT">اختر شكل التطبيق</h2><p>اضغط أي شكل وشوفه، وتقدر تغيّره بعدين.</p><div class="lk-cards">${lkCards()}</div><button type="button" class="pri" id="lkPickOk">دخول بهذا الشكل</button></div>`;
  document.body.appendChild(d);document.getElementById('lkPickOk').focus()}
function lkPickDone(){const d=document.getElementById('lkPick');if(d){lkMark();d.remove();window.scrollTo({top:0})}}
document.addEventListener('click',e=>{const t=e.target;if(!t.closest)return;
  const p=t.closest('[data-lkpick]');if(p){const id=p.dataset.lkpick;if(p.closest('#lockSkins'))lkMark();zizSkins.apply(id);
    document.querySelectorAll('[data-lkpick]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.lkpick===id)));return}
  if(t.closest('#lkPickOk'))lkPickDone()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')lkPickDone()});
