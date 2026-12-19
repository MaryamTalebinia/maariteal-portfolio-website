import assert from 'node:assert/strict'
import api,{Inbox} from './worker.mjs'
const db=new Map(),storage={
 get:k=>db.get(k),put:(k,v)=>typeof k==='string'?db.set(k,v):Object.entries(k).forEach(([a,b])=>db.set(a,b)),
 list:({prefix})=>new Map([...db].filter(([k])=>k.startsWith(prefix))),
 delete:k=>[k].flat().forEach(x=>db.delete(x)),getAlarm:()=>null,setAlarm:()=>{}
}
const env={ADMIN_KEY:crypto.randomUUID(),CHAT_ID:'123',BOT_TOKEN:'mock'}
const box=new Inbox({storage,blockConcurrencyWhile:f=>f()},env)
env.CRM={getByName:()=>({fetch:(a,b)=>box.fetch(new Request(a,b))})}
const call=(path,data,auth=false)=>{
 const body=JSON.stringify(data),headers={Origin:'https://maariteal.com'}
 if(auth)headers.Authorization='Bearer '+env.ADMIN_KEY
 if(body)headers['Content-Length']=String(Buffer.byteLength(body))
 return api.fetch(new Request('https://example.org/'+path,{method:body?'POST':'GET',headers,body}),env)
}
const id=crypto.randomUUID(),d={id,attribution:{source:'linkedin',medium:'social',campaign:'test',landing:'/paaye/',viewed:'/paaye/',secret:'ignored'},fields:['Test','test@example.org','Design','private brief','']}
assert.equal((await call('admin')).status,401)
assert.equal((await call('contact',{id})).status,400)
for(let i=0;i<2;i++)assert.equal((await call('contact',d)).status,200)
const list=async()=>await (await call('admin',undefined,true)).json()
assert.equal((await list()).length,1)
let ok=false,payload
globalThis.fetch=async(_,o)=>{payload=o.body;return Response.json({ok})}
await box.alarm()
assert(!payload.includes('private brief'))
assert.equal((await list())[0].notification,'Pending')
ok=true
await box.alarm()
assert.equal((await list())[0].notification,'Sent')
const first=(await list())[0]
assert.equal(first.crm.project,'Design')
assert.equal(first.attribution.source,'linkedin')
assert(!first.attribution.secret)
const crm={last:'2026-12-20',next:'2026-12-24',country:'Belgium',industry:'Retail',project:'Identity',value:'4500',reason:'Fit'}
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
