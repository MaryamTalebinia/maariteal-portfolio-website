import assert from 'node:assert/strict'
import api from './worker.mjs'
import {DatabaseSync} from 'node:sqlite'
const db=new DatabaseSync(':memory:')
const env={ADMIN_KEY:crypto.randomUUID(),BOT_TOKEN:'mock',BREVO_KEY:'test',CRM:{
 prepare(q){
 const s=()=>db.prepare(q)
 let a=[]
 return {bind(...args){a=args;return this},first:()=>s().get(...a),run:()=>s().run(...a),all:()=>({results:s().all(...a)})}
 },batch:items=>items.map(s=>s.run())
}}
let token=env.ADMIN_KEY,wait,payload,pair,ok=true
globalThis.fetch=async(url,o)=>{
 if(url.startsWith('https://api.brevo.com/'))return fakeBrevo(url,o)
 payload=JSON.parse(o.body)
 const result=url.endsWith('getUpdates')?[{message:{text:pair,chat:{type:'private',id:111}}}]:true
 return Response.json({ok,result})
}
const call=(path,data,auth=false)=>{
 const body=JSON.stringify(data),headers={Origin:'https://maariteal.com'}
 if(auth)headers.Authorization='Bearer '+token
 if(body)headers['Content-Length']=String(Buffer.byteLength(body))
 return api.fetch(new Request('https://maariteal-inbox.mariamtalebinia.workers.dev/'+path,{method:body?'POST':'GET',headers,body}),env,{waitUntil:p=>wait=p})
}
const id=crypto.randomUUID(),d={id,attribution:{source:'linkedin',medium:'social',campaign:'test',landing:'/paaye/',viewed:'/paaye/',secret:'ignored'},fields:['Test','test@maariteal-inbox.mariamtalebinia.workers.dev','Brand Identity','private brief','Spring','Test Studio','@teststudio','Test budget']}
assert.equal((await call('admin',undefined,true)).status,401)
pair=(await (await call('login',{},true)).json()).pair
assert(pair)
assert((await (await call('login',{},true)).json()).verify)
const code=payload.text.match(/\d{8}/)[0]
const session=(await (await call('login',{code},true)).json()).token
assert(session)
assert.equal((await call('login',{code},true)).status,401)
token=session
const deals=[],notes=[],mails=[]
let emailOK=true
let fail=false
function fakeBrevo(url,o){
 assert.equal(o.headers['api-key'],'test')
 if(url.endsWith('/smtp/email')){
  mails.push(JSON.parse(o.body))
  return emailOK?Response.json({messageId:'mock'}):Response.json({},{status:503})
 }
 if(o.method==='POST'){
  const target=url.endsWith('/notes')?notes:deals
  if(fail&&target===notes)return Response.json({},{status:403})
  target.push(JSON.parse(o.body))
  return Response.json({id:String(target.length)},{status:201})
 }
 if(o.method==='GET')return Response.json({attributes:{last_updated_date:'2021-01-01',deal_name:deals[0].name}})
 return new Response(null,{status:204})
}
assert.equal((await call('contact',d)).status,503)
assert.equal((await call('admin',{action:'enable'},true)).status,400)
assert((await (await call('admin',{action:'test'},true)).json()).label)
assert.equal((await call('admin',{action:'enable'},true)).status,200)
assert.equal((await call('contact',{id})).status,400)
fail=true
assert.equal((await call('contact',d)).status,503)
fail=false
ok=false
for(let i=0;i<2;i++){assert.equal((await call('contact',d)).status,200);await wait}
assert.equal(deals.length,2)
assert.equal(notes.length,2)
assert.equal(deals[1].name,'Test Studio — Brand Identity')
assert(notes[1].text.includes('Test budget')&&notes[1].text.includes('@teststudio'))
assert(!JSON.stringify(db.prepare('SELECT record FROM leads').all()).includes('Test Studio'))
assert(notes[1].text.includes('private brief'))
assert(notes[1].text.includes('linkedin'))
assert(!notes[1].text.includes('ignored'))
for(const value of [...d.fields,'linkedin'])assert(payload.text.includes(value))
assert.equal(payload.chat_id,'111')
assert.equal(payload.parse_mode,'HTML')
assert.equal(payload.reply_markup.inline_keyboard[0][0].text,'View project ↗')
assert(!payload.text.includes('app.brevo.com'))
assert(payload.text.includes('Brussels'))
assert(!payload.text.includes('ignored'))
const row=()=>db.prepare('SELECT record FROM leads WHERE id=?').get(id).record
assert(!row().includes('private brief'))
assert(!row().includes(d.fields[1]))
assert.equal(JSON.parse(row()).notification,'Pending')
assert.equal(JSON.parse(row()).emailStatus,'Accepted')
assert.equal(mails.length,2)
assert.deepEqual(mails[1].to,[{email:'info@maariteal.com'}])
assert(mails[1].htmlContent.includes('private brief'))
assert(mails[1].htmlContent.includes('/crm/deals/detail/2'))
ok=true
db.exec('UPDATE leads SET due=0 WHERE due IS NOT NULL')
await api.scheduled(null,env)
assert.equal(JSON.parse(row()).notification,'Sent')
assert.equal(payload.reply_markup.inline_keyboard[0][0].url,'https://app.brevo.com/crm/deals/detail/2')
assert(!payload.text.includes(d.fields[1]))
db.exec('UPDATE leads SET expiry=0 WHERE rowid=1')
await api.scheduled(null,env)
assert.equal(db.prepare('SELECT count(*) AS n FROM leads').get().n,1)
assert.equal(mails.length,2)
emailOK=false
const extra=crypto.randomUUID()
await call('contact',{...d,id:extra})
await wait
const extraRecord=()=>JSON.parse(db.prepare('SELECT record FROM leads WHERE id=?').get(extra).record)
assert.equal(extraRecord().notification,'Sent')
assert.equal(extraRecord().emailStatus,'HTTP 503')
const lastTelegram=payload
emailOK=true
db.prepare("UPDATE leads SET record=json_set(record,'$.emailDue',0) WHERE id=?").run(extra)
await api.scheduled(null,env)
assert.equal(extraRecord().emailStatus,'Accepted')
assert.equal(payload,lastTelegram)
await call('lock',{},true)
assert.equal((await call('admin',undefined,true)).status,401)
