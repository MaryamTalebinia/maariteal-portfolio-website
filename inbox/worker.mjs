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
async function brevo(e,path,body,method=body?'POST':'GET'){
 const r=await fetch('https://api.brevo.com/v3/crm/'+path,{method,headers:{'api-key':e.BREVO_KEY,'content-type':'application/json','accept':'application/json'},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(7000),redirect:'manual'})
 if(!r.ok){
  if(method==='DELETE'&&r.status===404)return {}
  throw Error('Brevo '+path.split('/')[0]+' '+r.status)
 }
 return r.status===204?{}:r.json()
}
const safe=x=>x.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('\n','<br>')
async function submit(e,d,test=false){
 const id=d.id,now=Date.now()
 const fingerprint=await hash(e.ADMIN_KEY+JSON.stringify(d.fields))
 const previous=await sql(e,'SELECT record FROM leads WHERE id=?',id).first()
 if(previous&&JSON.parse(previous.record).fingerprint!==fingerprint)return false
 if(previous&&JSON.parse(previous.record).note)return true
 if(!await sql(e,'INSERT INTO limits VALUES(?,1,?) ON CONFLICT(k) DO UPDATE SET until=excluded.until WHERE limits.until<=? RETURNING n','submit:'+id,now+60000,now).first())return false
 try{
  const [name,email,type,brief,timeline,brand='',website='',budget='']=d.fields
  const cleanLabel=value=>value.replace(/[<>\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g,'').trim().replace(/\s+/g,' ')
  const label=test?'TEST · Website · '+id.slice(0,8):(cleanLabel(brand)||'Website '+id.slice(0,8))+' — '+cleanLabel(type)
  const labelHash=await hash(e.ADMIN_KEY+label)
  const record=previous?JSON.parse(previous.record):{time:now,...(test?{label}:{labelHash}),fingerprint,notification:'Pending'}
  if(!record.deal){
   const deal=await brevo(e,'deals',{name:label})
   if(!deal.id)throw Error('Brevo deals missing ID')
   record.deal=deal.id
   await sql(e,'INSERT INTO leads VALUES(?,?,?,0,NULL)',id,JSON.stringify(record),yearAfter(now)).run()
  }
  const fields={Name:name,Email:email,Brand:brand,Website:website,Project:type,Budget:budget,Brief:brief,Timeline:timeline,'First contact':new Date(now).toISOString(),...attribution(d.attribution)}
  const text=Object.entries(fields).filter(([,v])=>v).map(([k,v])=>'<p><b>'+k+'</b> '+safe(v)+'</p>').join('')
  const result=await brevo(e,'notes',{text,dealIds:[record.deal]})
  if(!result.id)throw Error('Brevo notes missing ID')
  record.note=result.id
  record.emailStatus="Pending"
  record.emailDue=Date.now()
  record.emailTries=0
  await sql(e,'UPDATE leads SET record=?,due=? WHERE id=?',JSON.stringify(record),Date.now(),id).run()
  return true
 }finally{await sql(e,'DELETE FROM limits WHERE k=?','submit:'+id).run()}
}
async function expire(e){
 const now=Date.now()
 const rows=await sql(e,'SELECT id,record FROM leads WHERE expiry<=? LIMIT 4',now).all()
 for(const {id,record} of rows.results){
  const m=JSON.parse(record)
  if(!m.deal)continue
  try{
   const current=await brevo(e,'deals/'+encodeURIComponent(m.deal))
   const a=current.attributes,last=Date.parse(a?.last_updated_date)
   if(!Number.isFinite(last)||(m.labelHash?await hash(e.ADMIN_KEY+a.deal_name)!==m.labelHash:a.deal_name!==m.label))throw Error('Review')
   if(yearAfter(last)>now){
    await sql(e,'UPDATE leads SET expiry=? WHERE id=?',yearAfter(last),id).run()
    continue
   }
   if(m.note)await brevo(e,'notes/'+encodeURIComponent(m.note),null,'DELETE')
   await brevo(e,'deals/'+encodeURIComponent(m.deal),null,'DELETE')
   await sql(e,'DELETE FROM leads WHERE id=?',id).run()
  }catch{
   await sql(e,'UPDATE leads SET expiry=? WHERE id=?',now+86400000,id).run()
   await send(e,'Maariteal · Please review retention in Brevo.').catch(()=>{})
  }
 }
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
 await e.CRM.batch(['DELETE FROM state WHERE until<=?','DELETE FROM limits WHERE until<=?'].map(q=>sql(e,q,now)))
}
function preview(record,d){
 const url='https://app.brevo.com/crm/deals/detail/'+encodeURIComponent(record.deal)
 const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Brussels',year:'numeric',month:'short',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(record.time))
 const {year,month,day,hour,minute}=Object.fromEntries(parts.map(p=>[p.type,p.value]))
 const lines=['🟠 <b>New Project Enquiry</b>']
 if(d){
  const clean=s=>(s||'').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/gu,' ').trim()
  const [name,email,type,brief,timeline,brand,website,budget]=d.fields.map(clean)
  lines.push('', '<b>'+safe(brand||type)+'</b>')
  if(brand)lines.push(safe(type))
  lines.push('','👤 '+safe(name),'✉️ '+safe(email))
  const extra=[]
  for(const [key,value] of [['Budget',budget],['Timeline',timeline],['Website / Instagram',website],['Source',attribution(d.attribution).source]]){
   if(value)extra.push('<b>'+key+'</b> · '+safe(value))
  }
  if(extra.length)lines.push('',...extra)
  const chars=Array.from(brief)
  lines.push('','<b>Project brief</b>',safe(chars.slice(0,250).join(''))+(chars.length>250?'…':''))
 }
 lines.push('','🕒 '+day+' '+month+' '+year+' · '+hour+':'+minute+' Brussels')
 return {text:lines.join('\n'),parse_mode:'HTML',link_preview_options:{is_disabled:true},reply_markup:{inline_keyboard:[[{text:'View project ↗',url}]]}}
}
async function notify(e,id,d){
 const row=await sql(e,'UPDATE leads SET tries=tries+1,due=? WHERE id=? AND due<=? AND tries<5 AND expiry>? RETURNING tries,record',Date.now()+minute,id,Date.now(),Date.now()).first()
 if(!row)return
 let status='Sent'
 try{await tg(e,'sendMessage',{chat_id:await get(e,'owner'),...preview(JSON.parse(row.record),d)})}
 catch{if(row.tries<5)return;status='Failed'}
 await sql(e,"UPDATE leads SET due=NULL,record=json_set(record,'$.notification',?) WHERE id=?",status,id).run()
}
async function emailAlert(e,id,d){
 const now=Date.now()
 const row=await sql(e,`UPDATE leads SET record=json_set(record,'$.emailDue',?,'$.emailTries',json_extract(record,'$.emailTries')+1)
  WHERE id=? AND json_extract(record,'$.emailDue')<=? AND json_extract(record,'$.emailTries')<5 AND expiry>? RETURNING record`,now+minute,id,now,now).first()
 if(!row)return
 const m=JSON.parse(row.record)
 const email='info@maariteal.com'
 const message=preview(m,d)
 const url=message.reply_markup.inline_keyboard[0][0].url
 const body={sender:{email,name:'Maariteal CRM'},to:[{email}],subject:'New project enquiry · '+id.slice(0,8),
  htmlContent:'<html><body><p>'+message.text.replaceAll('\n','<br>')+'</p><p><a href="'+url+'">View project in Brevo</a></p></body></html>'}
 let status='Accepted'
 try{
  const res=await fetch('https://api.brevo.com/v3/smtp/email',{method:'POST',headers:{'api-key':e.BREVO_KEY,'content-type':'application/json','accept':'application/json'},body:JSON.stringify(body),redirect:'manual',signal:AbortSignal.timeout(9000)})
  if(!res.ok||!(await res.json()).messageId){
   status='HTTP '+res.status
   throw Error()
  }
 }catch{
  if(status==='Accepted')status='Unconfirmed'
  if(m.emailTries<5){
   await sql(e,"UPDATE leads SET record=json_set(record,'$.emailStatus',?) WHERE id=?",status,id).run()
   return
  }
  status='Failed · '+status
 }
 await sql(e,"UPDATE leads SET record=json_set(record,'$.emailStatus',?,'$.emailDue',NULL) WHERE id=?",status,id).run()
}
async function deliver(e,id,d){
 await Promise.allSettled([notify(e,id,d),emailAlert(e,id,d)])
}
export default {
 async scheduled(_,e){
  await init(e);await clean(e);if(e.BREVO_KEY)await expire(e)
  if(e.BREVO_KEY)for(const {id} of (await sql(e,"SELECT id FROM leads WHERE json_extract(record,'$.emailDue')<=? AND json_extract(record,'$.emailTries')<5 LIMIT 8",Date.now()).all()).results)await emailAlert(e,id)
  if(e.BOT_TOKEN)for(const {id} of (await sql(e,'SELECT id FROM leads WHERE due<=? AND tries<5 LIMIT 8',Date.now()).all()).results)await notify(e,id)
 },
 async fetch(r,e,ctx){
  try{
   const u=new URL(r.url),now=Date.now()
   if(u.hostname!=='maariteal-inbox.mariamtalebinia.workers.dev')return reply(404)
   if(u.pathname==='/privacy')return new Response(`Maariteal | Project enquiry privacy

Maryam Talebi Nia, Belgium · info@maariteal.com

I use your name, email and project details to answer your request and take steps towards a possible contract. Name, email, service and brief are required for an online enquiry. Brand, website or Instagram, estimated budget and timing are optional. Please leave sensitive information out. You can also email me directly.

I use private notes, estimates and follow-up dates to manage enquiries and short-lived pseudonymous rate limits to prevent abuse, based on legitimate interests. With your permission, I attach campaign, source, landing page and last portfolio view to your enquiry. Declining does not affect submission. Change preferences on Contact or email me to withdraw consent for stored attribution.

Brevo stores the enquiry in its CRM. Cloudflare hosts the form and keeps technical delivery references in EU-restricted D1. Network processing may occur outside the EU. Brevo emails my business inbox and Telegram alerts my private bot chat with your name, email, project type, up to 250 characters of your brief, any brand, website, budget and timing supplied, and the traffic source if you consented. Telegram also delivers admin login codes.

Website enquiries are scheduled for deletion after 12 months without deal updates. Renamed or exceptional records require manual review. Provider recovery copies may persist temporarily. Email and booking services are separate.

Contact me for access, correction, erasure, restriction, portability or objection. You may lodge a complaint with the Belgian Data Protection Authority (dataprotectionauthority.be).`,{headers:{'Content-Type':'text/plain;charset=utf-8','X-Robots-Tag':'noindex'}})
   if(u.pathname==='/'&&r.method==='GET')return page(stages)
   if(!e.CRM||!e.ADMIN_KEY||e.ADMIN_KEY.length<32||(!e.BOT_TOKEN&&u.pathname!=='/contact'))return reply(503)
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
    if(r.method==='GET')return reply(200,{enabled:!!await get(e,'ready')})
    if(u.pathname!=='/admin')return reply(405)
    if(d.action==='test'){
     if(!e.BREVO_KEY)return reply(503)
     const id=crypto.randomUUID()
     try{
      const trial={id,fields:['CRM Test','crm-test@example.com','Test','Synthetic test only','']}
      if(!await submit(e,trial,true))return reply(409)
      await deliver(e,id,trial)
      const row=await sql(e,'SELECT record FROM leads WHERE id=?',id).first()
      const m=JSON.parse(row.record)
      if(m.notification!=='Sent')return reply(502,{error:'Telegram delivery not confirmed'})
      await set(e,'tested',id,now+15*minute)
      return reply(200,{label:m.label})
     }catch(err){return reply(502,{error:/^Brevo (deals|notes) ([0-9]{3}|missing ID)$/.test(err.message)?err.message:'Check integration settings'})}
    }
    if(d.action==='enable'&&await get(e,'tested')){
     await set(e,'ready','yes',Number.MAX_SAFE_INTEGER)
     return reply(200,{enabled:true})
    }
    return reply(400)
   }
   if(r.method!=='POST'||typeof d?.id!=='string'||!/^[a-f0-9-]{36}$/.test(d.id))return reply(400)
   if(incoming){
    if(!e.BREVO_KEY||!await get(e,'ready'))return reply(503)
    if(!Array.isArray(d.fields)||![5,8].includes(d.fields.length)||d.fields.some((x,i)=>typeof x!=='string'||(!x.trim()&&i<4)||x.length>[80,160,100,800,90,90,250,100][i])||!/^\S+@[^\s@]+\.[^\s@]+$/.test(d.fields[1]))return reply(400)
    const ip=await hash(e.ADMIN_KEY+Math.floor(now/3600000)+'|'+r.headers.get('CF-Connecting-IP'))
    if(await limited(e,ip,5,3600000)||await limited(e,'total',60,3600000))return reply(429)
    if(!await submit(e,d))return reply(409)
    ctx.waitUntil(deliver(e,d.id,d))
   }
   return reply(200,{saved:true})
  }catch{return reply(503)}
 }
}
