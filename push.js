/* زيزكوكيز · تسجيل الجوال في التنبيهات اللي توصل والتطبيق مقفول */
const pushOk=()=>('serviceWorker' in navigator)&&('PushManager' in window)&&('Notification' in window);
const pushB64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const pushCall=async body=>{const {data,error}=await SB.functions.invoke('push-alerts',{body});if(error||!data||!data.ok)throw new Error((data&&data.error)||'push');return data};
let pushBusy=null;
/* runs at every start once notifications are allowed. The first time on this phone the server sends a test notification */
function pushOn(){return pushBusy||(pushBusy=pushReg().catch(()=>false).finally(()=>{pushBusy=null}))}
async function pushReg(){
  if(!pushOk()||Notification.permission!=='granted'||mode!=='cloud'||!ME)return false;
  const {key}=await pushCall({action:'key'}),reg=await navigator.serviceWorker.ready;
  let s=await reg.pushManager.getSubscription();
  if(s&&s.options&&s.options.applicationServerKey&&pushB64(s.options.applicationServerKey)!==key){await s.unsubscribe();s=null}
  if(!s)s=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:Uint8Array.from(atob(key.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))});
  const mark=ME+'|'+s.endpoint.slice(-24);let old='';try{old=localStorage.getItem('pushOn')||''}catch(e){}
  const r=await pushCall({action:'sub',sub:s.toJSON(),test:old!==mark});
  if(old!==mark&&r.test>=200&&r.test<300)try{localStorage.setItem('pushOn',mark)}catch(e){}
  return true}
/* on sign-out this phone stops getting the account's alerts; never holds the sign-out for more than 3 seconds */
async function pushOff(){try{localStorage.removeItem('pushOn')}catch(e){}
  if(!pushOk())return;
  const go=async()=>{const reg=await navigator.serviceWorker.getRegistration(),s=reg&&await reg.pushManager.getSubscription();if(!s)return;
    await pushCall({action:'unsub',endpoint:s.endpoint}).catch(()=>{});await s.unsubscribe()};
  await Promise.race([go().catch(()=>{}),new Promise(r=>setTimeout(r,3000))])}
