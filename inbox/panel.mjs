function app(stages){
 const $=s=>document.querySelector(s)
 let key=''
 const node=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n}
 async function request(data){
  const res=await fetch('/admin',{method:data?'POST':'GET',headers:{Authorization:'Bearer '+key},body:data?JSON.stringify(data):undefined})
  if(!res.ok)throw Error(res.status===401?'Check your access key.':'Request failed. Please retry.')
  return res.json()
 }
 async function refresh(){
  $('#status').textContent='Loading…'
  try{
   const rows=await request()
   $('#login').hidden=true
   $('#controls').hidden=false
   $('main').replaceChildren()
   $('#status').textContent=rows.length+' enquiries · '+rows.filter(r=>r.stage==='New').length+' new'
   for(const r of rows){
    const card=node('article',''),[name,email,type,brief,timeline]=r.fields
    const stage=node('select',''),notes=node('textarea',''),save=node('button','Save'),remove=node('button','Delete')
    for(const s of stages)stage.add(new Option(s,s))
    stage.value=r.stage
    notes.value=r.notes
    notes.maxLength=2000
    notes.placeholder='Private notes · budget · next step'
    const meta=r.attribution||{},crm=r.crm||{},inputs={}
    const first=new Date(r.time)
    const day=[first.getFullYear(),String(first.getMonth()+1).padStart(2,'0'),String(first.getDate()).padStart(2,'0')].join('-')
    const grid=node('section','')
    for(const [k,label] of Object.entries({country:'Country',industry:'Industry',project:'Project of interest',last:'Last interaction',next:'Next follow-up',value:'Estimated value (€)',reason:'Won / lost reason'})){
     const wrap=node('label',label),input=inputs[k]=node('input','')
     input.type=['last','next'].includes(k)?'date':k==='value'?'number':'text'
     input.maxLength=k==='reason'?500:120
     if(k==='value'){input.min='0';input.step='0.01';input.max='999999999.99'}
     input.value=crm[k]||(k==='last'?day:k==='project'?type:'')
     wrap.append(input);grid.append(wrap)
    }
    const showReason=()=>{inputs.reason.parentNode.hidden=!['Won','Lost'].includes(stage.value)}
    stage.onchange=showReason
    showReason()
    const detail=['source','medium','campaign','landing','viewed'].map((k,i)=>['Source','Medium','Campaign','Landing page','Last portfolio view'][i]+' · '+(meta[k]||'—')).join('\n')
    card.append(node('small','First contact · '+new Date(r.time).toLocaleString()+' · Telegram '+r.notification),node('h2',name),node('p',email),node('strong',type+' · '+timeline),node('p',brief),node('p',detail),node('label','Lead status '),stage,grid,notes,save,remove)
    $('main').append(card)
    async function update(del){
     const changes={}
     for(const [k,field] of Object.entries(inputs)){
      if(!del&&!field.reportValidity())return
      changes[k]=field.value.trim()
     }
     try{await request({id:r.id,crm:changes,stage:stage.value,notes:notes.value,remove:del})
      if(del)card.remove();else if(inputs.reason.parentNode.hidden)inputs.reason.value=''
      $('#status').textContent=del?'Deleted':'Saved'
      save.textContent='Saved'
     }catch(e){$('#status').textContent=e.message;save.textContent='Retry'}
    }
    card.oninput=()=>save.textContent='Save'
    save.onclick=()=>update(false)
    remove.onclick=()=>confirm('Permanently delete this enquiry?')&&update(true)
   }
  }catch(e){$('#status').textContent=e.message}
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
 return new Response(`<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Maariteal · Inbox</title>
<style>section{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;margin-top:16px}section input{display:block;width:100%}body{margin:6vh auto;padding:0 5%;max-width:740px;font:16px/1.5 system-ui;background:#f7f6f2;color:#232323}article{padding:24px;background:white;margin:20px 0;overflow-wrap:anywhere;border-radius:16px}p{white-space:pre-wrap}h2{margin-bottom:0}small{color:#67594b}input,textarea,button,select{padding:12px;border:1px solid #ccc;border-radius:8px;font:inherit;max-width:100%;box-sizing:border-box}textarea{width:100%;display:block;margin:14px 0}button{background:#242424;color:white;cursor:pointer;margin-right:8px}button+button{background:transparent;color:#333}b{color:#e64b10}</style>
<h1>Maariteal<b>.</b> Inbox</h1><form id=login><input id=secret type=password required placeholder="Private access key" autocomplete=current-password> <input id=code hidden inputmode=numeric autocomplete=one-time-code placeholder="Telegram code"> <button>Sign in</button></form>
<div hidden id=controls><button id=refresh>Refresh</button><button id=lock>Lock</button></div><p role=status id=status></p><main></main>
<script nonce="${nonce}">(${app})(${JSON.stringify(stages)})</script>`,{headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store','X-Robots-Tag':'noindex','Content-Security-Policy':"default-src 'none'; script-src 'nonce-"+nonce+"'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; form-action 'none'"}})
}
