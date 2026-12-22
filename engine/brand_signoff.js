/* 品牌版式与媒体适配的共用渲染器；不读存储、不依赖文章块或发布平台。 */
(()=>{'use strict';
const node=(tag,style={},text)=>{const e=document.createElement(tag);Object.assign(e.style,style);if(text!==undefined)e.textContent=text;return e};
const clone=v=>JSON.parse(JSON.stringify(v)),str=(v,f='')=>typeof v==='string'?v:f;
const safeUrl=v=>{try{const u=new URL(v);return ['https:','http:'].includes(u.protocol)&&u.hostname?u.href:''}catch{return ''}};
const signoffColors=(state,palette)=>palette?{accent:palette.ink,ink:palette.ink,text:palette.ink,rule:palette.gold,placeholder:palette.tint,hint:palette.ink}:{accent:state.color,ink:'#202124',text:'#444444',rule:state.color,placeholder:'#EFEDF6',hint:'#777777'};
function defaults(config){return{enabled:true,name:config.brand.name,english:config.brand.english,tagline:config.brand.slogan,footer:config.brand.footer,bio:config.brand.description,color:config.brandColor,adapter:'wechat',showQr:true,channels:config.defaultChannels.map((id,i)=>channel(config,id,'channel-'+i))}}
function channel(config,preset,id){const p=config.channelPresets.find(p=>p.id===preset)||config.channelPresets.at(-1);return{id,preset:p.id,label:p.name,enabled:true,showQr:true,image:'',imagePrepared:false,account:'',prompt:'',url:''}}
function checked(value,config){
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('落款模板无效');const out=defaults(config);
 for(const k of ['enabled','showQr'])if(typeof value[k]==='boolean')out[k]=value[k];
 for(const k of ['name','english','tagline','footer','bio'])out[k]=str(value[k],out[k]);
 if(/^#[0-9a-f]{6}$/i.test(value.color))out.color=value.color;
 if(Object.hasOwn(config.adapters,value.adapter))out.adapter=value.adapter;
 if(!Array.isArray(value.channels)||value.channels.length>config.limits.maxChannels)throw Error('渠道列表无效或超过'+config.limits.maxChannels+'项');
 const ids=new Set();out.channels=value.channels.map((v,i)=>{
  if(!v||typeof v!=='object')throw Error('渠道无效');let id=str(v.id,'channel-'+i);if(ids.has(id))id='channel-'+i+'-'+ids.size;ids.add(id);
  const c=channel(config,v.preset,id);for(const k of ['label','account','prompt','url'])c[k]=str(v[k],c[k]);
  for(const k of ['enabled','showQr','imagePrepared'])if(typeof v[k]==='boolean')c[k]=v[k];
  if(typeof v.image==='string'&&v.image.length<=config.limits.maxDataLength&&(!v.image||/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v.image)))c.image=v.image;
  return c;
 });return out;
}
function brandBlock(state,config,options={}){
 const s=config.style,colors=signoffColors(state,options.palette),root=node('section',{margin:'0',padding:'0',backgroundColor:'#FFFFFF',color:colors.ink});root.dataset.brandIdentity='true';
 const head=node('section',{margin:'0 0 22px',padding:'0 0 0 '+s.headingInset+'px',borderLeft:s.lineWidth+'px solid '+colors.rule,backgroundColor:'#FFFFFF'});
 head.append(node('p',{margin:'0 0 5px',fontSize:s.englishSize+'px',fontWeight:'500',lineHeight:'1.5',letterSpacing:s.englishSpacing+'px',color:colors.accent,webkitTextFillColor:colors.accent,overflowWrap:'anywhere'},state.english),node('p',{margin:'0',fontSize:s.nameSize+'px',fontWeight:'800',lineHeight:'1.25',letterSpacing:'0',color:colors.ink,webkitTextFillColor:colors.ink,overflowWrap:'anywhere'},state.name));
 root.append(head,node('p',{margin:'0 0 24px',fontSize:s.sloganSize+'px',lineHeight:'1.5',fontWeight:'600',letterSpacing:'.5px',color:colors.accent,webkitTextFillColor:colors.accent,whiteSpace:'pre-wrap'},state.tagline));
 if(state.bio.trim())root.append(node('p',{margin:'0 0 20px',fontSize:'13px',lineHeight:'1.7',color:options.palette?colors.text:colors.ink,whiteSpace:'pre-wrap'},state.bio));return root;
}
function mediaMatrix(state,config,{width=335,preview=false,palette}={}){
 const s=config.style,colors=signoffColors(state,palette),adapter=config.adapters[state.adapter],inner=Math.max(1,width-2*s.padding),enabled=state.channels.filter(c=>c.enabled);
 const useQr=c=>state.showQr&&adapter.mode==='qr'&&c.showQr;
 const visible=enabled.filter(c=>preview||((useQr(c)&&c.image)||c.account.trim()||c.prompt.trim()||(useQr(c)&&safeUrl(c.url))));
 const columns=Math.max(1,Math.min(adapter.maxColumns,visible.length||1,Math.floor((inner+s.gap)/(s.minCellWidth+s.gap))));
 const cellWidth=Math.max(1,(inner-s.gap*(columns-1))/columns),size=Math.min(s.maxQrSize,cellWidth);
 const root=node('section',{margin:'0',padding:'0',backgroundColor:'#FFFFFF'});root.dataset.brandMedia='true';root.dataset.columns=columns;
 if(!visible.length)return root;
 for(let at=0;at<visible.length;at+=columns){
  const table=node('table',{width:'100%',tableLayout:'fixed',borderCollapse:'collapse',border:'0',margin:at?s.rowGap+'px 0 0':'0',padding:'0'});table.setAttribute('role','presentation');table.setAttribute('border','0');table.setAttribute('cellspacing','0');table.setAttribute('cellpadding','0');const tr=node('tr');
  for(let col=0;col<columns;col++){
   if(col){const spacer=node('td',{width:s.gap+'px',padding:'0',border:'0',fontSize:'0'});spacer.setAttribute('aria-hidden','true');tr.append(spacer)}
   const c=visible[at+col],cell=node('td',{width:(cellWidth/inner*100)+'%',padding:'0',border:'0',verticalAlign:'top',textAlign:'center',overflowWrap:'anywhere'});tr.append(cell);if(!c)continue;cell.dataset.brandChannel=c.id;
   if(useQr(c)&&(preview||c.image)){
    const frame=node('section',{boxSizing:'border-box',width:size+'px',maxWidth:'100%',aspectRatio:'1 / 1',margin:'0 auto 9px',padding:c.image&&!c.imagePrepared?s.qrPadding+'px':'0',borderRadius:config.qrRadius+'px',overflow:'hidden',backgroundColor:'#FFFFFF'});frame.dataset.qrFrame='true';
    if(c.image){const img=node('img',{display:'block',width:'100%',height:'100%',objectFit:'contain',aspectRatio:'1 / 1',border:'0',borderRadius:c.imagePrepared?config.qrRadius+'px':'0',backgroundColor:'#FFFFFF'});img.src=c.image;img.alt=c.label+'二维码';frame.append(img)}
    else{Object.assign(frame.style,{height:size+'px',backgroundColor:colors.placeholder,color:colors.accent,fontSize:'12px',fontWeight:'600',lineHeight:size+'px'});frame.textContent='二维码';frame.dataset.signoffPlaceholder='true'}cell.append(frame);
   }
   cell.append(node('p',{margin:'0',fontSize:s.labelSize+'px',fontWeight:'700',lineHeight:'1.6',color:colors.ink,webkitTextFillColor:colors.ink},c.label));
   if(c.account.trim())cell.append(node('p',{margin:'5px 0 0',fontSize:'11px',lineHeight:'1.6',color:colors.text,whiteSpace:'pre-wrap'},c.account));
   if(c.prompt.trim())cell.append(node('p',{margin:'5px 0 0',fontSize:'11px',lineHeight:'1.6',color:colors.text,whiteSpace:'pre-wrap'},c.prompt));
   if(useQr(c)&&safeUrl(c.url)){const link=node('a',{display:'inline-block',marginTop:'5px',fontSize:'11px',lineHeight:'1.6',color:colors.accent,textDecoration:'underline'},'查看入口');link.href=safeUrl(c.url);link.rel='noopener noreferrer';cell.append(link)}
   if(preview&&!useQr(c)&&!c.account.trim()&&!c.prompt.trim()){const hint=node('p',{margin:'5px 0 0',fontSize:'11px',lineHeight:'1.6',color:colors.hint},'填写站内账号或关注提示');hint.dataset.signoffPlaceholder='true';cell.append(hint)}
  }
  const tbody=node('tbody');tbody.append(tr);table.append(tbody);root.append(table);
 }return root;
}
function render(state,config,options={}){
 const s=config.style,colors=signoffColors(state,options.palette),root=node('section',{boxSizing:'border-box',width:'100%',margin:'0',padding:s.padding+'px',border:'0',borderRadius:'0',boxShadow:'none',backgroundColor:'#FFFFFF',backgroundImage:'none',color:colors.ink,colorScheme:'only light',textAlign:'left',textIndent:'0',overflowWrap:'anywhere',wordBreak:'normal'});root.dataset.component='brand-signoff';
 root.append(brandBlock(state,config,options));
 const matrix=mediaMatrix(state,config,options);
 if(matrix.querySelector('[data-brand-channel]')){const divider=node('section',{margin:'0 0 20px',height:'1px',backgroundColor:colors.rule,opacity:'.35'});divider.dataset.brandDivider='true';root.append(divider,matrix)}
 if(state.footer.trim())root.append(node('p',{margin:'26px 0 0',fontSize:s.footerSize+'px',lineHeight:'1.7',fontWeight:'500',letterSpacing:s.footerSpacing+'px',color:colors.accent,webkitTextFillColor:colors.accent,whiteSpace:'pre-wrap'},state.footer));return root;
}
async function imageData(file,config){
 const limits=config.limits;if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>limits.maxInputBytes)throw Error('请上传2MB以内的PNG/JPG/WebP图片');
 const address=URL.createObjectURL(file);try{
  const image=new Image();image.src=address;try{await image.decode()}catch{throw Error('图片无法读取，请换用清晰的二维码图片')}
  const edge=Math.min(limits.maxImageEdge,Math.max(384,image.naturalWidth,image.naturalHeight)),canvas=document.createElement('canvas');canvas.width=canvas.height=edge;const ctx=canvas.getContext('2d');
  // 圆角只作用于带白色安全边的外画布，不裁二维码本身。
  const scale=edge/96,radius=Math.min(edge/2,config.qrRadius*scale),pad=Math.max(config.style.qrPadding*scale,radius*(1-Math.SQRT1_2)+1);
  ctx.beginPath();ctx.roundRect(0,0,edge,edge,radius);ctx.clip();ctx.fillStyle='#FFFFFF';ctx.fillRect(0,0,edge,edge);ctx.imageSmoothingEnabled=false;
  const ratio=Math.min((edge-2*pad)/image.naturalWidth,(edge-2*pad)/image.naturalHeight),w=image.naturalWidth*ratio,h=image.naturalHeight*ratio;ctx.drawImage(image,(edge-w)/2,(edge-h)/2,w,h);
  const result=canvas.toDataURL('image/png');if(result.length>limits.maxDataLength)throw Error('图片过大，请使用较小的清晰二维码图片');return result;
 }finally{URL.revokeObjectURL(address)}
}
window.SelfUiBrandSignoff={defaults,channel,checked,brandBlock,mediaMatrix,render,imageData,safeUrl,clone};
})();
