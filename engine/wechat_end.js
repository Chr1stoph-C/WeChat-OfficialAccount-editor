/* 可复用文章运营尾部：本地模板、真实入口；不提供支付或自动发布。 */
(()=>{'use strict';
const Theme=window.SelfUiTheme,config=Theme.data.endSection,copy=v=>JSON.parse(JSON.stringify(v));
const key=window.SelfUiAppearance.config.storagePrefix+'.wechatEnd.v1';
const node=(tag,css={},text)=>{const e=document.createElement(tag);Object.assign(e.style,css);if(text!==undefined)e.textContent=text;return e;};
const url=value=>{try{const parsed=new URL(value.trim());return ['http:','https:'].includes(parsed.protocol)&&parsed.hostname?parsed.href:''}catch{return ''}};
function checked(value){
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error('模板无效');const out=copy(config.defaults);
  for(const k of ['enabled','sopEnabled'])if(typeof value[k]==='boolean')out[k]=value[k];
  for(const k of ['name','english','tagline','bio','platformsTitle','platforms'])if(typeof value[k]==='string')out[k]=value[k];
  if(Object.hasOwn(config.profiles,value.profile))out.profile=value.profile;
  if(['general','paid'].includes(value.sopKind))out.sopKind=value.sopKind;
  for(const kind of ['general','paid'])if(value.sop?.[kind]){
    const v=value.sop[kind];for(const k of ['title','intro','cta'])if(typeof v[k]==='string')out.sop[kind][k]=v[k];
    if(Array.isArray(v.items)&&v.items.every(x=>typeof x==='string'))out.sop[kind].items=v.items;
  }
  if(Array.isArray(value.entries)&&value.entries.length===4)out.entries=value.entries.map((v,i)=>{
    if(!v||typeof v!=='object')throw Error('入口无效');const e=copy(out.entries[i]);
    if(typeof v.enabled==='boolean')e.enabled=v.enabled;
    for(const k of ['label','caption','url'])if(typeof v[k]==='string')e[k]=v[k];
    if(typeof v.image==='string'&&v.image.length<=config.image.maxDataLength&&(!v.image||/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v.image)))e.image=v.image;
    return e;
  });return out;
}
function rich(tag,value,p,css={}){
  const e=node(tag,{margin:'0',fontSize:'16px',lineHeight:'1.7',overflowWrap:'anywhere',whiteSpace:'pre-wrap',...css});
  const pattern=/\*\*([^*\n]+?)\*\*/g;let start=0,m;while((m=pattern.exec(value))){e.append(document.createTextNode(value.slice(start,m.index)),node('strong',{color:p.ink,fontWeight:'600'},m[1]));start=pattern.lastIndex}e.append(document.createTextNode(value.slice(start)));return e;
}
function build(state,category,version,preview,palette){
  const root=node('section',{boxSizing:'border-box',width:'100%',margin:'36px 0 0',textIndent:'0',textAlign:'left',overflowWrap:'anywhere',wordBreak:'normal'});root.dataset.component='end-section';
  if(!state.enabled){root.hidden=true;return root}
  const p=palette||Theme.palette(category),style=config.style,sop=state.sop[state.sopKind],inset=Theme.data.articleStyle.readingInset;
  const available=sop.intro.trim()||sop.items.some(x=>x.trim())||sop.cta.trim();
  if(state.sopEnabled&&(available||preview)){
    const intro=node('section',{margin:'0 '+inset+'px 28px'});intro.dataset.endSop=state.sopKind;
    if(available){
      intro.append(rich('h3',sop.title,p,{fontSize:style.sopTitleSize+'px',lineHeight:'1.5',fontWeight:'600',color:p.ink,marginBottom:'14px'}));
      if(sop.intro.trim())intro.append(rich('p',sop.intro,p,{color:'#333333',marginBottom:'14px'}));
      if(sop.items.some(x=>x.trim())){const list=node('ul',{padding:'0 0 0 22px',margin:'0 0 16px',color:'#333333'});for(const item of sop.items.filter(x=>x.trim()))list.append(rich('li',item,p,{marginBottom:'8px'}));intro.append(list)}
      if(sop.cta.trim())intro.append(rich('p',sop.cta,p,{fontWeight:'600',color:p.ink}));
    }else{const hint=node('p',{margin:'0',fontSize:'13px',lineHeight:'1.7',color:'#777777'},'服务介绍模板尚未填写；复制时不会输出这段提示。');hint.dataset.endPlaceholder='true';intro.append(hint)}
    root.append(intro);
  }
  root.append(node('p',{margin:'28px 0',textAlign:'center',fontSize:'14px',lineHeight:'1.5',fontStyle:'italic',letterSpacing:'2px',color:'#777777'},'— END —'));
  // 与原库共用三色顺序、45deg方向与色标；仅降低新END色面浓度。
  const panelInk=Theme.mix(p.ink,'#18232A',style.textShade),full=version==='full';
  const panel=node('section',{boxSizing:'border-box',width:'100%',padding:style.padding+'px',borderRadius:style.radius+'px',color:panelInk,backgroundColor:full?'#FFFFFF':Theme.mix('#FFFFFF',p.primary,style.simplePanelOpacity),backgroundImage:full?Theme.gradient(p,style.panelOpacity):'none'});panel.dataset.endPanel='true';
  panel.append(node('p',{margin:'0 0 10px',fontSize:'10px',lineHeight:'1.5',letterSpacing:'2px',textAlign:'center',color:panelInk},state.english),node('p',{margin:'0 0 10px',fontSize:style.titleSize+'px',lineHeight:'1.35',fontWeight:'600',letterSpacing:'1px',textAlign:'center',color:panelInk,overflowWrap:'anywhere'},state.name),node('p',{margin:'0 0 12px',fontSize:'14px',lineHeight:'1.7',textAlign:'center',color:panelInk,whiteSpace:'pre-wrap'},state.tagline));
  if(state.bio.trim())panel.append(node('p',{margin:'0 0 18px',fontSize:'13px',lineHeight:'1.7',textAlign:'center',color:panelInk,whiteSpace:'pre-wrap'},state.bio));
  const entries=state.entries.filter(e=>e.enabled&&(preview||e.image||url(e.url)));
  if(entries.length){
    const single=entries.length===1;
    const table=node('table',{boxSizing:'border-box',width:single?'70%':'100%',borderCollapse:'separate',borderSpacing:style.gap+'px',tableLayout:'fixed',border:'0',margin:'0 auto'});table.setAttribute('role','presentation');table.setAttribute('border','0');table.setAttribute('cellpadding','0');table.setAttribute('cellspacing',String(style.gap));
    const body=node('tbody');for(let at=0;at<entries.length;at+=2){const row=node('tr');for(const entry of entries.slice(at,at+2)){
      const cell=node('td',{boxSizing:'border-box',width:single?'100%':'50%',padding:'10px 6px',border:'0',borderRadius:style.qrRadius+'px',backgroundColor:'#FFFFFF',verticalAlign:'top',textAlign:'center',overflowWrap:'anywhere'});cell.dataset.endEntry='true';
      cell.append(node('p',{margin:'0 0 8px',fontSize:'11px',lineHeight:'1.5',fontWeight:'600',color:p.ink},entry.label));
      if(entry.image){const img=node('img',{display:'block',width:'100%',maxWidth:'100%',height:'auto',border:'0',margin:'0 auto 8px'});img.src=entry.image;img.alt=entry.label+'二维码';cell.append(img)}
      else if(preview){const hint=node('section',{boxSizing:'border-box',minHeight:'100px',padding:'24px 4px',margin:'0 0 8px',backgroundColor:Theme.mix('#FFFFFF',p.primary,.08),fontSize:'12px',lineHeight:'1.7',whiteSpace:'pre-wrap',color:p.ink},'在左侧添加\n自己的二维码');hint.dataset.endPlaceholder='true';cell.append(hint)}
      const label=url(entry.url)?node('a',{fontSize:'12px',lineHeight:'1.5',color:p.ink,textDecoration:'underline'},entry.caption||entry.label):node('p',{margin:'0',fontSize:'12px',lineHeight:'1.5',color:p.ink},entry.caption);
      if(label.tagName==='A'){label.href=url(entry.url);label.setAttribute('rel','noopener noreferrer');label.setAttribute('target','_blank')}cell.append(label);row.append(cell);
    }if(!single&&entries.slice(at,at+2).length===1)row.append(node('td',{width:'50%',border:'0',padding:'0'}));body.append(row)}table.append(body);panel.append(table);
  }
  if(state.platforms.trim()){
    const note=node('section',{margin:'18px 0 0',paddingTop:'14px',borderTop:'1px solid '+Theme.rgba(panelInk,.22),textAlign:'left',color:panelInk});note.dataset.endPlatforms='true';
    if(state.platformsTitle.trim())note.append(node('p',{margin:'0 0 4px',fontSize:style.platformsSize+'px',fontWeight:'600',lineHeight:'1.7',color:panelInk,whiteSpace:'pre-wrap'},state.platformsTitle));
    note.append(node('p',{margin:'0',fontSize:style.platformsSize+'px',lineHeight:'1.8',color:panelInk,whiteSpace:'pre-wrap'},state.platforms));panel.append(note);
  }
  root.append(panel);return root;
}
function create({mount,articles,category,say}){
  let state=copy(config.defaults);
  try{const saved=JSON.parse(localStorage.getItem(key)||'null');if(saved?.schema===1)state=checked(saved.value)}catch{say('尾部模板未能读取，原记录未改动；正文草稿仍保留。')}
  mount.className='block-composer end-controls';const summary=node('summary',{},'文章底部 · SOP / END');mount.append(summary);
  const form=node('div');mount.append(form);
  const checkbox=(label,id,value,change)=>{const row=node('label',{display:'flex',alignItems:'center',gap:'8px',margin:'14px 0 8px',fontSize:'13px'}),input=node('input',{display:'inline-block',width:'auto',margin:'0'});input.type='checkbox';input.id=id;input.checked=value;input.onchange=()=>change(input.checked);row.append(input,document.createTextNode(label));form.append(row);return input};
  const input=(label,id,value,change,multiline=false)=>{const row=node('label',{display:'block',margin:'12px 0 5px',fontSize:'12px'},label),field=node(multiline?'textarea':'input',{width:'100%',boxSizing:'border-box',padding:'9px 10px',font:'inherit',fontSize:'13px',lineHeight:'1.6',color:'#333333',border:'1px solid #DBDAE8',borderRadius:'8px',backgroundColor:'#FFFFFF'});field.id=id;if(multiline)field.rows=3;else field.type='text';field.value=value;field.oninput=()=>change(field.value);row.htmlFor=id;form.append(row,field);return field};
  const select=(label,id,options,value,change)=>{const row=node('label',{display:'block',margin:'12px 0 5px',fontSize:'12px'},label),pick=node('select',{width:'100%',padding:'9px',font:'inherit',fontSize:'13px'});pick.id=id;for(const [v,text]of options){const option=node('option',{},text);option.value=v;pick.append(option)}pick.value=value;pick.onchange=()=>change(pick.value);row.htmlFor=id;form.append(row,pick);return pick};
  const fields={},heads=[];const changed=()=>{state.entries.forEach((e,i)=>{if(heads[i])heads[i].textContent='入口 '+(i+1)+' · '+e.label});render();};
  fields.enabled=checkbox('在正文底部显示运营尾部','end-enabled',state.enabled,v=>{state.enabled=v;changed()});
  fields.profile=select('标题模板','end-profile',Object.entries(config.profiles).map(([id,p])=>[id,p.name]),state.profile,v=>{state.profile=v;const p=config.profiles[v];state.name=p.name;state.english=p.english;state.tagline=p.tagline;refresh();changed()});
  for(const [k,label]of [['name','尾部主标题'],['english','英文标签'],['tagline','副标题'],['bio','简短介绍']])fields[k]=input(label,'end-'+k,state[k],v=>{state[k]=v;changed()},k==='bio');
  fields.sopEnabled=checkbox('显示运营介绍 / 行动引导','end-sop-enabled',state.sopEnabled,v=>{state.sopEnabled=v;changed()});
  fields.sopKind=select('运营介绍用途','end-sop-kind',[['general','内容关注 · 当前使用'],['paid','服务介绍 · 未来启用']],state.sopKind,v=>{state.sopKind=v;refresh();changed()});
  for(const [k,label]of [['title','介绍标题'],['intro','介绍正文'],['items','要点（每行一项，可用 **重点**）'],['cta','最后的行动提示']])fields['sop-'+k]=input(label,'end-sop-'+k,k==='items'?state.sop[state.sopKind][k].join('\n'):state.sop[state.sopKind][k],v=>{state.sop[state.sopKind][k]=k==='items'?v.split('\n'):v;changed()},k!=='title');
  state.entries.forEach((entry,i)=>{
    const group=node('details',{margin:'16px 0'}),head=node('summary',{},'入口 '+(i+1)+' · '+entry.label);heads.push(head);group.append(head);form.append(group);
    // 控件建在相同表单中，再移入对应折叠组，保持一致的填写行为。
    const before=form.childNodes.length;
    fields['enabled-'+i]=checkbox('显示此入口','end-entry-enabled-'+i,entry.enabled,v=>{state.entries[i].enabled=v;changed()});
    for(const [k,label]of [['label','入口名称'],['caption','二维码下方文字'],['url','链接（可留空，填写完整 https:// 地址）']])fields[k+'-'+i]=input(label,'end-entry-'+k+'-'+i,entry[k],v=>{state.entries[i][k]=v;changed()});
    const file=node('input',{width:'100%',margin:'12px 0',fontSize:'12px'});file.type='file';file.accept='image/png,image/jpeg,image/webp';file.id='end-entry-image-'+i;file.setAttribute('aria-label','上传入口'+(i+1)+'的真实二维码');
    file.onchange=async()=>{const image=file.files?.[0];if(!image)return;try{state.entries[i].image=await readImage(image);render();say('已添加自己的二维码，请保存尾部模板，并在微信后台检查图片。')}catch(e){say(e.message)}finally{file.value=''}};form.append(file);
    const clear=node('button',{},'移除二维码');clear.type='button';clear.onclick=()=>{state.entries[i].image='';render()};form.append(clear);
    while(form.childNodes.length>before)group.append(form.childNodes[before]);
  });
  fields.platformsTitle=input('底部渠道说明的小标题（可留空）','end-platforms-title',state.platformsTitle,v=>{state.platformsTitle=v;changed()});
  fields.platforms=input('底部渠道说明（可换行）','end-platforms',state.platforms,v=>{state.platforms=v;changed()},true);
  const actions=node('div',{display:'flex',flexWrap:'wrap',gap:'8px',marginTop:'16px'});
  const action=(label,id,handler)=>{const b=node('button',{},label);b.type='button';b.id=id;b.onclick=handler;actions.append(b)};
  action('保存尾部模板','end-save',()=>{if(save())say('已保存尾部模板；当前浏览器中的三种写作模式共用这份模板。')});
  action('导出尾部模板','end-export',()=>{const link=node('a');link.href=URL.createObjectURL(new Blob([JSON.stringify({schema:1,value:state},null,2)],{type:'application/json'}));link.download='Self_Ui-END尾部模板.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)});
  const imported=node('input',{display:'none'});imported.type='file';imported.accept='application/json,.json';imported.id='end-import-file';imported.onchange=async()=>{try{const file=imported.files?.[0];if(!file)return;if(file.size>5000000)throw Error('模板文件过大');const data=JSON.parse(await file.text());if(data.schema!==1)throw Error('模板版本不支持');state=checked(data.value);refresh();render();say('尾部模板已导入；请检查自己的入口后保存。')}catch(e){say('未导入：'+e.message)}finally{imported.value=''}};
  action('导入尾部模板','end-import',()=>imported.click());form.append(actions,imported,node('p',{fontSize:'12px',lineHeight:'1.7',color:'#777777'},'二维码仅在本机处理；请使用自己的图片。未填写的占位提示不会复制。服务介绍默认不启用，请按真实情况填写。'));
  function refresh(){for(const k of ['name','english','tagline','bio','platformsTitle','platforms','profile','sopKind'])fields[k].value=state[k];fields.enabled.checked=state.enabled;fields.sopEnabled.checked=state.sopEnabled;for(const k of ['title','intro','items','cta'])fields['sop-'+k].value=k==='items'?state.sop[state.sopKind][k].join('\n'):state.sop[state.sopKind][k];state.entries.forEach((e,i)=>{fields['enabled-'+i].checked=e.enabled;heads[i].textContent='入口 '+(i+1)+' · '+e.label;for(const k of ['label','caption','url'])fields[k+'-'+i].value=e[k]})}
  function render(){for(const article of articles){article.querySelector('[data-component="end-section"]')?.remove();article.append(build(state,category(),article.dataset.version,true))}}
  function save(){try{localStorage.setItem(key,JSON.stringify({schema:1,value:state}));return true}catch{say('本机未能保存尾部模板。当前内容仍保留，请导出模板文件备份。');return false}}
  render();return{render,save,serialize:()=>copy(state),restore(value){const next=checked(value);state=next;refresh();render()},prepareExport(article){const old=article.querySelector('[data-component="end-section"]');if(!old)return;const clean=build(state,article.dataset.category||category(),article.dataset.version,false);if(state.enabled)old.replaceWith(clean);else old.remove()}};
}
async function readImage(file){
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>config.image.maxInputBytes)throw Error('请上传2MB以内的PNG/JPG/WebP二维码图片');
  const address=URL.createObjectURL(file);try{const image=new Image();image.src=address;await image.decode();const scale=Math.min(1,config.image.maxEdge/Math.max(image.naturalWidth,image.naturalHeight));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));const context=canvas.getContext('2d');context.imageSmoothingEnabled=false;context.fillStyle='#FFFFFF';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(image,0,0,canvas.width,canvas.height);const data=canvas.toDataURL('image/png');if(data.length>config.image.maxDataLength)throw Error('图片内容过大，请换用更小的清晰二维码图片');return data}finally{URL.revokeObjectURL(address)}
}
window.SelfUiEnd={create,build,checked};
})();
