(()=>{'use strict';
const Theme=window.SelfUiTheme;
const palettes=Theme.data.categories;
const status=document.getElementById('copy-status');
const title=document.getElementById('article-title');
const articles=[document.getElementById('article-full'),document.getElementById('article-simple')];
let editing=false;
let currentCategory=articles[0].dataset.category;
const appearanceConfig=window.SelfUiAppearance.config;
const appearance=window.SelfUiAppearance.create({articles});
const classicalOnly=appearanceConfig.edition==='classical';
const classicalChoices=Object.entries(appearanceConfig.themes).filter(([id])=>id!=='modern');
const storagePrefix=appearanceConfig.storagePrefix;
document.title=Theme.data.brand.nameCN+' · 微信公众号文章写作';
document.querySelector('.eyebrow').textContent=Theme.data.brand.nameEN+' / WECHAT TEST';
document.querySelector('.guide h2').innerHTML='微信公众号<br>文章写作与排版';
document.querySelector('.guide .muted').innerHTML='选择文章栏目，在预览里编辑文字。<br>复制或下载排版后，到公众号保存草稿。';
title.removeAttribute('readonly');

const modeWrap=document.createElement('section');modeWrap.className='writing-mode-panel';
modeWrap.innerHTML='<label for="writing-mode">写作模式</label><select id="writing-mode" aria-label="写作模式"></select><p id="writing-mode-description" class="mode-description"></p><p id="writing-mode-structure" class="mode-structure"></p><button type="button" id="insert-mode-outline">插入本模式提纲</button><p class="mode-hint">三个模式各自保留稿件；切换不会自动改写文章。</p>';
document.querySelector('.version-list').before(modeWrap);
const modeSelect=document.getElementById('writing-mode');
for(const [id,mode]of Object.entries(Theme.data.writingModes.modes)){const o=document.createElement('option');o.value=id;o.textContent=mode.name;modeSelect.append(o);}
modeSelect.value=Theme.data.writingModes.default;
const modeLabel=document.createElement('span');modeLabel.id='writing-mode-label';document.querySelector('.preview-label').prepend(modeLabel);
const themeWrap=document.createElement('div');
themeWrap.innerHTML='<label for="writing-theme">文章栏目 · '+(classicalOnly?'古典':classicalChoices.length?'现代 / 古典':'现代')+'</label><select id="writing-theme" aria-label="文章栏目" style="width:100%;padding:11px 12px;border:1px solid #DBDAE8;border-radius:10px;background:#FFF;color:#35374F;font:inherit"></select><p class="mode-hint">可直接在右侧预览中编辑正文。</p>';
document.querySelector('.version-list').before(themeWrap);
const select=document.getElementById('writing-theme');
function addChoices(label,items){const group=document.createElement('optgroup');group.label=label;for(const [id,name]of items){const o=document.createElement('option');o.value=id;o.textContent=name;group.append(o)}select.append(group);}
if(!classicalOnly)addChoices('现代 · 栏目',Object.entries(palettes).map(([id,p])=>[id,'现代 · '+p.name]));
if(classicalChoices.length)addChoices('古典 · 纹样色系',classicalChoices.map(([id,p])=>[id,p.name]));
if(select.options.length>1)themeWrap.querySelector('.mode-hint').textContent='切换主题只改变排版，文章内容保持不变。';
const widthWrap=document.createElement('section');widthWrap.className='writing-mode-panel';
widthWrap.innerHTML='<label for="preview-width">预览宽度 · 复制正文仍自适应</label><select id="preview-width"><option value="375">手机阅读参考 · 375px</option><option value="578">公众号编辑区参考 · 578px</option></select><label><input id="show-preview-title" type="checkbox" style="display:inline-block;width:auto;padding:0;margin:0 6px 0 0">显示独立文章标题（正文复制不包含）</label>';
themeWrap.after(widthWrap);
const widthSelect=document.getElementById('preview-width');
function applyWidth(value){const width=value==='578'?'578':'375';widthSelect.value=width;document.documentElement.classList.toggle('preview-wide',width==='578');document.documentElement.style.setProperty('--preview-width',width+'px');document.getElementById('preview-width-label').textContent=width+'px '+(width==='375'?'手机':'编辑区')+'参考';}
try{applyWidth(localStorage.getItem(storagePrefix+'.wechatPreviewWidth.v1'));}catch(e){applyWidth('375');}
widthSelect.onchange=()=>{applyWidth(widthSelect.value);try{localStorage.setItem(storagePrefix+'.wechatPreviewWidth.v1',widthSelect.value);}catch(e){}};
const showTitle=document.getElementById('show-preview-title');
function applyTitleVisibility(){for(const article of articles)article.querySelector('[data-component="article-title"]').hidden=!showTitle.checked;}
showTitle.onchange=applyTitleVisibility;applyTitleVisibility();
const extra=document.createElement('div');extra.className='actions';
extra.innerHTML='<button type="button" id="edit-text" aria-pressed="false">编辑正文</button><button type="button" id="save-draft">保存本机草稿</button><button type="button" id="download-html">下载公众号正文</button><button type="button" id="download-preview">下载完整预览</button>';
status.after(extra);
const activeArticle=()=>articles.find(a=>!a.parentElement.hidden);
function mediaControls(){assets?.refresh(window.SelfUiWechatMedia.enabled(activeArticle()));}
document.querySelectorAll('[data-version-button]').forEach(button=>button.addEventListener('click',mediaControls));
const help=document.createElement('p');help.className='muted';help.style.fontSize='12px';
help.textContent='可新增、移动或删除内容块。加粗写成 **文字**，离开输入框或点“完成编辑”后显示栏目色强调。';
extra.after(help);
const mediaHint=document.createElement('p');mediaHint.id='copy-decoration-hint';mediaHint.hidden=true;
document.getElementById('copy-body').closest('.actions').before(mediaHint);
document.getElementById('copy-body').setAttribute('aria-describedby',mediaHint.id);
const badge=document.createElement('p');badge.id='build-version';badge.className='muted';badge.style.fontSize='11px';
badge.textContent='编辑器版本 '+Theme.data.version;document.querySelector('.guide').append(badge);
const editorStyle=document.createElement('style');
editorStyle.textContent='[data-edit-key][contenteditable]{outline:1px dashed var(--topic-primary);outline-offset:3px;cursor:text}#writing-theme:focus,#writing-theme:focus-visible{outline:3px solid var(--topic-primary);outline-offset:3px}';
document.head.append(editorStyle);

const modernNotice=document.querySelector('.notice').innerHTML;
let blocks;
let background,modes,endSection,assets;
function startEditing(){
  editing=true;const button=document.getElementById('edit-text');button.setAttribute('aria-pressed','true');button.textContent='完成编辑';
}
function applyTheme(id){
  currentCategory=id=Theme.category(id);const p=Theme.setPage(id);select.value=appearance.active==='modern'?id:appearance.active;
  for(const article of articles)Theme.paintArticle(article,id);
  const box=document.querySelector('.palette');box.replaceChildren();
  const heading=document.createElement('strong');heading.textContent=p.name+'色卡';box.append(heading,document.createElement('br'));
  for(const k of ['primary','secondary','tertiary']){const chip=document.createElement('span');chip.className='chip';chip.style.backgroundColor=p[k];box.append(chip,document.createTextNode(p[k]+' '));}
  box.append(document.createElement('br'),document.createTextNode('H1/H2/H3、章节装饰、卡片与加粗同步栏目色；开头与结尾品牌标识保留品牌色。'));
  if(appearance.active!=='modern'){const skin=window.SelfUiAppearance.palette();heading.textContent=appearanceConfig.themes[appearance.active].name;for(const [i,chip]of [...box.querySelectorAll('.chip')].entries()){const color=[skin.primary,skin.secondary,skin.gold][i];chip.style.backgroundColor=color;chip.nextSibling.textContent=color+' ';}box.lastChild.textContent='标题、引用、列表和卡片随本套色系；编号与标题保留文字，纹样单独留白。';}
  document.querySelector('.notice').innerHTML=appearance.active==='modern'?modernNotice:'<strong>沿用原结构：标题、编号保持可编辑文字，配色随栏目。</strong>可直接复制正文。带云纹复制需设置对应的公众号图片地址。粘贴后请保存草稿并用手机预览。';
  background?.apply();
  endSection?.render();
  mediaControls();
}
function finishEditing(){
  editing=false;const button=document.getElementById('edit-text');button.setAttribute('aria-pressed','false');button.textContent='编辑正文';
  blocks.finish();
}
function cleanArticle(article,{includeTitle=false,block=null}={}){
  // 只借用外层的主题和版本信息。保留原稿中的章节编号，不重新排版整篇。
  const clone=article.cloneNode(!block);clone.removeAttribute('id');
  if(block)clone.append(block.cloneNode(true));
  for(const heading of clone.querySelectorAll('[data-block-type="h3"]'))if(!heading.textContent.trim())heading.remove();
  if(!block)endSection?.prepareExport(clone);
  if(!includeTitle)clone.querySelector('[data-component="article-title"]')?.remove();
  else clone.querySelector('[data-component="article-title"]')?.removeAttribute('hidden');
  const editorAttrs=['contenteditable','tabindex','data-edit-key','data-edit-mode','data-field-index','data-placeholder','data-block-id','data-block-type','data-selected','data-editing','data-base-style','data-raw-edit'];
  for(const element of [clone,...clone.querySelectorAll('*')])for(const attr of editorAttrs)element.removeAttribute(attr);
  return window.SelfUiExport.normalize(clone);
}
function copyArticle(article){return assets.apply(cleanArticle(article),{clipboard:true});}
function plainText(article,block=null){
  const clean=cleanArticle(article,{block}),host=document.createElement('div');
  Object.assign(host.style,{position:'absolute',left:'-10000px',top:'0',width:article.getBoundingClientRect().width+'px',pointerEvents:'none'});host.setAttribute('aria-hidden','true');host.append(clean);document.body.append(host);
  try{
    if(block){
      const item=clean.firstElementChild;
      if(item.matches('hr'))return '---';
      if(item.matches('ul,ol'))return [...item.children].map((li,i)=>
        (item.matches('ul')?'- ':(i+1)+'. ')+li.innerText).join('\n');
      if(item.querySelector('h1'))return item.querySelector('h1').innerText;
    }
    return clean.innerText.replace(/^\n+/,'');
  }finally{host.remove()}
}
function clipboardBody(article){
  const clone=copyArticle(article);
  let message='已复制当前版本的富文本正文。请到公众号正文区域普通粘贴。';
  if(window.SelfUiWechatMedia.enabled(clone)){
    message=clone.querySelector('[data-classical-ornament]')?
      '已复制原结构可编辑正文，含公众号云纹。粘贴后请用手机预览。':
      '已复制排版正文，不含云纹。标题和编号可编辑，原稿未改。';
  }
  return {html:clone.outerHTML,plain:plainText(article),message};
}
function clipboardBlock(article,block){
  const fields=block.matches('[data-field-index]')?[block]:block.querySelectorAll('[data-field-index]');
  if(block.dataset.blockType!=='divider'&&![...fields].some(field=>field.textContent.trim()))return null;
  const clone=cleanArticle(article,{block});
  const hasOrnament=!!clone.querySelector('[data-classical-ornament]');
  assets.apply(clone,{clipboard:true});
  const note=hasOrnament&&!clone.querySelector('[data-classical-ornament]')?'，未设置有效地址，本次不含云纹':'';
  return {html:clone.firstElementChild.outerHTML,plain:plainText(article,block),
    message:'已复制'+blocks.names[block.dataset.blockType]+note+'。可直接粘贴到公众号正文。'};
}
const stillSelected=(article,block)=>activeArticle()===article&&article.contains(block)&&block.hasAttribute('data-selected');
let selectedBody=null;
function armSelection(article,range,block=null){selectedBody={article,block,range:range.cloneRange()};}
function selectBody(article){
  const range=document.createRange();range.selectNodeContents(article);
  const heading=article.querySelector('[data-component=article-title]');
  if(heading)range.setStartAfter(heading);
  armSelection(article,range);
  const selection=getSelection();selection.removeAllRanges();selection.addRange(range);
}
function writeEvent(event,body){
  if(!event.clipboardData)return false;
  event.clipboardData.setData('text/html',body.html);
  event.clipboardData.setData('text/plain',body.plain);
  event.preventDefault();return true;
}
document.addEventListener('copy',event=>{
  if(event.defaultPrevented||document.activeElement?.matches('input,textarea,[contenteditable]'))return;
  const selection=getSelection();
  if(!selectedBody||selectedBody.article!==activeArticle()||!event.clipboardData||!selection.rangeCount)return;
  const range=selection.getRangeAt(0);
  if(range.compareBoundaryPoints(Range.START_TO_START,selectedBody.range)!==0||range.compareBoundaryPoints(Range.END_TO_END,selectedBody.range)!==0)return;
  const {article,block}=selectedBody;
  if(block&&!stillSelected(article,block))return;
  const body=block?clipboardBlock(article,block):clipboardBody(article);
  if(!body){event.preventDefault();return;}
  if(writeEvent(event,body))(block?blockStatus:status).textContent=body.message;
});
document.getElementById('select-body').addEventListener('click',()=>{
  finishEditing();selectBody(activeArticle());status.textContent='正文已选中。按 ⌘C / Ctrl+C 复制。';
});
async function writeBody(article,body,block=null){
  if(navigator.clipboard?.write&&typeof ClipboardItem!=='undefined'){
    try{
      await navigator.clipboard.write([new ClipboardItem({
        'text/html':new Blob([body.html],{type:'text/html'}),
        'text/plain':new Blob([body.plain],{type:'text/plain'})
      })]);
      return true;
    }catch{/* 本地文件的剪贴板权限可能被拒绝，改用同一份富文本。 */}
  }
  if(block){
    // 权限被拒时只选择本块，避免手动复制误带整篇。
    if(!stillSelected(article,block))return false;
    const range=document.createRange();range.selectNode(block);
    armSelection(article,range,block);
    const selection=getSelection();selection.removeAllRanges();selection.addRange(range);
  }else selectBody(article);
  let handled=false;
  const handler=event=>{handled=writeEvent(event,body)};
  document.addEventListener('copy',handler,true);
  try{return document.execCommand('copy')&&handled}
  catch{return false}
  finally{document.removeEventListener('copy',handler,true)}
}
document.getElementById('copy-body').addEventListener('click',async()=>{
  try{
    finishEditing();
    const article=activeArticle(),body=clipboardBody(article);
    status.textContent='正在复制正文…';
    status.textContent=await writeBody(article,body)?body.message:'自动复制未成功，正文已选中。请按 ⌘C / Ctrl+C。';
  }catch{
    status.textContent='正文未复制。请重新选中正文后按 ⌘C / Ctrl+C。';
  }
});
const composer=document.createElement('section');composer.className='block-composer';help.after(composer);
blocks=window.SelfUiBlocks.create({articles,mount:composer,category:()=>currentCategory,mode:()=>modeSelect.value,say:text=>status.textContent=text,onEdit:startEditing});
const blockStatus=document.getElementById('block-copy-status');
for(const button of document.querySelectorAll('[data-version-button]')){
  button.addEventListener('click',()=>{blockStatus.textContent='';});
}
document.getElementById('copy-block').addEventListener('click',async()=>{
  const article=activeArticle(),block=article.querySelector('[data-block-id][data-selected]');
  if(!block)return;
  try{
    if(block.contains(document.activeElement))document.activeElement.blur();
    const body=clipboardBlock(article,block);
    if(!body){blockStatus.textContent='本块还没有内容，剪贴板未更改。';return;}
    blockStatus.textContent='正在复制…';
    const success=await writeBody(article,body,block);
    if(stillSelected(article,block))blockStatus.textContent=success?body.message:'本块已选中，请按 ⌘C 或 Ctrl+C 复制。';
  }catch{
    blockStatus.textContent='本块未复制，请重新点选右侧内容后再试。';
  }
});
const backgroundMount=document.createElement('details');document.querySelector('.version-list').after(backgroundMount);
background=window.SelfUiBackground.create({mount:backgroundMount,articles,category:()=>currentCategory,say:text=>status.textContent=text});
const assetMount=document.createElement('details');backgroundMount.after(assetMount);
assets=window.SelfUiExport.createAssets({mount:assetMount,copyHint:mediaHint,config:appearanceConfig,active:()=>appearance.active,prefix:storagePrefix,say:text=>status.textContent=text});
const initial=articles[0].dataset.category;applyTheme(initial);
modes=window.SelfUiModes.create({select:modeSelect,blocks,title,background,appearance,storagePrefix,category:()=>currentCategory,applyTheme,finishEditing,say:text=>status.textContent=text});
const endMount=document.createElement('details');backgroundMount.after(endMount);
endSection=window.SelfUiSignoff.create({mount:endMount,articles,category:()=>currentCategory,say:text=>status.textContent=text});
window.SelfUiWriting={applyTheme,cleanArticle,copyArticle,plainText,armSelection,finishEditing,blocks,background,appearance,modes,end:endSection,assets};
select.addEventListener('change',()=>{const next=select.value;finishEditing();appearance.restore(palettes[next]?'modern':next);applyTheme(palettes[next]?next:currentCategory);status.textContent='已切换'+select.selectedOptions[0].textContent+'；原文与Markdown结构保持不变，请保存本机草稿。';});
title.addEventListener('input',()=>document.querySelectorAll('.article-title-preview').forEach(e=>e.textContent=title.value));
document.getElementById('edit-text').addEventListener('click',()=>{
  if(editing){finishEditing();status.textContent='编辑已完成，可保存、复制或下载。';return;}
  startEditing();blocks.setEditing(true);status.textContent='点击右侧内容即可编辑；正文按 Enter 新增一段，也可用“新增写作框”。';
});
document.getElementById('save-draft').addEventListener('click',()=>{
  modes.save();
  if(endSection.save())status.textContent+=' 尾部模板已保存。';
});
async function download(includeTitle){
  finishEditing();const article=activeArticle();
  const button=document.getElementById(includeTitle?'download-preview':'download-html');button.disabled=true;
  const styleName=appearance.active==='modern'?palettes[currentCategory].name:appearanceConfig.themes[appearance.active].name;
  const capturedTitle=title.value;
  const offer=(blob,name)=>{const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
  try{
  const clone=includeTitle?cleanArticle(article,{includeTitle}):assets.apply(cleanArticle(article));if(!clone)return;
  const safeTitle=capturedTitle.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const html='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="self-ui-version" content="'+Theme.data.version+'"><title>'+safeTitle+'</title><body style="margin:0;background:#fff;font-family:-apple-system,BlinkMacSystemFont,PingFang SC,sans-serif"><main style="max-width:'+widthSelect.value+'px;margin:auto">'+clone.outerHTML+'</main></body></html>';
  offer(new Blob([html],{type:'text/html;charset=utf-8'}),Theme.data.brand.nameCN+'-'+modes.active.toUpperCase()+'-'+styleName+(includeTitle?'-完整预览.html':'-公众号正文.html'));status.textContent=includeTitle?'已下载原结构本地预览，标题和编号仍为文字；本地显示不代表微信验收通过。':'已下载原结构可编辑HTML；请在公众号改字、保存重开并手机预览后核对。';
  }catch(error){status.textContent='未能生成：'+error.message+'。可使用Chrome重试，或选择简化兼容版。';}finally{button.disabled=false;}
}
document.getElementById('download-html').addEventListener('click',()=>download(false));
document.getElementById('download-preview').addEventListener('click',()=>download(true));
})();
