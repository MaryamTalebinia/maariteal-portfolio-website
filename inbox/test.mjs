import assert from 'node:assert/strict'
import api,{remind} from './worker.mjs'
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
const patches=[],deals=[],notes=[],mails=[]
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
 if(o.method==='PATCH'){patches.push(JSON.parse(o.body));return new Response(null,{status:204})}
 if(url.includes('notes?')){
  const dealIds=['1'.repeat(24)]
  assert(url.includes('entity=deals&entityIds='+dealIds[0]))
  return Response.json([{id:'a',dealIds,text:'<p><b>Name</b> Test</p><p><b>Budget</b> $1200</p><p><b>Brief</b> Test</p>'},{id:'b',dealIds,text:'only this deal'},{id:'c',dealIds:['2'.repeat(24)],text:'unrelated'}])
 }
 if(url.endsWith('pipeline/details/all'))return Response.json([{pipeline:'abc',stages:['New','Won','Lost'].map(name=>({name,id:name}))}])
 if(url.includes('deals?'))return Response.json({items:['New','Won','Lost','New'].map((deal_stage,i)=>({id:String(i+1).repeat(24),attributes:{deal_stage,created_at:'2026-12-18T12:00Z',deal_name:i===3?'TEST · Website · synthetic':'Sample'}}))})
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
const dashboard=async()=>await (await call('admin',undefined,true)).json()
const state=await dashboard()
assert.equal(state.excluded,1)
assert.equal(state.rows.length,3)
assert.deepEqual(state.rows.map(x=>x.due),['2026-12-21','',''])
const count=mails.length
const monday=Date.parse('2026-12-21T08:17:00Z')
await remind(env,monday-86400000)
assert.equal(mails.length,count)
await remind(env,monday)
assert.match(payload.text,/1 follow-up due/)
const once=payload
await remind(env,monday+3600000)
assert.equal(payload,once)
assert.equal(mails.length,count+1)
assert.deepEqual(mails.at(-1).to,[{email:'info@maariteal.com'}])
assert.equal((await call('admin',{action:'follow',id:state.rows[0].id,source:'LinkedIn',qualified:true,next:'2026-12-28'},true)).status,200)
assert.equal((await dashboard()).rows[0].due,'2026-12-28')
await remind(env,monday+86400000)
assert.equal(mails.length,count+1)
const lead=(await dashboard()).rows[0]
const query={action:'history',id:lead.id,offset:0}
assert.equal((await call('admin',query)).status,401)
const history=await (await call('admin',query,true)).json()
assert.match(history.form,/Budget/)
assert.equal(history.notes.length,1)
assert.equal(history.notes[0].text,'only this deal')
const edit={action:'follow',id:lead.id,source:'LinkedIn',qualified:true,next:'',profile:{quote:'1000',currency:'CHF',industry:'Design'},amount:800,stageId:'Won',version:lead.version}
assert.equal((await call('admin',{...edit,amount:-3},true)).status,400)
assert.equal((await call('admin',edit,true)).status,200)
assert.deepEqual(patches,[{attributes:{pipeline:'abc',deal_stage:'Won',amount:800}}])
assert.equal((await call('admin',edit,true)).status,409)
assert.equal((await dashboard()).rows.find(x=>x.id===lead.id).profile.currency,'CHF')
assert.equal((await call('admin',{action:'log',id:lead.id,kind:'Email',text:'<b>test</b>'},true)).status,200)
assert.match(notes.at(-1).text,/&lt;b&gt;/)
assert.deepEqual(notes.at(-1).dealIds,[lead.id])
assert.equal(mails.length,count+1)
const {page}=await import('./panel.mjs')
const html=await page([]).text()
assert(!html.includes(lead.id))
new Function(html.split(/<script[^>]*>/)[1].split('</script>')[0])
await call('lock',{},true)
assert.equal((await call('admin',undefined,true)).status,401)
