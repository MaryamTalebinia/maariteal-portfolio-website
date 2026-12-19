import {page} from './panel.mjs'
const site='https://maariteal.com'
const stages=['New','Contacted','Proposal','Won','Lost']
const reply=(status,data={})=>Response.json(data,{status,headers:{'Cache-Control':'no-store','Access-Control-Allow-Origin':site}})
const digest=async s=>new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))
async function authorized(r,key){
  const a=await digest(r.headers.get('Authorization')||''), b=await digest('Bearer '+key)
  return a.reduce((v,n,i)=>v|(n^b[i]),0)===0
}
export default {
 async fetch(r,e){
  const u=new URL(r.url)
  if(u.pathname==='/'&&r.method==='GET') return page(stages)
  if(!e.ADMIN_KEY || e.ADMIN_KEY.length<32 || !e.BOT_TOKEN || !/^[1-9]\d+$/.test(e.CHAT_ID)) return reply(503)
  const incoming=u.pathname==='/contact'
  if(incoming){
    if(r.method!=='POST'||r.headers.get('Origin')!==site) return reply(403)
  } else if(u.pathname!=='/admin'||!await authorized(r,e.ADMIN_KEY)) return reply(401)
  const box=e.CRM.getByName('private')
  if(!incoming && r.method==='GET') return box.fetch(r)
  if(r.method!=='POST'||!/^text\/plain(;|$)/i.test(r.headers.get('Content-Type')||''))return reply(415)
  if(!r.headers.has('Content-Length')||Number(r.headers.get('Content-Length'))>16000)return reply(413)
  let d
  try {d=await r.json()}catch{return reply(400)}
  if(!/^[a-f0-9-]{36}$/.test(d?.id))return reply(400)
  if(incoming){
    if(!Array.isArray(d.fields)||d.fields.length!==5||d.fields.some((x,i)=>typeof x!=='string'||(!x.trim()&&i<4)||x.length>[80,160,100,800,90][i])||!/^\S+@[^\s@]+\.[^\s@]+$/.test(d.fields[1]))return reply(400)
    const hash=await digest(e.ADMIN_KEY+Math.floor(Date.now()/3600000)+'|'+r.headers.get('CF-Connecting-IP'))
    d={id:d.id,fields:d.fields,ip:hash.slice(0,12).join('-'),origin:u.origin}
  }else if(!d.remove && (!stages.includes(d.stage)||typeof d.notes!=='string'||d.notes.length>2000))return reply(400)
  return box.fetch(u.href,{method:'POST',body:JSON.stringify(d)})
 }
}
export class Inbox {
 constructor(ctx,env){this.s=ctx.storage;this.env=env;this.ctx=ctx}
 async fetch(r){
  const s=this.s
  if(r.method==='GET')return reply(200,[...(await s.list({prefix:'lead:'})).values()].sort((a,b)=>b.time-a.time))
  const d=await r.json(), k='lead:'+d.id
  return this.ctx.blockConcurrencyWhile(async()=>{
   const old=await s.get(k)
   if(new URL(r.url).pathname==='/admin'){
    if(!old)return reply(404)
    if(d.remove)await s.delete([k,'notify:'+d.id])
    else await s.put(k,{...old,stage:d.stage,notes:d.notes})
   }else if(!old){
    const hour=Math.floor(Date.now()/3600000)
    let rate=await s.get('rate')
    if(rate?.hour!==hour)rate={hour,total:0}
    if(rate.total>=60||rate[d.ip]>=5)return reply(429)
    rate.total++
    rate[d.ip]=(rate[d.ip]||0)+1
    if(await s.getAlarm()===null)await s.setAlarm(Date.now()+1000)
    await s.put({rate,[k]:{id:d.id,time:Date.now(),fields:d.fields,stage:'New',notes:'',notification:'Pending'},['notify:'+d.id]:{origin:d.origin,attempt:0}})
   }
   return reply(200,{saved:true})
  })
 }
 async alarm(){
  const s=this.s
  const queue=await s.list({prefix:'notify:',limit:5})
  if(!queue.size)return
  await s.setAlarm(Date.now()+60000)
  for(const [key,item] of queue){
   let ok=false
   try{
    const res=await fetch('https://api.telegram.org/bot'+this.env.BOT_TOKEN+'/sendMessage',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({chat_id:this.env.CHAT_ID,text:'Maariteal · درخواست جدید ثبت شد\n'+item.origin+'/',link_preview_options:{is_disabled:true}}),signal:AbortSignal.timeout(6000)})
    ok=res.ok&&(await res.json()).ok===true
   }catch{}
   await this.ctx.blockConcurrencyWhile(async()=>{
    const k='lead:'+key.slice(7),lead=await s.get(k)
    if(lead&&!ok&&++item.attempt<5)return s.put(key,item)
    if(lead)await s.put(k,{...lead,notification:ok?'Sent':'Failed'})
    await s.delete(key)
   })
  }
 }
}
