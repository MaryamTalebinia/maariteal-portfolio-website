import assert from 'node:assert/strict'
import api from './worker.mjs'
import {DatabaseSync} from 'node:sqlite'
const db=new DatabaseSync(':memory:')
const env={ADMIN_KEY:crypto.randomUUID(),BOT_TOKEN:'mock',CONTACT_ENABLED:'yes',CRM:{
 prepare(q){
 const s=()=>db.prepare(q)
 let a=[]
 return {bind(...args){a=args;return this},first:()=>s().get(...a),run:()=>s().run(...a),all:()=>({results:s().all(...a)})}
 },batch:items=>items.map(s=>s.run())
}}
let token=env.ADMIN_KEY,wait,payload,pair,ok=true
globalThis.fetch=async(url,o)=>{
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
const id=crypto.randomUUID(),d={id,attribution:{source:'linkedin',medium:'social',campaign:'test',landing:'/paaye/',viewed:'/paaye/',secret:'ignored'},fields:['Test','test@maariteal-inbox.mariamtalebinia.workers.dev','Design','private brief','']}
assert.equal((await call('admin',undefined,true)).status,401)
pair=(await (await call('login',{},true)).json()).pair
assert(pair)
assert((await (await call('login',{},true)).json()).verify)
const code=payload.text.match(/\d{8}/)[0]
const session=(await (await call('login',{code},true)).json()).token
assert(session)
assert.equal((await call('login',{code},true)).status,401)
token=session
ok=false
assert.equal((await call('admin')).status,401)
assert.equal((await call('contact',{id})).status,400)
for(let i=0;i<2;i++)assert.equal((await call('contact',d)).status,200)
const list=async()=>await (await call('admin',undefined,true)).json()
assert.equal((await list()).length,1)
await wait
assert(!payload.text.includes('private brief'))
assert.equal((await list())[0].notification,'Pending')
ok=true
db.exec('UPDATE leads SET due=0')
await api.scheduled(null,env)
assert.equal((await list())[0].notification,'Sent')
const first=(await list())[0]
assert.equal(first.crm.project,'Design')
assert.equal(first.attribution.source,'linkedin')
assert(!first.attribution.secret)
const crm={last:new Date().toISOString().slice(0,10),next:'2026-12-24',country:'Belgium',industry:'Retail',project:'Identity',value:'4500',reason:'Fit'}
assert.equal((await call('admin',{id,stage:'Won',notes:'test',crm:{next:'2026-02-31'}},true)).status,400)
await call('admin',{id,stage:'Won',notes:'test',crm},true)
const saved=(await list())[0]
assert.equal(saved.time,first.time)
assert.deepEqual(saved.crm,crm)
assert.deepEqual(saved.attribution,first.attribution)
assert.equal((await list())[0].stage,'Won')
await call('admin',{id,remove:true},true)
assert.equal((await list()).length,0)
console.log('PASS')
await call('contact',d)
await wait
db.exec('UPDATE leads SET expiry=0')
await api.scheduled(null,env)
assert.equal(db.prepare('SELECT count(*) AS n FROM leads').get().n,0)
await call('lock',{},true)
assert.equal((await call('admin',undefined,true)).status,401)
