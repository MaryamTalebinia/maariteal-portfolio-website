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
    card.append(node('small',new Date(r.time).toLocaleString()+' · Telegram '+r.notification),node('h2',name),node('p',email),node('strong',type+' · '+timeline),node('p',brief),stage,notes,save,remove)
    $('main').append(card)
    async function update(del){
     try{await request({id:r.id,stage:stage.value,notes:notes.value,remove:del})
      if(del)card.remove()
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
 $('#login').onsubmit=e=>{e.preventDefault();key=$('input').value;$('input').value='';refresh()}
 $('#refresh').onclick=refresh
 $('#lock').onclick=()=>location.reload()
}
export function page(stages){
 const nonce=crypto.randomUUID()
 return new Response(`<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Maariteal · Inbox</title>
<style>body{margin:6vh auto;padding:0 5%;max-width:740px;font:16px/1.5 system-ui;background:#f7f6f2;color:#232323}article{padding:24px;background:white;margin:20px 0;overflow-wrap:anywhere;border-radius:16px}p{white-space:pre-wrap}h2{margin-bottom:0}small{color:#67594b}input,textarea,button,select{padding:12px;border:1px solid #ccc;border-radius:8px;font:inherit;max-width:100%;box-sizing:border-box}textarea{width:100%;display:block;margin:14px 0}button{background:#242424;color:white;cursor:pointer;margin-right:8px}button+button{background:transparent;color:#333}b{color:#e64b10}</style>
<h1>Maariteal<b>.</b> Inbox</h1><form id=login><input type=password required placeholder="Private access key" autocomplete=current-password> <button>Sign in</button></form>
<div hidden id=controls><button id=refresh>Refresh</button><button id=lock>Lock</button></div><p role=status id=status></p><main></main>
<script nonce="${nonce}">(${app})(${JSON.stringify(stages)})</script>`,{headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store','X-Robots-Tag':'noindex','Content-Security-Policy':"default-src 'none'; script-src 'nonce-"+nonce+"'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; form-action 'none'"}})
}
