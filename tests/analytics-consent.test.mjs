import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const runtime = readFileSync(new URL('../public/analytics.js', import.meta.url), 'utf8');
const preparation = readFileSync(new URL('../scripts/prepare_analytics.py', import.meta.url), 'utf8');
const bootstrap = preparation.match(/BOOTSTRAP = """<script>([\s\S]*?)<\/script>"""/)[1];

function environment(choice = null, storageBlocked = false) {
  const writes = [];
  const scripts = [];
  const handlers = {};
  const stored = new Map(choice ? [['maariteal-analytics-choice', choice]] : []);
  const panel = { hidden: true, addEventListener(type, handler) { handlers[type] = handler; } };
  const main = { dataset: {}, before() { throw new Error('Pre-rendered consent must be reused'); } };
  const document = {
    documentElement: { lang: 'en' },
    querySelector(selector) { return selector === 'main' ? main : selector === '#analytics-choice' ? panel : null; },
    getElementById() { return panel; },
    addEventListener() {},
    createElement(tag) { assert.equal(tag, 'script'); return {}; },
    head: { append(script) { scripts.push(script); } },
    get cookie() { return '_ga=test; _ga_PEETXFXYVF=test'; },
    set cookie(value) { writes.push(value); }
  };
  const context = {
    document, location: { hostname: 'maariteal.com', pathname: '/' },
    localStorage: {
      getItem(key) { if (storageBlocked) throw new Error('Unavailable'); return stored.get(key) ?? null; },
      setItem(key, value) { if (storageBlocked) throw new Error('Unavailable'); stored.set(key, value); }
    },
    window: { addEventListener(type, handler) { handlers[type] = handler; } }
  };
  const sandbox = vm.createContext(context);
  const run = script => vm.runInContext(script, sandbox);
  const choose = value => handlers.click({ target: { closest() { return { value }; } } });
  return { context, panel, scripts, writes, stored, handlers, run, choose };
}

test('new visitor sees the panel before main content and is not tracked', () => {
  const e = environment();
  e.run(bootstrap);
  assert.equal(e.panel.hidden, false);
  e.run(runtime);
  assert.equal(e.panel.hidden, false);
  assert.equal(e.scripts.length, 0);
  assert.equal(e.context.window['ga-disable-G-PEETXFXYVF'], true);
});

test('saved choices keep the panel hidden before runtime starts', () => {
  for (const choice of ['allow', 'decline']) {
    const e = environment(choice);
    e.run(bootstrap);
    assert.equal(e.panel.hidden, true);
    e.run(runtime);
    assert.equal(e.panel.hidden, true);
    assert.equal(e.scripts.length, choice === 'allow' ? 1 : 0);
  }
});

test('allow and decline preserve their consent and cookie behavior', () => {
  const e = environment();
  e.run(bootstrap);
  e.run(runtime);
  e.choose('allow');
  assert.equal(e.scripts.length, 1);
  assert.equal(e.stored.get('maariteal-analytics-choice'), 'allow');
  assert.equal(e.panel.hidden, true);
  const consent = Array.from(e.context.window.dataLayer[0]);
  assert.equal(consent[2].analytics_storage, 'granted');
  assert.equal(consent[2].ad_storage, 'denied');
  e.choose('decline');
  assert.equal(e.context.window['ga-disable-G-PEETXFXYVF'], true);
  assert.equal(e.stored.get('maariteal-analytics-choice'), 'decline');
  assert.equal(e.writes.length, 6);
  e.run(runtime);
  assert.equal(e.scripts.length, 1);
});

test('blocked storage keeps consent usable without tracking by default', () => {
  const e = environment(null, true);
  e.run(bootstrap);
  e.run(runtime);
  assert.equal(e.panel.hidden, false);
  assert.equal(e.scripts.length, 0);
  e.choose('decline');
  assert.equal(e.panel.hidden, true);
  assert.equal(e.scripts.length, 0);
});

test('non-production previews keep consent hidden and do not load analytics', () => {
  const e = environment();
  e.context.location.hostname = 'localhost';
  e.run(bootstrap);
  e.run(runtime);
  assert.equal(e.panel.hidden, true);
  assert.equal(e.scripts.length, 0);
});

test('404 records one event only for existing opt-in, without adding UI', () => {
  for (const choice of [null, 'decline', 'allow']) {
    const e = environment(choice);
    e.context.document.querySelector('main').hasAttribute = key => key === 'data-missing-page';
    e.run(runtime);
    e.run(runtime);
    const events = Array.from(e.context.window.dataLayer || []).filter(args => args[0] === 'event');
    assert.deepEqual(events.map(args => args[1]), choice === 'allow' ? ['page_not_found'] : []);
    assert.equal(e.panel.hidden, true);
  }
});

