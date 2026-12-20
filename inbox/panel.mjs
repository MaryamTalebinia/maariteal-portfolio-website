function app(stages){
 const $=s=>document.querySelector(s)
 let key=''
 const node=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n}
 async function request(data){
  const res=await fetch('/admin',{method:data?'POST':'GET',headers:{Authorization:'Bearer '+key},body:data?JSON.stringify(data):undefined})
  if(!res.ok)throw Error((await res.json()).error||(res.status===401?'Check your access key.':'Request failed. Please retry.'))
  return res.json()
 }
 async function refresh(){
  $('#status').textContent='Loading…'
  try{
   const state=await request()
   $('#login').hidden=true
   $('#controls').hidden=false
   $('#status').textContent=state.enabled?'Brevo connected.':'Run the synthetic test before enabling enquiries.'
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
 return new Response(`<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Maariteal · Inbox</title>
<style>section{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;margin-top:16px}section input{display:block;width:100%}body{margin:6vh auto;padding:0 5%;max-width:740px;font:16px/1.5 system-ui;background:#f7f6f2;color:#232323}article{padding:24px;background:white;margin:20px 0;overflow-wrap:anywhere;border-radius:16px}p{white-space:pre-wrap}h2{margin-bottom:0}small{color:#67594b}input,textarea,button,select{padding:12px;border:1px solid #ccc;border-radius:8px;font:inherit;max-width:100%;box-sizing:border-box}textarea{width:100%;display:block;margin:14px 0}button{background:#242424;color:white;cursor:pointer;margin-right:8px}button+button{background:transparent;color:#333}b{color:#e64b10}</style>
<h1>Maariteal<b>.</b> Inbox</h1><form id=login><input id=secret type=password required placeholder="Private access key" autocomplete=current-password> <input id=code hidden inputmode=numeric autocomplete=one-time-code placeholder="Telegram code"> <button>Sign in</button></form>
<div hidden id=controls><button id=test>Test Brevo + Telegram</button><button id=enable hidden>Enable enquiries</button><button id=refresh>Refresh</button><button id=lock>Lock</button></div><p role=status id=status></p><main></main>
<script nonce="${nonce}">(${app})(${JSON.stringify(stages)})</script>`,{headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store','X-Robots-Tag':'noindex','Content-Security-Policy':"default-src 'none'; script-src 'nonce-"+nonce+"'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; form-action 'none'"}})
}
