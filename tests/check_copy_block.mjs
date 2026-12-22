// Local Chrome with an in-memory clipboard. No WeChat session or system clipboard required.
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
const chromePath=process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
await fs.access(chromePath,fs.constants.X_OK).catch(()=>{throw Error('请设置 CHROME_PATH 指向 Chrome 可执行文件')});
const scratch=await fs.mkdtemp(path.join(os.tmpdir(),'wechat-editor-'));
const chrome=spawn(chromePath,['--headless','--disable-background-networking','--disable-sync','--disable-component-update','--no-pings','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost','--disable-default-apps','--disable-extensions','--disable-crash-reporter','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-gpu','--hide-scrollbars','--no-first-run','--no-default-browser-check',`--user-data-dir=${scratch}/profile`,'--remote-debugging-port=0','about:blank'],{stdio:'ignore'});
const report={runtimeErrors:[],passed:[]};
let ws;
try{
 let tabs;for(let i=0;i<100;i++){try{const port=(await fs.readFile(path.join(scratch,'profile/DevToolsActivePort'),'utf8')).split('\n')[0];tabs=await fetch('http://127.0.0.1:'+port+'/json/list').then(r=>r.json());break}catch{await new Promise(r=>setTimeout(r,80))}}
 assert(tabs,'Chrome did not start');ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
 let serial=0;const pending=new Map();
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.method==='Runtime.exceptionThrown')report.runtimeErrors.push(m.params.exceptionDetails.text);if(!m.id)return;const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(Error(JSON.stringify(m.error))):p.resolve(m.result)};
 const cdp=(method,params={})=>new Promise((resolve,reject)=>{const id=++serial;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}))});
 const ev=async expression=>{const r=await Promise.race([cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true}),new Promise((_,reject)=>setTimeout(()=>reject(new Error('Timeout: '+expression.slice(0,134))),6500).unref())]);if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 const wait=async expression=>{for(let i=0;i<150;i++){if(await ev(expression))return;await new Promise(r=>setTimeout(r,60))}throw Error('Timeout '+expression)};
 const settle=()=>new Promise(r=>setTimeout(r,75));
 const change=async(id,value)=>{await ev(`(()=>{const e=document.getElementById(${JSON.stringify(id)});e.value=${JSON.stringify(value)};e.dispatchEvent(new Event('change',{bubbles:true}))})()`);await settle()};
 const navigate=async file=>{await cdp('Page.navigate',{url:pathToFileURL(file).href});await wait("document.readyState==='complete'&&!!window.SelfUiWriting");await settle()};
 await cdp('Page.enable');await cdp('Runtime.enable');await cdp('Emulation.setFocusEmulationEnabled',{enabled:true});await cdp('Browser.setDownloadBehavior',{behavior:'deny'});
 await cdp('Emulation.setDeviceMetricsOverride',{width:1280,height:1100,deviceScaleFactor:1,mobile:false});
 await cdp('Network.enable');await cdp('Network.setBlockedURLs',{urls:['http://*','https://*']});
 const file=fileURLToPath(new URL('../index.html',import.meta.url));
 await navigate(path.resolve(file));await cdp('Page.bringToFront');
 await ev(`(() => {
    window.copied = {};
    Object.defineProperty(navigator,'clipboard',{value:{write:async ([item]) => {
      if(window.denyClipboard)throw Error('permission denied');
      const data={};
      for(const type of item.types)data[type]=await (await item.getType(type)).text();
      window.copied=data;
    }}});
    window.triggerCopy=()=>{
      const data=new DataTransfer(), event=new ClipboardEvent('copy',{clipboardData:data,cancelable:true,bubbles:true});
      document.dispatchEvent(event);
      if(event.defaultPrevented)window.copied={'text/plain':data.getData('text/plain'),'text/html':data.getData('text/html')};
      return event.defaultPrevented;
    };
    document.execCommand=name=>name==='copy'&&!window.denyLegacy&&triggerCopy();
 })()`);
 const cases={h1:['章节内容'],h2:['小节**重点**'],ul:['清单甲','清单乙'],ol:['步骤甲','步骤乙'],
   h3:['三级内容'],paragraph:['段落正文\n另一行'],quote:['引文内容'],divider:[]};
 for(const [type,n] of Object.entries({bento:7,task:5,concept:5,'card-medium':3,'card-small-row':9}))
   cases[type]=Array.from({length:n},(_,i)=>type+'字段'+(i+1));
 const blocks=[{id:'prev',type:'h1',values:['前文哨兵']},...Object.entries(cases).map(([type,values])=>({id:type,type,values}))];
 blocks.splice(2,0,{id:'prevsub',type:'h2',values:['相邻哨兵']});
 blocks.push({id:'next',type:'paragraph',values:['后文哨兵']},{id:'empty',type:'paragraph',values:['']});
 const draft=()=>ev("[SelfUiWriting.blocks.serialize(),localStorage.getItem(SelfUiAppearance.config.storagePrefix+'.wechatDraft.v3')]");
 const disabled="document.querySelector('#copy-block').disabled",status="document.querySelector('#block-copy-status').textContent";
 async function inspect(type){
   const html=copied['text/html'],plain=copied['text/plain'];
   const d=new DOMParser().parseFromString(html,'text/html'),get=s=>d.querySelector(s);
   const selector=({paragraph:'p',quote:'blockquote',divider:'hr',h1:'h1',h2:'h2',h3:'h3',ul:'ul',ol:'ol'})[type]||'[data-component="'+type+'"]';
   const extra=get('[data-component^="brand-"],[data-component="article-title"],[data-component="category-label"],[data-component="end-section"]');
   const edit=get('[contenteditable],[tabindex],[data-edit-key],[data-edit-mode],[data-field-index],[data-placeholder],[data-block-id],[data-block-type],[data-selected],[data-editing],[data-base-style],[data-raw-edit]');
   const raw=document.querySelector('.version-panel:not([hidden]) [data-selected][data-block-type="'+type+'"]');
   return {plain,text:d.body.textContent,count:d.querySelectorAll(selector).length,extra:!!extra,edit:!!edit,
     children:d.body.children.length,bold:get('h2 strong')?.textContent,number:get('[data-chapter-number]')?.textContent,
     cloud:get('[data-classical-ornament]')?.style.backgroundImage||'',items:[...d.querySelectorAll('li')].map(e=>e.textContent),
     hr:!!get('hr'),br:!!get('p br'),boldInk:get('h2 strong')?.style.color,
     expectedInk:raw?.querySelector('strong')?.style.color, border:get('h2')?.style.borderLeftWidth};
 }
 const clickBlock = (type,version) => ev(`
   document.querySelector('#article-${version} [data-block-id="${type}"]').click();
   ${status}='';document.querySelector('#copy-block').click();
 `);
 async function test(type,theme,version,mode,configured=false){
   const name=[mode,theme,version,type].join('/');
   await clickBlock(type,version);
   assert.equal(await ev(disabled),false,name);
   await wait(status+".length>0&&!"+status+".includes('正在')");
   assert.match(await ev(status),/^已复制/,name);
   const c=await ev('('+inspect.toString()+')('+JSON.stringify(type)+')');
   assert.equal(c.count,1,name);assert.equal(c.children,1,name);assert.equal(c.extra||c.edit,false,name);
   assert.equal(c.hr,type==='divider',name);
   for(const text of [c.text,c.plain]){
     assert.doesNotMatch(text,/哨兵|求知研究者|\*\*/,name);
     for(const [other,fields] of Object.entries(cases))for(const field of fields){
       const part=field.replaceAll('**','').split('\n')[0];
       assert.equal(text.includes(part),other===type,name+' '+part+' / '+text);
     }
   }
   if(type==='h2'){
     assert.equal(c.bold,'重点');assert.equal(c.border,'3px');assert(c.boldInk);assert.equal(c.boldInk,c.expectedInk,name);
     for(const text of [c.text,c.plain])assert.match(text,mode==='v3'?/^2\.2\s*小节重点$/:/^小节重点$/);
   }
   if(type==='ul'||type==='ol')assert.deepEqual(c.items,cases[type]);
   if(type==='ul')assert.equal(c.plain,'- 清单甲\n- 清单乙');
   if(type==='ol')assert.equal(c.plain,'1. 步骤甲\n2. 步骤乙');
   if(type==='paragraph')assert(c.br&&c.plain.includes('另一行'));
   if(type==='h1'){
     assert.equal(c.number,'02',name);
     if(configured)assert.match(c.cloud,/mmbiz\.qpic\.cn/);
     else if(theme.startsWith('classical-')&&version==='full')assert.match(await ev(status),/不含云纹/);
   }
   if(!configured)assert.equal(c.cloud,'',name);
   report.passed.push(name);
 }
 const themes=await ev("Array.from(document.querySelector('#writing-theme').options,o=>o.value)");
 const config=JSON.parse(await fs.readFile(new URL('../config/article-themes.json',import.meta.url)));
 const categories=JSON.parse(await fs.readFile(new URL('../design-tokens/categories.json',import.meta.url)));
 const modern=Object.hasOwn(config.themes,'modern')?Object.keys(categories):[];
 const classics=Object.keys(config.themes).filter(id=>id!=='modern');
 assert.deepEqual(themes,[...modern,...classics]);
 assert.equal(await ev("document.getElementById('writing-theme').value"),themes[0]);
 const brand=JSON.parse(await fs.readFile(new URL('../design-tokens/brand.json',import.meta.url))).nameCN;
 assert.equal(await ev("document.title"),brand+' · 微信公众号文章写作');
 assert.equal(await ev("document.getElementById('end-name').value"),brand);
 for(const mode of ['v3','v2','v1']){
   await change('writing-mode',mode);
   await ev("SelfUiWriting.blocks.restore("+JSON.stringify({schema:2,blocks})+");SelfUiWriting.finishEditing();document.querySelector('#save-draft').click()");
   const saved=await draft();assert(saved[1]?.includes('前文哨兵'));
   assert.equal(await ev(disabled),true,'Unselected button should be disabled');
   for(const theme of themes){
     await change('writing-theme',theme);
     for(const version of ['full','simple']){
       await ev("document.querySelector('[data-version-button="+version+"]').click()");
       await wait("!document.querySelector('#article-"+version+"').parentElement.hidden");
       const names=await ev(`(()=>{
         const article=document.getElementById('article-${version}');
         return [article,SelfUiWriting.copyArticle(article)].flatMap(root=>
           ['[data-color-role=brand-heading]','[data-brand-identity]'].map(selector=>root.querySelector(selector)?.textContent));
       })()`);
       assert(names.every(text=>text?.includes(brand)),theme+' / '+version+' / brand');
       for(const type of (mode==='v3'?Object.keys(cases):['h1','h2']))await test(type,theme,version,mode);
       assert.deepEqual(await draft(),saved,'Changed the draft');
     }
   }
   console.log(mode,report.passed.length,'cumulative block checks');
 }
 await ev("document.querySelector('[data-version-button=full]').click()");
 if(classics.length){
   await change('writing-theme',classics[0]);
   await change('decoration-url','https://mmbiz.qpic.cn/fixture');
   await test('h1',classics[0],'full','v1',true);
 }
 const before=await ev("copied['text/plain']");
 await clickBlock('empty','full');
 assert.match(await ev(status),/没有内容/);assert.equal(await ev("copied['text/plain']"),before);
 await change('writing-theme',themes[0]);
 await ev("window.denyClipboard=true");
 await test('ul',themes[0],'full','v1');
 await ev("window.denyLegacy=true");
 await clickBlock('h2','full');await wait(status+".includes('⌘C')");
 assert(await ev('triggerCopy()'));
 assert.equal(await ev("copied['text/plain']"),'小节重点');
 await ev("window.denyLegacy=false;document.getElementById('copy-body').click()");
 await wait("document.getElementById('copy-status').textContent.startsWith('已复制')");
 const fullText=await ev("copied['text/plain']");
 assert.match(fullText,/前文哨兵/);assert.match(fullText,/后文哨兵/);
 await ev(`(()=>{
   window.denyClipboard=false;
   document.getElementById('edit-text').click();
   const p=document.querySelector('#article-full [data-block-id="paragraph"]');
   p.focus();p.textContent='新改**结论**';p.dispatchEvent(new Event('input',{bubbles:true}));
   document.getElementById('copy-block').click();
 })()`);
 await wait(status+".startsWith('已复制')");
 assert.equal(await ev("copied['text/plain']"),'新改结论');
 assert.match(await ev("copied['text/html']"),/<strong[^>]*>结论<\/strong>/);
 // A delayed permission rejection must not copy a different selection.
 await ev(`navigator.clipboard.write=()=>new Promise((_,reject)=>window.refuse=reject)`);
 await clickBlock('ul','full');
 await ev(`document.querySelector('#article-full [data-block-id="ol"]').click();refuse(Error('blocked'))`);
 await settle();
 assert.equal(await ev("copied['text/plain']"),'新改结论');
 assert.equal(await ev(status),'');
 for(const width of [320,375,800,1280]){
   await cdp('Emulation.setDeviceMetricsOverride',{width,height:860,deviceScaleFactor:1,mobile:false});
   await settle();
   const ok=await ev(`(() => {
     const composer=document.querySelector('.block-composer').getBoundingClientRect();
     const buttons=[...document.querySelectorAll('.block-actions button')].map(b=>b.getBoundingClientRect());
     return buttons.every((r,i)=>r.width>0&&r.left>=composer.left&&r.right<=composer.right&&
       buttons.slice(0,i).every(prev=>r.left>=prev.right||r.top>=prev.bottom));
   })()`);
   assert(ok,'Block actions overflow at '+width);
 }
 // Reload an actual edited draft, check each mode and inspect the download blobs without writing user files.
 await cdp('Emulation.setDeviceMetricsOverride',{width:1280,height:1100,deviceScaleFactor:1,mobile:false});
 await change('writing-mode','v3');
 const markdown='# 新章节\n## 小节\n### 提示\n段落有**重点**\n- 甲\n- 乙\n1. 步骤\n> 引用\n---';
 await ev("document.getElementById('block-source').value="+JSON.stringify(markdown)+";document.getElementById('insert-block-source').click();SelfUiWriting.finishEditing()");
 const current=()=>ev('SelfUiWriting.blocks.serialize()');
 const snapshot=await current();
 assert.deepEqual(snapshot.slice(-8).map(b=>b.type),['h1','h2','h3','paragraph','ul','ol','quote','divider']);
 await ev(`(()=>{
    const input=(id,text)=>{const e=document.getElementById(id);e.value=text;e.dispatchEvent(new Event('input'))};
    input('article-title','独立标题');input('end-name','测试落款');
    window.downloads=[];
    const create=URL.createObjectURL.bind(URL);
    URL.createObjectURL=blob=>{downloads.push(blob);return create(blob)};
    HTMLAnchorElement.prototype.click=function(){window.downloadName=this.download};
 })()`);
 await change('preview-width','578');
 await change('background-preset','paper');
 const download=async id=>ev(`(async()=>{
    const count=downloads.length;
    document.getElementById('${id}').click();
    if(downloads.length===count)return null;
    const d=new DOMParser().parseFromString(await downloads.at(-1).text(),'text/html');
    return {filename:window.downloadName,title:d.querySelector('[data-component=article-title]')?.textContent||'',
      header:d.querySelector('[data-component=chapter] h1')?.textContent,
      cloud:d.querySelector('[data-classical-ornament]')?.style.backgroundImage.slice(0,36)||'',
      edited:!!d.querySelector('[contenteditable],[data-edit-key]'),
      signoff:d.body.textContent.includes('测试落款')};
 })()`);
 for(const theme of themes){
    await change('writing-theme',theme);
    const classic=classics.includes(theme);
    if(classic)await change('decoration-url','');
    assert.deepEqual(await current(),snapshot);
    for(const version of ['simple','full']){
      await ev("document.querySelector('[data-version-button="+version+"]').click()");
      const withMotif=classic&&version==='full';
      const preview=await download('download-preview');
      assert(preview.filename.startsWith(brand+'-'));
      assert.equal(preview.title,'独立标题');
      assert.equal(preview.edited,false);
      assert.equal(preview.signoff,true);
      assert.equal(preview.cloud.includes('data:image/png'),withMotif);
      if(withMotif){
        assert.equal(await download('download-html'),null);
        await change('decoration-url','https://mmbiz.qpic.cn/fixture');
      }
      const body=await download('download-html');
      assert(body.filename.startsWith(brand+'-'));
      assert.equal(body.title,'');
      assert.equal(body.header,'前文哨兵');
      assert.equal(body.cloud.includes('mmbiz.qpic.cn'),withMotif);
      assert.equal(body.edited,false);
      assert.equal(body.signoff,true);
    }
    assert.deepEqual(await current(),snapshot);
 }
 await ev("document.getElementById('save-draft').click()");
 const keys=await ev("Object.keys(localStorage)");
 assert(keys.length>=3&&keys.every(k=>k.startsWith(config.storagePrefix+'.')));
 await cdp('Page.navigate',{url:'about:blank'});
 await wait("location.href==='about:blank'");
 await navigate(file);
 assert.deepEqual(await current(),snapshot);
 const value=id=>ev("document.getElementById("+JSON.stringify(id)+").value");
 for(const [id,expected]of Object.entries({'preview-width':'578','article-title':'独立标题','end-name':'测试落款',
   'writing-theme':themes.at(-1),'background-preset':'paper','writing-mode':'v3'}))assert.equal(await value(id),expected,id);
 if(classics.length)assert.equal(await value('decoration-url'),'https://mmbiz.qpic.cn/fixture');
 for(const mode of ['v1','v2','v3']){
    await change('writing-mode',mode);
    assert.equal(await value('article-title')==='独立标题',mode==='v3');
 }
 assert.deepEqual(await current(),snapshot);
 console.log('Draft reload, theme switching, Markdown, signoff and HTML downloads passed.');
 assert.deepEqual(report.runtimeErrors,[]);
 console.log('Single-block copy passed with mocked clipboard',report.passed.length);
}finally{
 ws?.close();chrome.kill('SIGTERM');
 if(chrome.exitCode===null&&chrome.signalCode===null)await new Promise(resolve=>chrome.once('exit',resolve));
 await fs.rm(scratch,{recursive:true,force:true,maxRetries:3});
}
