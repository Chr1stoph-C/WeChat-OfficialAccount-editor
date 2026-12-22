/* 古典公众号输出：正文为文字，题头/章节以PNG上传；不依赖公众号保留本地背景。 */
(()=>{'use strict';
const selector='[data-component="brand-header"],[data-component="chapter"]';
const enabled=article=>article.dataset.appearance&&article.dataset.appearance!=='modern'&&article.dataset.version==='full';
const safeName=value=>Array.from(value.replace(/[\\/:*?"<>|\u0000-\u001f]/g,'').trim()).slice(0,24).join('')||'章节';
const description=element=>element.dataset.component==='brand-header'?'品牌题头':((element.querySelector('[data-chapter-number]')?.textContent||'').trim()+' '+(element.querySelector('h1')?.textContent||'章节').trim()).trim();
const fileName=(element,index)=>String(index).padStart(2,'0')+'-'+safeName(description(element))+'.png';
const inlineImages=root=>[...root.querySelectorAll('img')].filter(image=>!image.dataset.wechatCardImage&&/^data:image\/(png|jpeg|webp);base64,/.test(image.getAttribute('src')||''));
const mediaName=(image,index)=>String(index).padStart(2,'0')+'-媒体-'+safeName(image.alt||'图片')+'.'+(image.src.startsWith('data:image/jpeg')?'jpg':image.src.startsWith('data:image/webp')?'webp':'png');
function marker(element,index){
 const row=document.createElement('p');row.style.cssText='margin:'+getComputedStyle(element).margin+';font-size:12px;line-height:1.7;color:#666666;';
 row.dataset.wechatImagePosition=fileName(element,index);row.textContent='【插入图片：'+fileName(element,index)+'】';return row;
}
function positions(clone){
 if(!enabled(clone))return clone;
 const components=[...clone.querySelectorAll(selector)];components.forEach((element,index)=>{
  const row=marker(element,index);row.style.margin=element.style.margin;element.replaceWith(row);
 });inlineImages(clone).forEach((image,index)=>{const name=mediaName(image,components.length+index),row=document.createElement('p');row.style.cssText='margin:0 0 9px;font-size:12px;line-height:1.7;color:#666666;';row.dataset.wechatImagePosition=name;row.textContent='【插入图片：'+name+'】';(image.closest('[data-qr-frame]')||image).replaceWith(row)});return clone;
}
function textTitles(clone){
 if(!enabled(clone))return clone;
 const skin=window.SelfUiAppearance.config.themes[clone.dataset.appearance];
 for(const element of clone.querySelectorAll(selector)){
  element.querySelectorAll('[data-classical-ornament]').forEach(ornament=>ornament.remove());
  Object.assign(element.style,{backgroundColor:skin.paper,backgroundImage:'none',border:'1px solid '+skin.gold,boxShadow:'none',padding:'14px 17px',minHeight:'0',position:'static',isolation:'auto',overflow:'visible',color:skin.ink});
  if(element.dataset.component==='chapter'){
   const heading=element.querySelector('h1'),number=element.querySelector('[data-chapter-number]')?.textContent.trim()||'';
   const label=document.createElement('p');label.style.cssText='margin:0 0 8px;font-size:10px;line-height:1.5;letter-spacing:1px;color:'+skin.ink+';';label.textContent='CHAPTER'+(number?' '+number:'');
   Object.assign(heading.style,{display:'block',width:'auto',margin:'0',color:skin.ink});
   element.replaceChildren(label,heading);
  }
  for(const text of element.querySelectorAll('p,h1,span,strong')){
   if(text.closest('[data-brand-dots]'))continue;
   Object.assign(text.style,{position:'static',zIndex:'auto',backgroundImage:'none',color:skin.ink,webkitTextFillColor:skin.ink,webkitTextStroke:'0',textShadow:'none'});
  }
 }
 return clone;
}
async function rasterize(source){
 const rect=source.getBoundingClientRect();if(rect.width<1||rect.height<1)throw Error('标题图片没有可用尺寸');
 const clone=source.cloneNode(true),originals=[source,...source.querySelectorAll('*')],copies=[clone,...clone.querySelectorAll('*')];
 for(let i=0;i<originals.length;i++){
  const css=getComputedStyle(originals[i]);for(const property of css)copies[i].style.setProperty(property,css.getPropertyValue(property));
  for(const attr of ['id','class','contenteditable','tabindex'])copies[i].removeAttribute(attr);
 }
 Object.assign(clone.style,{margin:'0',width:rect.width+'px',height:rect.height+'px',boxSizing:'border-box'});
 const wrapper=document.createElementNS('http://www.w3.org/1999/xhtml','div');wrapper.setAttribute('xmlns','http://www.w3.org/1999/xhtml');wrapper.style.cssText='width:'+rect.width+'px;height:'+rect.height+'px;margin:0;padding:0;';wrapper.append(clone);
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+rect.width+'" height="'+rect.height+'" viewBox="0 0 '+rect.width+' '+rect.height+'"><foreignObject x="0" y="0" width="100%" height="100%">'+new XMLSerializer().serializeToString(wrapper)+'</foreignObject></svg>';
 const image=new Image();image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);await image.decode();
 const canvas=document.createElement('canvas');canvas.width=Math.ceil(rect.width*2);canvas.height=Math.ceil(rect.height*2);
 const context=canvas.getContext('2d');context.scale(2,2);context.drawImage(image,0,0,rect.width,rect.height);
 return{data:canvas.toDataURL('image/png'),width:rect.width,height:rect.height};
}
async function prepare(article,clean){
 const clone=clean(article),assets=[];if(!enabled(clone))return{article:clone,assets};
 await document.fonts.ready;
 const host=document.createElement('div');host.style.cssText='position:fixed;left:-100000px;top:0;width:578px;pointer-events:none;';host.style.fontFamily=getComputedStyle(article).fontFamily;
 Object.assign(clone.style,{width:'100%',maxWidth:'none'});host.append(clone);document.body.append(host);
 try{
  window.SelfUiAppearance.layout(clone);
  for(const [index,element]of [...clone.querySelectorAll(selector)].entries()){
   const name=fileName(element,index),alt=description(element),margin=element.style.margin;
   const png=await rasterize(element);assets.push({name,alt,...png});
   const row=document.createElement('section');row.style.cssText='margin:'+margin+';padding:0;';
   const image=document.createElement('img');image.src=png.data;image.alt=alt;image.width=Math.round(png.width*2);image.height=Math.round(png.height*2);image.style.cssText='display:block;width:100%;max-width:100%;height:auto;border:0;';image.dataset.wechatCardImage=name;row.append(image);element.replaceWith(row);
  }
  const start=assets.length;for(const [index,image]of inlineImages(clone).entries()){await image.decode();const name=mediaName(image,start+index);assets.push({name,alt:image.alt,data:image.src,width:image.naturalWidth,height:image.naturalHeight});image.dataset.wechatMediaImage=name;}
  return{article:clone,assets};
 }finally{host.remove();}
}
const escape=value=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const page=(title,content)=>'<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+escape(title)+'</title><body style="margin:0;background:white;font-family:-apple-system,BlinkMacSystemFont,PingFang SC,sans-serif"><main style="max-width:375px;margin:auto">'+content+'</main></body></html>';
const encoder=new TextEncoder();
let crcTable;
function crc32(bytes){
 if(!crcTable)crcTable=Uint32Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0});
 let crc=0xffffffff;for(const byte of bytes)crc=crcTable[(crc^byte)&255]^(crc>>>8);return(crc^0xffffffff)>>>0;
}
function zip(entries){
 const locals=[],central=[];let offset=0,centralSize=0;
 for(const entry of entries){
  const name=encoder.encode(entry.name),data=typeof entry.data==='string'?encoder.encode(entry.data):entry.data,crc=crc32(data);
  const local=new Uint8Array(30+name.length),l=new DataView(local.buffer);
  l.setUint32(0,0x04034b50,true);l.setUint16(4,20,true);l.setUint16(6,0x800,true);l.setUint16(12,0x21,true);l.setUint32(14,crc,true);l.setUint32(18,data.length,true);l.setUint32(22,data.length,true);l.setUint16(26,name.length,true);local.set(name,30);locals.push(local,data);
  const header=new Uint8Array(46+name.length),c=new DataView(header.buffer);c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x800,true);c.setUint16(14,0x21,true);c.setUint32(16,crc,true);c.setUint32(20,data.length,true);c.setUint32(24,data.length,true);c.setUint16(28,name.length,true);c.setUint32(42,offset,true);header.set(name,46);central.push(header);centralSize+=header.length;offset+=local.length+data.length;
 }
 const end=new Uint8Array(22),e=new DataView(end.buffer);e.setUint32(0,0x06054b50,true);e.setUint16(8,entries.length,true);e.setUint16(10,entries.length,true);e.setUint32(12,centralSize,true);e.setUint32(16,offset,true);
 return new Blob([...locals,...central,end],{type:'application/zip'});
}
async function packageArticle(article,clean,title){
 const snapshot=clean(article),prepared=await prepare(article,()=>snapshot.cloneNode(true));if(!prepared.assets.length)throw Error('请先选择古典主题的完整视觉版');
 const preview=prepared.article.cloneNode(true);
 for(const image of preview.querySelectorAll('[data-wechat-card-image],[data-wechat-media-image]'))image.src='图片/'+(image.dataset.wechatCardImage||image.dataset.wechatMediaImage);
 const entries=[{name:'01-正文-粘贴到公众号.html',data:page(title,positions(snapshot).outerHTML)},{name:'02-完整效果-仅本地预览.html',data:page(title,preview.outerHTML)}];
 for(const asset of prepared.assets){const binary=atob(asset.data.split(',')[1]);entries.push({name:'图片/'+asset.name,data:Uint8Array.from(binary,c=>c.charCodeAt(0))});}
 const instructions='公众号图文素材包\n\n1. 打开“01-正文-粘贴到公众号.html”，复制正文到公众号。\n2. 按【插入图片：文件名】标记，在公众号“图片→本地上传”选择“图片”文件夹中同名图片，插入后删除该标记。\n3. 保存微信草稿并手机预览。\n\n“02-完整效果-仅本地预览.html”用于检查完整视觉，不代表直接复制本地图片就能上传。\n品牌题头和一级章节生成为PNG，其余正文保持文字；已有二维码等本地图片原样附带。图片标题需回本地编辑器修改后重新生成。\n原编辑器稿件未改动。本工具没有上传图片、调用微信账号或发布文章。\n';
 entries.unshift({name:'使用说明.txt',data:instructions});
 return{blob:zip(entries),assets:prepared.assets};
}
window.SelfUiWechatMedia={enabled,positions,textTitles,prepare,rasterize,packageArticle};
})();
