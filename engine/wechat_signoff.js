/* 公众号落款设置：复用品牌渲染器，独立保存媒体矩阵，原文章模型不变。 */
(()=>{'use strict';
const Theme=window.SelfUiTheme,Core=window.SelfUiBrandSignoff,config=Theme.data.brandSignoff,legacy=Theme.data.endSection;
const prefix=window.SelfUiAppearance.config.storagePrefix;
const key=prefix+'.wechatEnd.v2',oldKey=prefix+'.wechatEnd.v1',copy=Core.clone;
const node=(tag,css={},text)=>{const e=document.createElement(tag);Object.assign(e.style,css);if(text!==undefined)e.textContent=text;return e};
const initial=()=>({...Core.defaults(config),sopEnabled:false,sopKind:'general',sop:copy(legacy.defaults.sop)});
function migrate(value){
 const old=window.SelfUiEnd.checked(value),out=initial();out.enabled=old.enabled;out.name=old.name;out.english=old.english;
 if(old.tagline!==legacy.defaults.tagline)out.tagline=old.tagline;if(old.bio!==legacy.defaults.bio)out.bio=old.bio;
 out.sop=old.sop;out.sopKind=old.sopKind;out.sopEnabled=old.sopEnabled&&JSON.stringify(old.sop)!==JSON.stringify(legacy.defaults.sop);
 if(JSON.stringify(old.entries)!==JSON.stringify(legacy.defaults.entries))out.channels=old.entries.map((e,i)=>({id:'legacy-'+i,preset:'custom',label:e.label,enabled:e.enabled,showQr:true,image:e.image,account:'',prompt:e.caption,url:e.url}));
 out.legacyNote={title:old.platformsTitle,text:old.platforms};return out;
}
function checked(value){
 if(value?.entries&&!value.channels)return migrate(value);
 const out=Core.checked(value,config),base=initial();out.sopEnabled=typeof value.sopEnabled==='boolean'?value.sopEnabled:false;out.sopKind=['general','paid'].includes(value.sopKind)?value.sopKind:'general';out.sop=base.sop;
 for(const kind of ['general','paid'])if(value.sop?.[kind]){const s=value.sop[kind];for(const k of ['title','intro','cta'])if(typeof s[k]==='string')out.sop[kind][k]=s[k];if(Array.isArray(s.items)&&s.items.every(x=>typeof x==='string'))out.sop[kind].items=s.items}
 if(value.legacyNote&&typeof value.legacyNote==='object')out.legacyNote={title:String(value.legacyNote.title||''),text:String(value.legacyNote.text||'')};return out;
}
function build(state,category,version,preview,width){
 const palette=window.SelfUiAppearance?.palette();
 const root=node('section',{boxSizing:'border-box',width:'100%',margin:'36px 0 0',padding:'0',textIndent:'0',textAlign:'left'});root.dataset.component='end-section';
 if(!state.enabled){root.hidden=true;return root}
 if(state.sopEnabled){const sop=window.SelfUiEnd.build({...copy(legacy.defaults),sopEnabled:true,sopKind:state.sopKind,sop:state.sop},category,version,preview,palette).querySelector('[data-end-sop]');if(sop)root.append(sop)}
 root.append(Core.render(state,config,{width,preview,palette}));return root;
}
function create({mount,articles,category,say}){
 let state=initial(),serial=0,history=[],pending=0,revision=0;const uploads=new Map();let migration='';
 try{const saved=JSON.parse(localStorage.getItem(key)||'null');if(saved?.schema===2)state=checked(saved.value);else{const old=JSON.parse(localStorage.getItem(oldKey)||'null');if(old?.schema===1){state=migrate(old.value);migration='已读取旧尾部模板；原v1记录保留，新的媒体渠道可以继续增删。'}}}catch{say('落款模板未能完整读取，原记录未改动；可导入备份模板。')}
 mount.className='block-composer signoff-controls';mount.append(node('summary',{},'文章底部 · 品牌落款'));
 const form=node('div');mount.append(form);const fields={};
 const field=(parent,label,id,value,change,type='text')=>{const row=node('label',{display:'block',fontSize:'12px',margin:'12px 0 5px'},label),e=node(type==='textarea'?'textarea':'input',{boxSizing:'border-box',width:'100%',minWidth:'0',padding:'9px 10px',border:'1px solid #DBDAE8',borderRadius:'8px',font:'inherit',fontSize:'13px',lineHeight:'1.6',color:'#333333',backgroundColor:'#FFFFFF'});row.htmlFor=id;e.id=id;if(type==='textarea')e.rows=3;else e.type=type;e.value=value;e.oninput=()=>change(e.value);parent.append(row,e);return e};
 const check=(parent,label,id,value,change)=>{const row=node('label',{display:'flex',gap:'8px',alignItems:'center',fontSize:'13px',margin:'12px 0 8px'}),e=node('input',{width:'auto',margin:'0'});e.type='checkbox';e.id=id;e.checked=value;e.onchange=()=>change(e.checked);row.append(e,document.createTextNode(label));parent.append(row);return e};
 const select=(parent,label,id,values,value,change)=>{const row=node('label',{display:'block',fontSize:'12px',margin:'12px 0 5px'},label),e=node('select',{width:'100%',padding:'9px',font:'inherit',fontSize:'13px'});row.htmlFor=id;e.id=id;for(const [id,text]of values){const o=node('option',{},text);o.value=id;e.append(o)}e.value=value;e.onchange=()=>change(e.value);parent.append(row,e);return e};
 const button=(parent,label,id,handler)=>{const e=node('button',{},label);e.type='button';e.id=id;e.onclick=handler;parent.append(e);return e};
 fields.enabled=check(form,'显示品牌落款','end-enabled',state.enabled,v=>{state.enabled=v;render()});
 for(const [k,label]of [['name','中文品牌名称'],['english','英文名称'],['tagline','品牌Slogan'],['footer','底部英文'],['bio','补充介绍（可留空）']])fields[k]=field(form,label,'end-'+k,state[k],v=>{state[k]=v;render()},k==='bio'?'textarea':'text');
 fields.color=field(form,'落款品牌色（只影响本组件）','end-color',state.color,v=>{state.color=v;render()},'color');
 const colorHint=node('p',{fontSize:'12px',lineHeight:'1.7',color:'#777777'});form.append(colorHint);
 fields.adapter=select(form,'显示预设','signoff-adapter',Object.entries(config.adapters).map(([id,a])=>[id,a.name]),state.adapter,v=>{state.adapter=v;refresh();render()});
 fields.showQr=check(form,'显示二维码（可关闭，改填站内账号/关注提示）','signoff-show-qr',state.showQr,v=>{state.showQr=v;render()});
 const adapterHint=node('p',{fontSize:'12px',lineHeight:'1.7',color:'#777777'});form.append(adapterHint);
 const channels=node('section');form.append(channels);
 const add=node('section',{borderTop:'1px solid #E3E2ED',paddingTop:'8px',marginTop:'12px'});form.append(add);
 const pick=select(add,'添加媒体渠道','signoff-channel-preset',config.channelPresets.map(p=>[p.id,p.name]),'wechat',()=>{});
 button(add,'添加渠道','signoff-add-channel',()=>{if(state.channels.length>=config.limits.maxChannels){say('当前最多支持'+config.limits.maxChannels+'个渠道。');return}snapshot();const c=Core.channel(config,pick.value,'media-'+Date.now().toString(36)+'-'+serial++);state.channels.push(c);channelForm(c.id);render()});
 const undo=button(add,'撤销渠道操作','signoff-undo',()=>{if(!history.length)return;state.channels=history.pop();channelForm();render()});undo.disabled=true;
 const sop=node('details',{marginTop:'18px'});sop.append(node('summary',{},'运营介绍（可选，沿用原SOP）'));form.append(sop);
 fields.sopEnabled=check(sop,'在落款前显示运营介绍','end-sop-enabled',state.sopEnabled,v=>{state.sopEnabled=v;render()});
 fields.sopKind=select(sop,'用途','end-sop-kind',[['general','内容关注'],['paid','服务介绍 · 未来启用']],state.sopKind,v=>{state.sopKind=v;refresh();render()});
 for(const [k,label]of [['title','介绍标题'],['intro','介绍正文'],['items','要点（每行一项）'],['cta','行动提示']])fields['sop-'+k]=field(sop,label,'end-sop-'+k,k==='items'?state.sop[state.sopKind][k].join('\n'):state.sop[state.sopKind][k],v=>{state.sop[state.sopKind][k]=k==='items'?v.split('\n'):v;render()},k==='title'?'text':'textarea');
 const note=node('p',{fontSize:'12px',lineHeight:'1.7',color:'#777777'});form.append(note);
 const actions=node('div',{display:'flex',gap:'8px',flexWrap:'wrap',marginTop:'16px'});form.append(actions);
 button(actions,'保存落款模板','end-save',()=>{if(save())say('已保存共用品牌落款，三种写作模式都可复用。')});
 button(actions,'导出落款模板','end-export',()=>{if(pending){say('二维码处理中，请稍后导出。');return}const link=node('a');link.href=URL.createObjectURL(new Blob([JSON.stringify({schema:2,value:state},null,2)],{type:'application/json'}));link.download='Self_Ui-品牌落款模板.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)});
 const imported=node('input',{display:'none'});imported.type='file';imported.accept='application/json,.json';imported.id='end-import-file';imported.onchange=async()=>{try{const f=imported.files?.[0];if(!f)return;if(f.size>config.limits.maxTemplateBytes)throw Error('模板文件过大');const data=JSON.parse(await f.text());if(![1,2].includes(data.schema))throw Error('模板版本不支持');const next=checked(data.value);revision++;state=next;history=[];refresh();channelForm();render();say('落款模板已导入，请检查后保存。')}catch(e){say('未导入：'+e.message)}finally{imported.value=''}};
 button(actions,'导入落款模板','end-import',()=>imported.click());form.append(imported,node('p',{fontSize:'12px',lineHeight:'1.7',color:'#777777'},'自己的图片仅在本机处理。空二维码占位不复制；文字预设不输出二维码或外链。平台预设仅控制显示，不包含发布功能。'));
 function snapshot(){history.push(copy(state.channels));if(history.length>30)history.shift();undo.disabled=false}
 function busy(delta){pending+=delta;for(const id of ['copy-body','download-html','download-preview','end-export','end-import','end-save']){const e=document.getElementById(id);if(e)e.disabled=pending>0}}
 function channelForm(openId){
  const opened=new Set([...channels.querySelectorAll('details[open]')].map(e=>e.dataset.channelEditor));if(openId)opened.add(openId);channels.replaceChildren();
  state.channels.forEach((c,index)=>{
   const group=node('details',{margin:'14px 0',padding:'10px',border:'1px solid #E3E2ED',borderRadius:'8px'});group.dataset.channelEditor=c.id;group.open=opened.has(c.id);const head=node('summary',{overflowWrap:'anywhere'},(index+1)+'. '+c.label);group.append(head);channels.append(group);
   check(group,'显示此渠道','media-'+c.id+'-enabled',c.enabled,v=>{c.enabled=v;render()});
   check(group,'此渠道显示二维码','media-'+c.id+'-qr',c.showQr,v=>{c.showQr=v;render()});
   for(const [k,label]of [['label','渠道名称'],['account','站内账号名称'],['prompt','关注提示 / 说明'],['url','可选链接（二维码预设中显示）']])field(group,label,'media-'+c.id+'-'+k,c[k],v=>{c[k]=v;if(k==='label')head.textContent=(index+1)+'. '+v;render()},k==='prompt'?'textarea':'text');
   const file=node('input',{width:'100%',fontSize:'12px',marginTop:'12px'});file.type='file';file.accept='image/png,image/jpeg,image/webp';file.id='media-'+c.id+'-image';file.setAttribute('aria-label','上传或替换'+c.label+'二维码');
   file.onchange=async()=>{const f=file.files?.[0];if(!f)return;const ticket=(uploads.get(c.id)||0)+1,started=revision;uploads.set(c.id,ticket);busy(1);say('正在处理二维码…');try{const image=await Core.imageData(f,config),current=state.channels.find(x=>x.id===c.id);if(current&&revision===started&&uploads.get(c.id)===ticket){current.image=image;current.imagePrepared=true;render();say('二维码已添加；已保留白色留边和'+config.qrRadius+'px标准圆角，请保存模板。')}}catch(e){say(e.message)}finally{file.value='';busy(-1)}};group.append(file);
   const controls=node('div',{display:'flex',gap:'6px',flexWrap:'wrap',marginTop:'10px'});group.append(controls);
   button(controls,'移除二维码','media-'+c.id+'-clear',()=>{snapshot();c.image='';render()});
   for(const [label,step]of [['上移',-1],['下移',1]]){const b=button(controls,label,'media-'+c.id+(step<0?'-up':'-down'),()=>{snapshot();const at=state.channels.findIndex(x=>x.id===c.id),to=at+step;if(to<0||to>=state.channels.length)return;[state.channels[at],state.channels[to]]=[state.channels[to],state.channels[at]];channelForm(c.id);render()});b.disabled=index+step<0||index+step>=state.channels.length}
   button(controls,'删除渠道','media-'+c.id+'-delete',()=>{snapshot();state.channels=state.channels.filter(x=>x.id!==c.id);channelForm();render()});
  });undo.disabled=!history.length;
 }
 function refresh(){for(const k of ['name','english','tagline','footer','bio','color','adapter'])fields[k].value=state[k];fields.enabled.checked=state.enabled;fields.showQr.checked=state.showQr;fields.showQr.disabled=config.adapters[state.adapter].mode==='account';adapterHint.textContent=config.adapters[state.adapter].mode==='account'?'此预设只输出站内账号和关注提示；已上传的二维码仍保留。':'二维码与文字均可配置；可随时添加、隐藏、排序或删除渠道。';fields.sopEnabled.checked=state.sopEnabled;fields.sopKind.value=state.sopKind;for(const k of ['title','intro','items','cta'])fields['sop-'+k].value=k==='items'?state.sop[state.sopKind][k].join('\n'):state.sop[state.sopKind][k];note.textContent=state.legacyNote?.text?'旧渠道说明已保存在模板中：'+state.legacyNote.text:''}
 function contentWidth(article){
  const visible=articles.find(a=>a.getBoundingClientRect().width>0);
  const width=article.getBoundingClientRect().width||visible?.getBoundingClientRect().width||375;
  const padding=(parseFloat(article.style.paddingLeft)||0)+(parseFloat(article.style.paddingRight)||0);
  return Math.max(1,width-padding);
 }
 function render(){const palette=window.SelfUiAppearance?.palette();fields.color.disabled=!!palette;fields.color.value=palette?palette.ink:state.color;form.querySelector('label[for="end-color"]').textContent=palette?'落款颜色 · 跟随主题':'落款品牌色（只影响本组件）';colorHint.textContent=palette?'当前跟随「'+palette.name.split(' · ').pop()+'」色卡。':'此颜色用于现代主题的品牌落款。';for(const article of articles){article.querySelector('[data-component="end-section"]')?.remove();const footer=article.querySelector('[data-component="brand-footer"]');if(footer)footer.hidden=state.enabled;article.append(build(state,category(),article.dataset.version,true,contentWidth(article)))}}
 function save(){if(pending){say('二维码处理中，请完成后再保存落款。');return false}try{localStorage.setItem(key,JSON.stringify({schema:2,version:Theme.data.version,value:state}));return true}catch{say('本机存储未能保存。当前内容仍在，请导出落款模板备份。');return false}}
 let frame;function schedule(){if(frame)cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{frame=null;render()})}
 if(typeof ResizeObserver!=='undefined'){const observer=new ResizeObserver(schedule);articles.forEach(a=>observer.observe(a.parentElement))}else window.addEventListener('resize',schedule);
 document.getElementById('preview-width')?.addEventListener('change',schedule);document.querySelectorAll('[data-version-button]').forEach(b=>b.addEventListener('click',schedule));
 refresh();channelForm();render();if(migration)say(migration);
 return{render,save,serialize:()=>copy(state),restore(v){const next=checked(v);revision++;state=next;history=[];refresh();channelForm();render()},prepareExport(article){const old=article.querySelector('[data-component="end-section"]');if(state.enabled){article.querySelector('[data-component="brand-footer"]')?.remove();const clean=build(state,article.dataset.category||category(),article.dataset.version,false,contentWidth(articles.find(a=>a.dataset.version===article.dataset.version)||articles[0]));if(old)old.replaceWith(clean);else article.append(clean)}else{old?.remove();article.querySelector('[data-component="brand-footer"]')?.removeAttribute('hidden')}}};
}
window.SelfUiSignoff={create,build,checked,migrate};
})();
