/* 复制、下载共用的文字结构适配；不以此代替微信实际粘贴验收。 */
(()=>{'use strict';
const blocks='section,div,p,h1,h2,h3,h4,h5,h6,ul,ol,li,table,blockquote,header';
function normalize(root){
  for(const element of [root,...root.querySelectorAll('*')]){
    element.style.removeProperty('font-family');
    element.removeAttribute('class');element.removeAttribute('id');
    if(element.style.whiteSpace==='pre-wrap')element.style.whiteSpace='normal';
  }
  // 明确的 br 比依赖 white-space 保留纯文本换行更便于富文本编辑器继续处理。
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),texts=[];
  while(walker.nextNode())if(walker.currentNode.data.includes('\n'))texts.push(walker.currentNode);
  for(const text of texts){
    if(!text.data.trim())continue;
    const fragment=document.createDocumentFragment();text.data.split('\n').forEach((line,i)=>{if(i)fragment.append(document.createElement('br'));fragment.append(document.createTextNode(line));});text.replaceWith(fragment);
  }
  for(const paragraph of root.querySelectorAll('p,h1,h2,h3,li,blockquote')){
    if(!paragraph.textContent.trim()||[...paragraph.children].some(child=>child.matches(blocks)))continue;
    if(paragraph.children.length===1&&paragraph.firstElementChild.matches('span[leaf]'))continue;
    const leaf=document.createElement('span');leaf.setAttribute('leaf','');
    for(const property of ['font-size','font-weight','line-height','letter-spacing','color'])if(paragraph.style.getPropertyValue(property))leaf.style.setProperty(property,paragraph.style.getPropertyValue(property));
    leaf.append(...paragraph.childNodes);paragraph.append(leaf);
  }
  return root;
}
function createAssets({mount,config,active,prefix,say,copyHint}){
 const key=prefix+'.wechatDecorationUrls.v1';let urls={};
 const valid=value=>{try{const u=new URL(value.trim());if(u.protocol==='http:')u.protocol='https:';return u.protocol==='https:'&&u.hostname==='mmbiz.qpic.cn'&&u.pathname!=='/'&&!u.username&&!u.password?u.href:null}catch{return null}};
 try{const saved=JSON.parse(localStorage.getItem(key)||'{}');for(const [id,url]of Object.entries(saved||{}))if(config.themes[id]?.ornament&&typeof url==='string'&&valid(url))urls[id]=valid(url)}catch{}
 const summary=document.createElement('summary');summary.textContent='公众号云纹设置 · 可选';
 const hint=document.createElement('p');hint.textContent='不填也能复制正文。要同时复制云纹或下载带云纹的公众号正文，请为当前栏目设置一次图片地址。';
 const label=document.createElement('label');label.htmlFor='decoration-url';
 const input=document.createElement('input');input.id='decoration-url';input.type='url';input.placeholder='https://mmbiz.qpic.cn/…';
 const download=document.createElement('button');download.type='button';download.textContent='下载原云纹素材';
 const note=document.createElement('p');note.style.fontSize='12px';note.textContent='上传原云纹后，在公众号的该图片上右键复制图片地址。这里仅登记装饰图链接，不需要账号密钥，不能使用含标题文字的整张卡片图。';
 mount.append(summary,hint,label,input,download,note);
 const message=document.createElement('span');
 const manage=document.createElement('button');manage.type='button';
 function openSettings(){mount.open=true;input.focus();}
 manage.onclick=openSettings;
 copyHint.append(message,manage);
 function refreshHint(){
  const value=input.value.trim(),url=valid(value);
  message.textContent=url?'已设置公众号图片地址，复制时带云纹。':
   (value?'图片地址无效，':'未设置云纹地址，')+'复制保留正文排版，不含云纹。';
  manage.textContent=url?'修改地址':'设置云纹';
 }
 function refresh(show=true){
  const id=active(),p=config.themes[id];mount.hidden=!p?.ornament||!show;
  copyHint.hidden=mount.hidden;
  label.textContent=(p?.name||'')+' · 公众号图片地址';
  input.value=urls[id]||'';input.setCustomValidity('');refreshHint();
 }
 input.addEventListener('input',()=>{input.setCustomValidity('');refreshHint()});
 input.addEventListener('change',()=>{
  const id=active(),value=input.value.trim();input.setCustomValidity('');refreshHint();
  if(!value)delete urls[id];else{const url=valid(value);if(!url){input.setCustomValidity('请填写公众号图片素材的mmbiz.qpic.cn地址');say('素材地址无效，尚未保存。请使用不含标题的原云纹在公众号中的图片地址。');return}urls[id]=url;input.value=url}
  try{localStorage.setItem(key,JSON.stringify(urls));say(value?'已保存该色系的装饰图地址；标题、编号和原图未改。':'已清除此色系的装饰图地址。')}catch{say('当前浏览器无法保存素材地址，本次会话仍可使用。')}
 });
 download.onclick=()=>{const p=config.themes[active()];if(!p?.motif)return;const a=document.createElement('a');a.href=p.motif;a.download=p.asset.split('/').pop();a.click();say('已下载原云纹素材，不含标题文字；原文件未改动。')};
 function apply(clone,{clipboard=false}={}){
  const id=clone.dataset.appearance,p=config.themes[id];if(!p?.ornament||clone.dataset.version!=='full')return clone;
  const url=valid(id===active()?input.value:urls[id]||'');
  if(!url){
   if(!clipboard){
    openSettings();say('下载带云纹的公众号正文，请先填写「'+p.name+'」的图片地址。不填也可直接复制正文。');
    return null;
   }
   // 只处理剪贴板副本。不把本地装饰或丝绸纹理当作微信图片，也不碰用户插图和二维码。
   for(const ornament of clone.querySelectorAll('[data-classical-ornament]'))ornament.remove();
   if(p.texture)for(const panel of clone.querySelectorAll('[data-component="brand-header"],[data-component="chapter"],[data-chapter-badge]')){
    if(panel.style.backgroundImage.includes('data:image/svg+xml'))panel.style.backgroundImage='none';
   }
   return clone;
  }
  // 只替换资源地址，保持题头、编号、标题、背景层及原有布局结构。
  clone.querySelectorAll('[data-classical-ornament]').forEach(el=>el.style.backgroundImage='url("'+url+'")');
  return clone;
 }
 refresh();return{apply,refresh};
}
window.SelfUiExport={normalize,createAssets};
})();