test('only actual edits and successful saves count, without any field values',()=>{
 const e=environment(),handlers={}
 e.context.document.addEventListener=(name,fn)=>{handlers[name]=fn}
 e.run(runtime)
 const start=handlers['project-brief-input'],saved=handlers['project-brief-saved']
 start(); saved()
 assert.equal(e.context.window.dataLayer,undefined)
 e.choose('allow')
 const events=()=>Array.from(e.context.window.dataLayer).filter(args=>args[0]==='event')
 assert.equal(events().length,0)
 start();start()
 assert.equal(events().length,1)
 saved()
 const click=href=>handlers.click({target:{closest:()=>new URL(href)}})
 click('mailto:info@maariteal.com')
 click('https://cal.com/maryam-talebinia-6fmgmq/15min')
 e.choose('decline')
 start();saved();click('mailto:info@maariteal.com')
 assert.deepEqual(events().map(a=>a[1]),['project_brief_start','generate_lead','email_link_click','book_call_click'])
 for(const a of events())assert.deepEqual(Object.keys(a[2]),['send_to'])
});
test('enquiry attribution requires new permission and forgets the visit on decline',()=>{
 const e=environment('allow'), data=new Map()
 Object.assign(e.context,{URL,URLSearchParams,sessionStorage:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)}})
 Object.assign(e.context.location,{pathname:'/paaye/',search:'?utm_source=linkedin&utm_medium=social&utm_campaign=winter&email=private'})
 e.run(runtime)
 assert.equal(e.context.window.enquiryVisit(),null)
 e.choose('allow')
 e.context.location.pathname='/contact/'
 e.context.location.search=''
 e.handlers.storage({key:'maariteal-analytics-choice'})
 assert.deepEqual({...e.context.window.enquiryVisit()},{source:'linkedin',medium:'social',campaign:'winter',landing:'/paaye/',viewed:'/paaye/'})
 e.choose('decline')
 assert.equal(e.context.window.enquiryVisit(),null)
 assert.equal(data.size,0)
})

const internalKey = 'maariteal-internal-v1';
test('internal visits, including missing pages, load no tag and attach no attribution',()=>{
  for (const missing of [true,false]) {
    const e=environment('allow');
    e.stored.set(internalKey,'on');
    e.stored.set('mt-enquiry-v1-allowed','yes');
    e.context.document.querySelector('main').hasAttribute=()=>missing;
    e.context.sessionStorage={getItem:()=> '{"source":"old"}',removeItem(){}};
    e.run(runtime);
    if(!missing){
      e.choose('allow');
      assert.equal(e.context.window.enquiryVisit(),null);
    }
    assert.equal(e.context.window['ga-disable-G-PEETXFXYVF'],true);
    assert.equal(e.scripts.length,0);
    assert.equal(e.context.window.dataLayer,undefined);
    assert.equal(e.stored.get('maariteal-analytics-choice'),'allow');
  }
});
test('existing tabs stop on internal activation and stay excluded until reloaded',()=>{
  const e=environment('allow'),h={};
  e.context.document.addEventListener=(k,f)=>h[k]=f;
  e.run(runtime);
  e.stored.set(internalKey,'on');
  e.handlers.storage({key:internalKey});
  assert.equal(e.context.window['ga-disable-G-PEETXFXYVF'],true);
  e.stored.delete(internalKey);
  e.choose('allow');
  h['project-brief-input']();
  h['project-brief-saved']({detail:'ai'});
  assert.equal(e.context.window.dataLayer.length,3);
});
test('only allowlisted project categories reach GA on a confirmed save',()=>{
  const e=environment('allow'),h={};
  e.context.document.addEventListener=(k,f)=>h[k]=f;
  e.run(runtime);
  for(const detail of ['ai','branding','packaging','art_direction','other','private@example.com']){
    h['project-brief-saved']({detail});
    const last=e.context.window.dataLayer.at(-1);
    assert.equal(last[1],'generate_lead');
    assert.equal(last[2].project_type,detail.includes('@')?undefined:detail);
    assert.doesNotMatch(JSON.stringify(last),/@/);
  }
});

const contact = readFileSync(new URL('../public/contact.js',import.meta.url),'utf8');

test('test forms stay local, real forms send one categorised event only after success',async()=>{
  for (const lang of ['en','de','ar','fr']) {
    for(const [option,code] of [['Brand Identity','branding'],['Packaging Design','packaging'],
        ['Art Direction','art_direction'],['AI Campaign & Imagery','ai'],['Other','other']]){
      for (const mode of ['internal','switch','success','rejected','decline']) {
        const e=environment(mode==='decline'?'decline':'allow');
        if(mode==='internal')e.stored.set(internalKey,'on');
        const listeners={},formListeners={},nodes={};
        const elem={addEventListener(){},setAttribute(){},append(){},after(){},focus(){},setCustomValidity(){}};
        const form={...elem,addEventListener(k,f){formListeners[k]=f},reportValidity:()=>true,reset(){},
          querySelector:k=>nodes[k]??={...elem,value:k==='#brief-type'?option:'private@example.com'}};
        const doc=e.context.document;
        doc.documentElement.lang=lang;
        const query=doc.querySelector;
        doc.querySelector=k=>query(k)||elem;
        doc.querySelector('main').append=()=>{};
        doc.createElement=t=>t==='section'?{...elem,querySelector:()=>form}:{...elem};
        doc.addEventListener=(k,f)=>listeners[k]=f;
        doc.dispatchEvent=event=>listeners[event.type]?.(event);
        let sent=0;
        Object.assign(e.context,{
          navigator:{},URL,URLSearchParams,crypto:{randomUUID:()=>'sample'},AbortSignal,
          Event:class{constructor(type){this.type=type}},
          CustomEvent:class{constructor(type,{detail}){this.type=type;this.detail=detail}},
          fetch:async()=>{sent++;return {ok:true,json:async()=>({saved:mode!=='rejected'})}}
        });
        e.context.location.pathname='/contact/';
        e.run(runtime);
        e.run(contact);
        if(mode==='switch')e.stored.set(internalKey,'on');
        formListeners.input();
        formListeners.input();
        await formListeners.submit({preventDefault(){}});
        const isTest=mode==='internal'||mode==='switch';
        assert.equal(sent,isTest?0:1);
        const events=(e.context.window.dataLayer||[]).filter(a=>a[0]==='event');
        assert.equal(events.length,mode==='success'?2:mode==='rejected'?1:0);
        if(mode==='success'){
          assert.equal(events[1][1],'generate_lead');
          assert.equal(events[1][2].project_type,code);
        }
        assert.doesNotMatch(JSON.stringify(events),/@/);
      }
    }
  }
});
