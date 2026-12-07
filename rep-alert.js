// زيزكوكيز · تنبيه المندوب بهدفه اليومي
// صباحًا: تنبيه على الجوال + شريط في الصفحة بهدف اليوم ووين وصل في الشهر.
// بعد العصر (4:30): إذا ما وصل هدف اليوم، تنبيه بالمتبقي.
// للإدارة: زر واتساب في صفحة الأهداف يجهّز رسالة هدف اليوم لكل مندوب.
// يُحمَّل قبل الكود الرئيسي في index.html ويستخدم دواله المشتركة (targetStats, userName, fmt, todayISO, myRole…) وقت التشغيل.
const RA_EVENING_MIN=16*60+30;
/* first name, keeping compound names whole: "عبد الرزاق يحي" → "عبد الرزاق" */
function raFirst(id){const w=String(userName(id)||'').trim().split(/\s+/);return /^(عبد|ابو|أبو|ام|أم)$/.test(w[0])&&w[1]?w[0]+' '+w[1]:w[0]}
function repToday(){const st=targetStats();if(day!==todayISO()||!st.work.includes(day))return null;return st}
/* the message text: used for the notification, the banner and the WhatsApp button */
function repTargetMsg(x,st,evening){
  const nm=raFirst(x.id),left=Math.max(0,x.dts-x.dayNet),p=x.ps==null?0:Math.round(x.ps);
  const L=[];
  if(evening)L.push(`${nm}، باقي لك ${fmt(Math.round(left))} ر.س عشان توصل هدف اليوم (${fmt(Math.round(x.dts))}). حققت لين الحين ${fmt(Math.round(x.dayNet))} 💪`);
  else{L.push(`صباح الخير ${nm} ☀️`);L.push(`🎯 هدف اليوم: ${fmt(Math.round(x.dts))} ر.س مبيعات${x.dtc?` و${fmt(Math.round(x.dtc))} ر.س تحصيل`:''}`)}
  L.push(`📈 الشهر: ${fmt(Math.round(x.net))} من ${fmt(x.ts)} (${p}%)`);
  if(x.needS&&x.needS>x.dts+1)L.push(`⚠️ عشان تلحق الهدف تحتاج ${fmt(Math.round(x.needS))} ر.س يوميًا في الـ ${fmt(st.left)} يوم الباقية`);
  else if(x.ts&&x.net>=x.ts)L.push('🏆 حققت هدف الشهر، كمّل!');
  else if(x.ts)L.push(`✅ ماشي على المسار، باقي ${fmt(st.left)} يوم عمل`);
  return L.join('\n')}
function raNotify(title,body,tag){if(('Notification' in window)&&Notification.permission==='granted'&&navigator.serviceWorker)
  navigator.serviceWorker.ready.then(r=>r.showNotification(title,{body,icon:'icon-192.png',badge:'icon-192.png',tag,data:{url:'./#targets'}})).catch(()=>{})}
/* called on load and every 30 minutes while the app is open */
function repTargetAlert(){
  if(myRole()!=='rep')return;const st=repToday();if(!st)return;const x=st.rows[0];if(!x||!x.dts)return;
  const d=todayISO(),now=new Date(),min=now.getHours()*60+now.getMinutes();let k={};try{k=JSON.parse(localStorage.getItem('repAlert')||'{}')}catch(e){}
  if(k.am!==d){raNotify('🎯 هدفك اليوم',repTargetMsg(x,st,false),'rep-am-'+d);k.am=d}
  else if(min>=RA_EVENING_MIN&&k.pm!==d&&x.dayNet<x.dts){raNotify('⏰ تذكير بهدف اليوم',repTargetMsg(x,st,true),'rep-pm-'+d);k.pm=d}
  try{localStorage.setItem('repAlert',JSON.stringify(k))}catch(e){}}
function repTargetBanner(){
  if(myRole()!=='rep')return '';const st=repToday();if(!st)return '';const x=st.rows[0];if(!x||!x.dts)return '';
  const done=x.dayNet>=x.dts,p=Math.min(100,x.dts?x.dayNet/x.dts*100:0);
  return `<div class="note" style="display:flex;flex-direction:column;gap:6px;border-inline-start:4px solid ${done?'var(--good)':'var(--accent)'}">
    <b style="font-size:1.05rem">🎯 هدفك اليوم: ${fmt(Math.round(x.dts))} ر.س ${done?'<span class="chip done">تحقق ✓</span>':''}</b>
    <div class="tbar"><i style="width:${p.toFixed(1)}%;background:${done?'var(--good)':'var(--accent)'}"></i></div>
    <span>حققت اليوم ${fmt(Math.round(x.dayNet))}${done?'':` · باقي ${fmt(Math.round(x.dts-x.dayNet))}`}${x.dtc?` · تحصيل اليوم ${fmt(Math.round(x.dayCol))} من ${fmt(Math.round(x.dtc))}`:''}</span>
    <span class="muted" style="white-space:pre-line;font-size:.88rem">${esc(repTargetMsg(x,st,false).split('\n').slice(2).join('\n'))}</span>
    <div class="actions">${typeof notifBtn==='function'?notifBtn():''}<a class="sm" href="#targets" style="padding:6px 12px;border-radius:8px;text-decoration:none;border:1px solid var(--line)">تفاصيل الهدف</a></div></div>`}
/* for the owner and managers: a ready WhatsApp message per rep */
function repWaButtons(st){
  if(myRole()==='rep'||day!==todayISO()||!st.work.includes(day))return '';const rows=st.rows.filter(x=>x.dts);if(!rows.length)return '';
  return `<div class="actions" style="flex-wrap:wrap;gap:6px"><span class="muted" style="font-size:.85rem">📲 أرسل لكل مندوب هدف اليوم:</span>${rows.map(x=>`<a class="sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(repTargetMsg(x,st,false))}" style="padding:6px 12px;border-radius:8px;text-decoration:none;border:1px solid var(--line)">واتساب · ${esc(raFirst(x.id))}</a>`).join('')}</div>`}
