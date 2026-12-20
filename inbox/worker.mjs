import {page} from './panel.mjs'
const site='https://maariteal.com'
const stages=['New','Contacted','Proposal','Won','Lost']
const reply=(status,data={})=>Response.json(data,{status,headers:{'Cache-Control':'no-store','Access-Control-Allow-Origin':site}})
const digest=async s=>new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))
async function authorized(r,key){
  const a=await digest(r.headers.get('Authorization')||''), b=await digest('Bearer '+key)
  return a.reduce((v,n,i)=>v|(n^b[i]),0)===0
}

function attribution(a){
 if(!a || typeof a!=='object')return {}
 const out={}
 for(const k of ['source','medium','campaign','landing','viewed']){
  const v=a[k]
  if(typeof v==='string' && (['landing','viewed'].includes(k)?/^\/[a-z0-9_/-]{0,180}$/i:/^[\p{L}\p{N}_. -]{1,100}$/u).test(v))out[k]=v
 }
 return out
}
function validCRM(c){
 if(!c||typeof c!=='object'||Array.isArray(c))return false
 return Object.entries(c).every(([k,v])=>{
  if(typeof v!=='string')return false
  if(['country','industry','project','reason'].includes(k))return v.length<=(k==='reason'?500:120)
  if(k==='value')return !v||/^\d{1,9}(\.\d{1,2})?$/.test(v)
  if(['last','next'].includes(k))return !v||(/^\d{4}-\d\d-\d\d$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().startsWith(v))
  return false
 })
}
const minute=60000
const random=()=>crypto.randomUUID()+crypto.randomUUID()
const hash=async s=>(await digest(s)).join('-')
const sql=(e,q,...args)=>args.length?e.CRM.prepare(q).bind(...args):e.CRM.prepare(q)
export async function init(e){
 await e.CRM.batch([
 'CREATE TABLE IF NOT EXISTS leads(id TEXT PRIMARY KEY,record TEXT,expiry INTEGER,tries INTEGER DEFAULT 0,due INTEGER)',
 'CREATE INDEX IF NOT EXISTS expiry_idx ON leads(expiry)',
 'CREATE INDEX IF NOT EXISTS due_idx ON leads(due)',
 'CREATE TABLE IF NOT EXISTS state(k TEXT PRIMARY KEY,v TEXT,until INTEGER)',
 'CREATE TABLE IF NOT EXISTS limits(k TEXT PRIMARY KEY,n INTEGER,until INTEGER)'
 ].map(q=>e.CRM.prepare(q)))
}
async function set(e,k,v,until){await sql(e,'INSERT OR REPLACE INTO state VALUES(?,?,?)',k,v,until).run()}
async function get(e,k){return (await sql(e,'SELECT v FROM state WHERE k=? AND until>?',k,Date.now()).first())?.v}
async function limited(e,k,n,ms){
 const window=Math.floor(Date.now()/ms)
 return !(await sql(e,'INSERT INTO limits VALUES(?,1,?) ON CONFLICT(k) DO UPDATE SET n=n+1 WHERE n<? RETURNING n',k+window,(window+1)*ms,n).first())
}
async function tg(e,method,data){
 const res=await fetch('https://api.telegram.org/bot'+e.BOT_TOKEN+'/'+method,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(7000)})
 const json=await res.json()
 if(!res.ok||!json.ok)throw Error('Telegram unavailable')
 return json.result
}
const send=async(e,text)=>tg(e,'sendMessage',{chat_id:await get(e,'owner'),text,link_preview_options:{is_disabled:true}})
async function login(r,e,d){
 if(!await authorized(r,e.ADMIN_KEY))return reply(401)
 if(await limited(e,'login',12,5*minute))return reply(429)
 if(!await get(e,'owner')){
  let pair=await get(e,'pair')
  if(!pair){
   pair=crypto.randomUUID()
   await set(e,'pair',pair,Date.now()+5*minute)
   return reply(200,{pair})
  }
  const updates=await tg(e,'getUpdates',{limit:100,allowed_updates:['message']})
  const chat=updates.find(x=>x.message?.chat.type==='private'&&x.message.text===pair)?.message.chat
  if(!chat)return reply(200,{pair})
  await sql(e,"INSERT OR IGNORE INTO state VALUES('owner',?,?)",String(chat.id),Number.MAX_SAFE_INTEGER).run()
 }
 if(!d.code){
  if(await limited(e,'otp',3,5*minute))return reply(429)
  const code=String(crypto.getRandomValues(new Uint32Array(1))[0]%100000000).padStart(8,'0')
  await set(e,'otp',await hash(e.ADMIN_KEY+code),Date.now()+5*minute)
  await send(e,'Maariteal CRM · Login code '+code+' · 5 min')
  return reply(200,{verify:true})
 }
 if(!/^\d{8}$/.test(d.code)||!await sql(e,"DELETE FROM state WHERE k='otp' AND v=? AND until>? RETURNING k",await hash(e.ADMIN_KEY+d.code),Date.now()).first())return reply(401)
 const token=random()
 await set(e,'session',await hash(e.ADMIN_KEY+token),Date.now()+15*minute)
 return reply(200,{token})
}
const yearAfter=ms=>{const t=new Date(ms);t.setUTCFullYear(t.getUTCFullYear()+1);return t.getTime()}
export async function clean(e){
 const now=Date.now()
 await e.CRM.batch(['DELETE FROM leads WHERE expiry<=?','DELETE FROM state WHERE until<=?','DELETE FROM limits WHERE until<=?'].map(q=>sql(e,q,now)))
}
async function notify(e,id){
 const row=await sql(e,'UPDATE leads SET tries=tries+1,due=? WHERE id=? AND due<=? AND tries<5 AND expiry>? RETURNING tries',Date.now()+minute,id,Date.now(),Date.now()).first()
 if(!row)return
 let status='Sent'
 try{await send(e,'Maariteal · درخواست جدید ثبت شد\nhttps://maariteal-inbox.mariamtalebinia.workers.dev/')}
 catch{if(row.tries<5)return;status='Failed'}
 await sql(e,"UPDATE leads SET due=NULL,record=json_set(record,'$.notification',?) WHERE id=?",status,id).run()
}
export default {
 async scheduled(_,e){
  await init(e);await clean(e)
  if(e.BOT_TOKEN)for(const {id} of (await sql(e,'SELECT id FROM leads WHERE due<=? AND tries<5 LIMIT 8',Date.now()).all()).results)await notify(e,id)
 },
 async fetch(r,e,ctx){
  try{
   const u=new URL(r.url),now=Date.now()
   if(u.hostname!=='maariteal-inbox.mariamtalebinia.workers.dev')return reply(404)
   if(u.pathname==='/privacy')return new Response(`Maariteal | Project enquiry privacy

Maryam Talebi Nia, Belgium · info@maariteal.com

I use your name, email and project details to answer your request and take steps towards a possible contract. Name, email, service and brief are required for an online enquiry. Timing is optional. Please leave sensitive information out. You can also email me directly.

I use private notes, estimates and follow-up dates to manage enquiries and short-lived pseudonymous rate limits to prevent abuse, based on legitimate interests. With your permission, I attach campaign, source, landing page and last portfolio view to your enquiry. Declining does not affect submission. Change preferences on Contact or email me to withdraw consent for stored attribution.

Cloudflare hosts the form backend and EU-restricted D1 database. Network processing may occur outside the EU. Telegram carries a generic alert and admin login codes without your contact details or brief.

Enquiries expire 12 months after the last recorded interaction. Cleanup runs hourly. Provider recovery copies may persist temporarily. Email and booking services are separate.

Contact me for access, correction, erasure, restriction, portability or objection. You may lodge a complaint with the Belgian Data Protection Authority (dataprotectionauthority.be).`,{headers:{'Content-Type':'text/plain;charset=utf-8','X-Robots-Tag':'noindex'}})
   if(u.pathname==='/'&&r.method==='GET')return page(stages)
   if(!e.CRM||!e.ADMIN_KEY||e.ADMIN_KEY.length<32||!e.BOT_TOKEN)return reply(503)
   const incoming=u.pathname==='/contact'
   if(incoming){
    if(r.method!=='POST'||r.headers.get('Origin')!==site)return reply(403)
   }else if(!['/admin','/login','/lock'].includes(u.pathname))return reply(404)
   if(r.method==='POST'&&(!/^text\/plain(;|$)/i.test(r.headers.get('Content-Type')||'')||!r.headers.has('Content-Length')||Number(r.headers.get('Content-Length'))>16000))return reply(413)
   let d
   try{d=r.method==='POST'?await r.json():{}}catch{return reply(400)}
   if(u.pathname==='/login'&&r.method==='POST'){
    if(!await authorized(r,e.ADMIN_KEY))return reply(401)
    await init(e)
    return await login(r,e,d)
   }
   if(!incoming){
    const token=r.headers.get('Authorization')?.match(/^Bearer ([a-f0-9-]{72})$/)?.[1]
    if(!token||await get(e,'session')!==await hash(e.ADMIN_KEY+token))return reply(401)
    if(u.pathname==='/lock'){await set(e,'session','',0);return reply(200)}
    if(r.method==='GET')return reply(200,(await sql(e,'SELECT record FROM leads WHERE expiry>? ORDER BY rowid DESC',now).all()).results.map(x=>JSON.parse(x.record)))
   }
   if(r.method!=='POST'||typeof d?.id!=='string'||!/^[a-f0-9-]{36}$/.test(d.id))return reply(400)
   if(incoming){
    if(e.CONTACT_ENABLED!=='yes'||!await get(e,'owner'))return reply(503)
    if(!Array.isArray(d.fields)||d.fields.length!==5||d.fields.some((x,i)=>typeof x!=='string'||(!x.trim()&&i<4)||x.length>[80,160,100,800,90][i])||!/^\S+@[^\s@]+\.[^\s@]+$/.test(d.fields[1]))return reply(400)
    const ip=await hash(e.ADMIN_KEY+Math.floor(now/3600000)+'|'+r.headers.get('CF-Connecting-IP'))
    if(await limited(e,ip,5,3600000)||await limited(e,'total',60,3600000))return reply(429)
    const record={id:d.id,time:now,attribution:attribution(d.attribution),crm:{project:d.fields[2],last:new Date(now).toISOString().slice(0,10)},fields:d.fields,stage:'New',notes:'',notification:'Pending'}
    const saved=await sql(e,'INSERT OR IGNORE INTO leads VALUES(?,?,?,0,?) RETURNING id',d.id,JSON.stringify(record),yearAfter(now),now).first()
    if(saved)ctx.waitUntil(notify(e,d.id))
   }else if(d.remove)await sql(e,'DELETE FROM leads WHERE id=?',d.id).run()
   else{
    if(!validCRM(d.crm)||!stages.includes(d.stage)||typeof d.notes!=='string'||d.notes.length>2000)return reply(400)
    const old=await sql(e,'SELECT record FROM leads WHERE id=? AND expiry>?',d.id,now).first()
    if(!old)return reply(404)
    const record=JSON.parse(old.record),crm={...record.crm,...d.crm}
    if(!['Won','Lost'].includes(d.stage))crm.reason=''
    const last=Date.parse(crm.last)
    if(last>now)return reply(400)
    const expiry=yearAfter(last>record.time?last:record.time)
    await sql(e,"UPDATE leads SET record=json_set(record,'$.crm',json(?),'$.stage',?,'$.notes',?),expiry=? WHERE id=?",JSON.stringify(crm),d.stage,d.notes,expiry,d.id).run()
   }
   return reply(200,{saved:true})
  }catch{return reply(503)}
 }
}
