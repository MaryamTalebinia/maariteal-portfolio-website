function app(stages){
 const $=s=>document.querySelector(s)
 let key=''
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
  root.append(node('h2','Follow-ups · '+due.length+' due'),node('small','All open deals · Brussels dates · Clear a date to restore automatic timing.'))
  if(!due.length)root.append(node('p','You’re caught up.'))
  for(const r of s.rows){
   const card=node('details',''),summary=node('summary','')
   const dueText=r.closed?r.stage:r.due<s.today?'Overdue · '+r.due:r.due===s.today?'Today':r.due
   summary.append(node(r.due&&r.due<=s.today?'b':'small',dueText),node('span',r.name))
   card.append(summary,node('p',r.stage+' · '+r.source+' · '+(r.amount==null?'Amount unset':eur(r.amount))+'\nFirst contact '+(r.first||'—')+' · Last Brevo update '+(r.last||'—')))
   const date=node('input','');date.type='date';date.value=r.manual||'';date.disabled=r.closed
   const source=node('select','');for(const v of s.channels)source.add(new Option(v,v));source.value=r.source
   const qualified=node('input','');qualified.type='checkbox';qualified.checked=r.qualified;qualified.disabled=r.stage==='Won'
   for(const [label,control] of [['Source ',source],['Qualified ',qualified],['Next follow-up ',date]]){
    const l=node('label',label);l.append(control);if(!r.closed||control!==date)card.append(l)
   }
   const save=node('button','Save'),link=node('a','Open in Brevo ↗')
   link.href='https://app.brevo.com/crm/deals/detail/'+encodeURIComponent(r.id);link.target='_blank';link.rel='noopener noreferrer'
   save.onclick=async()=>{
    save.disabled=true
    try{await request({action:'follow',id:r.id,next:date.value,source:source.value,qualified:qualified.checked});await refresh()}
    catch(err){save.disabled=false;save.textContent='Retry';$('#status').textContent=err.message}
   }
   card.append(save,link);root.append(card)
  }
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
<style>section{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;margin-top:16px}section input{display:block;width:100%}body{margin:6vh auto;padding:0 5%;max-width:940px;font:16px/1.5 system-ui;background:#f7f6f2;color:#232323}article{padding:24px;background:white;margin:20px 0;overflow-wrap:anywhere;border-radius:16px}p{white-space:pre-wrap}h2{margin-bottom:0}small{color:#67594b}input,textarea,button,select{padding:12px;border:1px solid #ccc;border-radius:8px;font:inherit;max-width:100%;box-sizing:border-box}textarea{width:100%;display:block;margin:14px 0}button{background:#242424;color:white;cursor:pointer;margin-right:8px}button+button{background:transparent;color:#333}b{color:#e64b10}[hidden]{display:none!important}.headline{background:#191a1c;color:white;border-radius:20px;padding:24px;margin:12px 0 20px}.headline small{color:#fff}.headline h2{font-size:38px;margin:6px 0}progress{width:100%;accent-color:#ff6425}section{grid-template-columns:repeat(3,minmax(0,1fr));margin-bottom:10px}article{margin:0;padding:16px}article strong{display:block;font-size:clamp(18px,3vw,30px);letter-spacing:-.04em}table{width:100%;border-collapse:collapse}th,td{text-align:right;padding:10px;border-bottom:1px solid #ddd}th:first-child,td:first-child{text-align:left}details{padding:14px;background:white;border-radius:12px;margin:10px 0}summary{cursor:pointer;overflow-wrap:anywhere}summary span{margin-left:15px;font-weight:600}label{display:block;margin:10px 0}a{color:inherit}article a{display:inline-block;margin:4px 14px 4px 0}button{margin-block:5px}h1{font-size:clamp(23px,5vw,36px);letter-spacing:-.05em}@media(max-width:580px){section{grid-template-columns:repeat(2,minmax(0,1fr))}summary span{display:block;margin-left:0}}</style>
<h1>Maariteal<b>.</b> Dashboard</h1><form id=login><input id=secret type=password required placeholder="Private access key" autocomplete=current-password> <input id=code hidden inputmode=numeric autocomplete=one-time-code placeholder="Telegram code"> <button>Sign in</button></form>
<div hidden id=controls><details><summary>Integration settings</summary><button id=test>Test email + Telegram</button><button id=enable hidden>Enable enquiries</button></details><button id=refresh>Refresh</button><button id=lock>Lock</button></div><p role=status id=status></p><main></main>
<script nonce="${nonce}">(${app})(${JSON.stringify(stages)})</script>`,{headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store','X-Robots-Tag':'noindex','Content-Security-Policy':"default-src 'none'; script-src 'nonce-"+nonce+"'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; form-action 'none'"}})
}
