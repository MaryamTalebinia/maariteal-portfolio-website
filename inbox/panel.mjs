function app(stages){
 const $=s=>document.querySelector(s)
 let key='',view='Overview'
 const node=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n}
 async function request(data){
  const res=await fetch('/admin',{method:data?'POST':'GET',headers:{Authorization:'Bearer '+key},body:data?JSON.stringify(data):undefined})
  if(!res.ok)throw Error((await res.json()).error||(res.status===401?'Check your access key.':'Request failed. Please retry.'))
  return res.json()
 }
 function render(s){
  const root=$('main')
  root.replaceChildren()
  const eur=v=>new Intl.NumberFormat('en-BE',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(v)
  const money=rows=>rows.length&&!rows.some(x=>x.amount!=null)?'—':eur(rows.reduce((a,x)=>a+(x.amount||0),0))
  const due=s.rows.filter(x=>x.due&&x.due<=s.today)
  const goal=s.rows.filter(x=>x.qualified&&x.first>='2026-12-20'&&x.first<='2027-01-18').length
  const head=node('div','')
  head.className='headline'
  head.append(node('small','20 DEC 2026 – 18 JAN 2027   /   QUALIFIED ENQUIRIES'),node('h2',goal+' of 5'),node('div',''))
  const progress=node('progress','');progress.max=5;progress.value=goal;head.append(progress)
  root.append(head)
  const weekly=node('article','')
  const shift=days=>new Date(Date.parse(s.today)-days*86400000).toISOString().slice(0,10)
  const offset=(new Date(s.today).getUTCDay()+6)%7+4
  const from=shift(offset+6),to=shift(offset)
  const cohort=s.rows.filter(x=>x.first>=from&&x.first<=to)
  weekly.append(node('small','WEEKLY MARKETING REVIEW'),node('h2','Acquisition & enquiries'),node('p',from+' – '+to+' · CRM creation dates'))
  weekly.append(node('strong',cohort.length+' enquiries · '+cohort.filter(x=>x.qualified).length+' qualified'),node('p','Current status of enquiries received during the reporting week.'))
  for(const [name,url] of [
   ['Weekly report ↗','https://chatgpt.com/space/page_82b9fa0cbd508191a2f08dfd4efe8508'],
   ['GA4 ↗','https://analytics.google.com/analytics/web/#/a375244032p513240237'],
   ['Search Console ↗','https://search.google.com/search-console/performance/search-analytics?resource_id=sc-domain%3Amaariteal.com&start_date='+from+'&end_date='+to]
  ]){
   const link=node('a',name);link.href=url;link.target='_blank';link.rel='noopener noreferrer';weekly.append(link,document.createTextNode('   '))
  }
  weekly.append(node('p','Open the weekly report for traffic, search visibility and next actions. Google reports require separate sign-in.'))
  root.append(weekly)
  const sel=node('select','')
  sel.setAttribute('aria-label','Enquiry period')
  for(const [name,value] of [['All enquiries',''],['Last 30 days','30'],['Last 7 days','7'],['Campaign period','goal']])sel.add(new Option(name,value))
  const results=node('div','')
  root.append(sel,results)
  function show(){
   const start=sel.value==='goal'?'2026-12-20':sel.value?new Date(Date.parse(s.today)-(+sel.value-1)*86400000).toISOString().slice(0,10):''
   const rows=s.rows.filter(x=>x.first>=start&&(sel.value!=='goal'||x.first<='2027-01-18'))
   const open=rows.filter(x=>!x.closed),won=rows.filter(x=>x.stage==='Won'),lost=rows.filter(x=>x.stage==='Lost')
   const grid=node('section','')
   for(const [k,v] of [['Enquiries',rows.length],['Qualified',rows.filter(x=>x.qualified).length],['Open deals',open.length],['Open value',money(open)],['Won value',money(won)],['Win rate',won.length+lost.length?Math.round(100*won.length/(won.length+lost.length))+'%':'—']]){
    const card=node('article','');card.append(node('small',k),node('strong',v));grid.append(card)
   }
   results.replaceChildren(grid,node('small',won.length+' won · '+lost.length+' lost · '+rows.filter(x=>x.amount==null).length+' missing amounts. Win rate uses closed deals. Values use recorded amounts, not payments.'))
   const table=node('table','')
   const add=(arr,tag)=>{const tr=node('tr','');for(const v of arr)tr.append(node(tag,v));table.append(tr)}
   add(['Source','Leads','Qualified','Won','Won value'],'th')
   for(const source of [...new Set(rows.map(r=>r.source))]){
    const group=rows.filter(x=>x.source===source),wins=group.filter(x=>x.stage==='Won')
    add([source,group.length,group.filter(x=>x.qualified).length,wins.length,money(wins)],'td')
   }
   results.append(node('h2','Channel performance'))
   const wrap=node('div','');wrap.style.overflowX='auto';wrap.append(table)
   results.append(rows.length?wrap:node('p','No genuine enquiries in this period.'))
  }
  sel.onchange=show;show()
  const nav=node('nav',''),list=node('div',''),overview=node('div',''),pipeline=node('div',''),analytics=node('div','')
  overview.append(head,sel,results)
  analytics.append(weekly)
  const breakdown=node('div','');analytics.append(breakdown)
  const search=node('input','');search.placeholder='Search brand or project';search.type='search'
  const title=node('h2',''),cards=node('div','')
  list.append(title,search,cards)
  const screens={Overview:overview,Leads:list,Pipeline:pipeline,Analytics:analytics,'Follow-ups':list}
  root.replaceChildren(nav,overview,pipeline,analytics,list)
  const indexed=[]
  function filter(){
   for(const [card,r] of indexed)card.hidden=(view==='Follow-ups'&&!r.due)||!r.name.toLowerCase().includes(search.value.toLowerCase())
  }
  search.oninput=filter
  function select(v){
   view=v
   if(v==='Analytics')breakdown.append(sel,results);else overview.append(sel,results)
   for(const el of new Set(Object.values(screens)))el.hidden=el!==screens[v]
   for(const b of nav.children)b.setAttribute('aria-pressed',String(b.textContent===v))
   title.textContent=v==='Follow-ups'?due.length+' due · open deals by date':'Enquiries · '+s.rows.length
   filter()
  }
  for(const v of Object.keys(screens)){
   const b=node('button',v);b.onclick=()=>select(v);nav.append(b)
  }
  const jump=node('button',due.length+' due • Review follow-ups →')
  jump.onclick=()=>select('Follow-ups');overview.prepend(jump)
  const groups=new Map()
  for(const stage of [...new Set(s.rows.flatMap(r=>[...r.options.map(x=>x.name),r.stage]))]){
   const group=node('article',''),items=s.rows.filter(r=>r.stage===stage)
   group.append(node('small',stage+' · '+items.length),node('strong',money(items)))
   groups.set(stage,group);pipeline.append(group)
  }
  if(!s.rows.length)pipeline.append(node('p','No deals to display.'))
  function plain(html){
   return String(html||'').replace(/<br\s*\/?>|<\/p>/gi,'\n').replace(/<[^>]*>/g,'').replace(/&nbsp;/gi,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&').trim()
  }
  for(const r of s.rows){
   const card=node('details',''),summary=node('summary','')
   const go=node('button',r.name)
   go.onclick=()=>{search.value='';select('Leads');card.open=true;card.scrollIntoView({block:'start'})}
   groups.get(r.stage).append(go)
   const dateLabel=r.closed?r.stage:r.due<s.today?'Overdue · '+r.due:r.due===s.today?'Today':r.due
   summary.append(node('small',dateLabel),node('strong',r.name),node('small',r.stage+' · '+r.source+' · '+(r.amount==null?'No estimate':eur(r.amount))))
   const form=node('article',''),history=node('div',''),feedback=node('p','')
   card.append(summary,form,node('p','First contact '+(r.first||'—')+' · Brevo update '+(r.last||'—')))
   const more=node('button','Load older notes')
   let offset=0,loaded=false
   async function loadNotes(reset){
    if(reset){offset=0;history.replaceChildren();form.textContent='Loading enquiry…'}
    more.disabled=true
    try{
     const data=await request({action:'history',id:r.id,offset})
     if(!offset){
      form.replaceChildren(node('small','ORIGINAL ENQUIRY'))
      const fields=[...data.form.matchAll(/<(?:b|strong)\b[^>]*>([^<]+)<\/(?:b|strong)>\s*([\s\S]*?)(?=<\/p>|<(?:b|strong)\b|$)/gi)]
      if(!fields.length)form.append(node('p',plain(data.form)||'No form note linked.'))
      for(const [,label,raw] of fields){
       const value=plain(raw)
       form.append(node('small',label==='Budget'?'Client budget · as submitted':label),node('p',value))
       if(label==='Email'&&/^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(value)){
        const reply=node('a','Reply by email ↗');reply.href='mailto:'+value+'?subject='+encodeURIComponent('Re: '+r.name);form.append(reply)
       }
       if(label==='Website'&&/^https?:\/\/[^\s]+$/i.test(value)){
        const visit=node('a','Visit website ↗');visit.href=value;visit.target='_blank';visit.rel='noreferrer noopener';form.append(visit)
       }
      }
     }
     for(const n of data.notes)history.append(node('small',n.at?new Date(n.at).toLocaleString('en-GB',{timeZone:'Europe/Brussels'}):''),node('p',plain(n.text)))
     if(!offset&&!data.notes.length)history.append(node('p',data.unavailable?'Additional history unavailable. Check Brevo.':'No additional notes.'))
     offset+=50;more.hidden=!data.more;loaded=true
    }catch(err){if(!offset)form.textContent=err.message;more.hidden=false;more.textContent='Retry notes'}
    finally{more.disabled=false}
   }
   card.ontoggle=()=>{if(card.open&&!loaded)loadNotes(true)}
   more.onclick=()=>loadNotes(false)
   const grid=node('section','')
   function field(label,type,value,choices){
    const l=node('label',label),input=node(choices?'select':'input','')
    if(choices)for(const item of choices)input.add(new Option(item.name||item,item.id||item))
    else{input.type=type;input.maxLength=300}
    if(type==='number'){input.min='0';input.step='0.01'}
    if(type==='checkbox')input.checked=!!value
    else input.value=value??''
    l.append(input);grid.append(l);return input
   }
   const stage=field('Brevo stage','',r.stageId,r.options),amount=field('Deal estimate · EUR','number',r.amount)
   stage.disabled=!r.pipeline
   const source=field('Source','',r.source,s.channels),qualified=field('Qualified','checkbox',r.qualified)
   const date=field('Next follow-up','date',r.manual)
   function stageChange(){
    const name=stage.selectedOptions[0]?.text
    date.disabled=['Won','Lost'].includes(name);qualified.disabled=name==='Won'
   }
   stage.onchange=stageChange;stageChange()
   const profile={}
   for(const [key,label,type,choices] of [['country','Country'],['industry','Industry'],['interaction','Last interaction','date'],['quote','Private quote','number'],['currency','Quote currency','',['EUR','USD','CHF','GBP','AED','SAR','CAD','AUD','KWD']],['reason','Won / lost reason']]){
    profile[key]=field(label,type||'text',r.profile[key]||(key==='currency'?'EUR':''),choices)
   }
   const save=node('button','Save changes'),link=node('a','Open in Brevo ↗')
   link.href='https://app.brevo.com/crm/deals/detail/'+encodeURIComponent(r.id);link.target='_blank';link.rel='noopener noreferrer'
   save.onclick=async()=>{
    for(const input of grid.querySelectorAll('input'))if(!input.reportValidity())return
    save.disabled=true
    try{
     await request({action:'follow',id:r.id,next:date.disabled?'':date.value,source:source.value,qualified:qualified.checked,amount:amount.value===''?null:Number(amount.value),stageId:stage.value||r.stageId,version:r.version,profile:Object.fromEntries(Object.entries(profile).map(([k,v])=>[k,v.value]))})
     await refresh()
    }catch(err){feedback.textContent=err.message;save.disabled=false}
   }
   const kind=node('select',''),entry=node('textarea',''),log=node('button','Add to Brevo'),notice=node('p','')
   for(const k of ['Private note','Email','Call','Meeting'])kind.add(new Option(k,k))
   entry.placeholder='Record a conversation or private note. Nothing is sent to the client.';entry.maxLength=3000
   log.onclick=async()=>{
    if(!entry.value.trim())return
    log.disabled=true
    try{await request({action:'log',id:r.id,kind:kind.value,text:entry.value});entry.value='';notice.textContent='Saved to Brevo.';await loadNotes(true)}
    catch{notice.textContent='Save unconfirmed. Check history before retrying.'}
    finally{log.disabled=false}
   }
   card.append(node('h2','Project details'),grid,node('p','Stage and EUR estimate sync to Brevo. Other fields stay in this dashboard. Quotes are never converted automatically. Leave follow-up blank for automatic dates.'),save,link,feedback,node('h2','Activity'),node('p','Brevo notes and manually logged conversations. Visible to users with deal access.'),kind,entry,log,notice,history,more)
   cards.append(card);indexed.push([card,r])
  }
  select(view)
  root.append(node('small',s.excluded+' sample or test records excluded · CRM dates reflect deal creation and updates.'))
 }
 async function refresh(){
  $('#status').textContent='Loading…'
  try{
   const state=await request()
   if(state.unavailable)$('main').replaceChildren();else render(state)
   $('#login').hidden=true
   $('#controls').hidden=false
   $('#status').textContent=state.unavailable?'Brevo data unavailable. Refresh to retry.':state.partial?'Partial results · latest 500 deals':state.enabled?'Brevo · '+state.today+' · Brussels':'Run the synthetic test before enabling enquiries.'
  }catch(err){$('#status').textContent=err.message}
 }
 $('#test').onclick=async()=>{
  $('#test').disabled=true
  try{
   const data=await request({action:'test'})
   $('#status').textContent='Check Brevo for '+data.label+' and confirm the Telegram alert before enabling.'
   $('#enable').hidden=false
  }catch(err){$('#status').textContent=err.message}
  finally{$('#test').disabled=false}
 }
 $('#enable').onclick=async()=>{
  try{await request({action:'enable'});await refresh()}catch(err){$('#status').textContent=err.message}
 }
 $('#login').onsubmit=async e=>{
  e.preventDefault()
  const form=$('#login'),button=form.querySelector('button')
  button.disabled=true
  try{
   const res=await fetch('/login',{method:'POST',headers:{Authorization:'Bearer '+$('#secret').value},body:JSON.stringify({code:$('#code').value.trim()})})
   if(!res.ok)throw Error(res.status===429?'Try again in five minutes.':res.status===503?'Check worker settings and Telegram.':'Check your key or login code.')
   const data=await res.json()
   if(data.pair){$('#status').textContent='Send this exact line to @maaritealcrmbot in a private chat, then click Sign in again.\n'+data.pair;return}
   if(data.verify){$('#status').textContent='Enter the 8-digit code from Telegram within five minutes.';$('#code').hidden=false;$('#code').focus();return}
   form.reset();key=data.token
   setTimeout(()=>location.reload(),15*60*1000)
   await refresh()
  }catch(err){$('#status').textContent=err.message}
  finally{button.disabled=false}
 }
 $('#refresh').onclick=refresh
 $('#lock').onclick=()=>{fetch('/lock',{method:'POST',headers:{Authorization:'Bearer '+key},body:'{}',keepalive:true});location.reload()}
}
export function page(stages){
 const nonce=crypto.randomUUID()
 return new Response(`<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Maariteal · Dashboard</title>
<style>section{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;margin-top:16px}section input{display:block;width:100%}body{margin:6vh auto;padding:0 5%;max-width:940px;font:16px/1.5 system-ui;background:#f7f6f2;color:#232323}article{padding:24px;background:white;margin:20px 0;overflow-wrap:anywhere;border-radius:16px}p{white-space:pre-wrap}h2{margin-bottom:0}small{color:#67594b}input,textarea,button,select{padding:12px;border:1px solid #ccc;border-radius:8px;font:inherit;max-width:100%;box-sizing:border-box}textarea{width:100%;display:block;margin:14px 0}button{background:#242424;color:white;cursor:pointer;margin-right:8px}button+button{background:transparent;color:#333}b{color:#e64b10}[hidden]{display:none!important}.headline{background:#191a1c;color:white;border-radius:20px;padding:24px;margin:12px 0 20px}.headline small{color:#fff}.headline h2{font-size:38px;margin:6px 0}progress{width:100%;accent-color:#ff6425}section{grid-template-columns:repeat(3,minmax(0,1fr));margin-bottom:10px}article{margin:0;padding:16px}article strong{display:block;font-size:clamp(18px,3vw,30px);letter-spacing:-.04em}table{width:100%;border-collapse:collapse}th,td{text-align:right;padding:10px;border-bottom:1px solid #ddd}th:first-child,td:first-child{text-align:left}details{padding:14px;background:white;border-radius:12px;margin:10px 0}summary{cursor:pointer;overflow-wrap:anywhere}summary span{margin-left:15px;font-weight:600}label{display:block;margin:10px 0}a{color:inherit}article a{display:inline-block;margin:4px 14px 4px 0}button{margin-block:5px}h1{font-size:clamp(23px,5vw,36px);letter-spacing:-.05em}@media(max-width:580px){section{grid-template-columns:repeat(2,minmax(0,1fr))}summary span{display:block;margin-left:0}}:root{color-scheme:dark;--accent:#ff7638}body{background:#18191a;color:#f6f5ee;max-width:1080px;font-family:Arial,sans-serif;margin:4vh auto 12vh}h1{font-size:clamp(34px,6vw,76px);letter-spacing:-.065em;margin:28px 0}h2{letter-spacing:-.04em;margin:24px 0 16px}article,details,.headline{background:#242526;border-radius:12px;padding:20px;margin:12px 0}details article{background:#191a1b;display:grid;grid-template-columns:1fr 2fr;gap:12px}details article>*{margin:0;overflow-wrap:anywhere;min-width:0}details article a,details article small:first-child{grid-column:1/-1}small,label,#status{color:#c3c2bd;font-size:14px}a,b,.headline small,details article small:first-child{color:var(--accent)}a{display:inline-block;margin:10px 8px}input,textarea,select{background:#18191a;border-color:#575754;color:#faf8f1;font-size:16px;min-width:0}label>*{display:block;width:100%;margin-top:7px}input[type=checkbox]{width:24px;height:24px;accent-color:var(--accent)}button,button+button{background:var(--accent);color:#171717;font-weight:600}nav{display:flex;flex-wrap:wrap;border-block:1px solid #494949;padding:8px 0;margin:20px 0}nav button,nav button+button,article button,article button+button{background:transparent;color:#f7f6ef;margin:0;text-align:left}nav button[aria-pressed=true],button:hover{background:#ff7638;color:#151515}summary strong{display:block;font-size:23px;letter-spacing:-.035em;margin:6px 0}details[open] summary strong{color:var(--accent)}td,th{border-color:#494949}section{gap:14px}label{min-width:0}progress{accent-color:var(--accent)}p{overflow-wrap:anywhere}button:disabled{opacity:.6}textarea{min-height:110px}@media(max-width:650px){details section,details article{grid-template-columns:1fr}details article{gap:6px}details article p{margin-bottom:10px}nav button{padding:9px;font-size:14px}article,details{padding:14px}}
</style>
<h1>Maariteal<b>.</b> Dashboard</h1><form id=login><input id=secret type=password required placeholder="Private access key" autocomplete=current-password> <input id=code hidden inputmode=numeric autocomplete=one-time-code placeholder="Telegram code"> <button>Sign in</button></form>
<div hidden id=controls><details><summary>Integration settings</summary><button id=test>Test email + Telegram</button><button id=enable hidden>Enable enquiries</button></details><button id=refresh>Refresh</button><button id=lock>Lock</button></div><p role=status id=status></p><main></main>
<script nonce="${nonce}">(${app})(${JSON.stringify(stages)})</script>`,{headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store','X-Robots-Tag':'noindex','Content-Security-Policy':"default-src 'none'; script-src 'nonce-"+nonce+"'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; form-action 'none'"}})
}
