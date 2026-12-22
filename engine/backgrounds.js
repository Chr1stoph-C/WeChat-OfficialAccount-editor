/* 共享背景：正文与页面分别设置，全部输出为具体内联样式。 */
(()=>{'use strict';
const Theme=window.SelfUiTheme,config=Theme.data.backgrounds;
const clone=value=>JSON.parse(JSON.stringify(value));
const imagePattern=/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
function defaults(target){return{preset:target==='article'?config.defaultArticle:config.defaultPage,color:config.defaultColor,image:'',imageName:'',wash:config.imageWash};}
function sanitize(value,target){
  const result=defaults(target);if(!value||typeof value!=='object')return result;
  if(Object.hasOwn(config.presets,value.preset))result.preset=value.preset;
  if(/^#[0-9a-f]{6}$/i.test(value.color||''))result.color=value.color;
  if(typeof value.image==='string'&&value.image.length<=config.maxImageDataLength&&imagePattern.test(value.image))result.image=value.image;
  if(typeof value.imageName==='string')result.imageName=value.imageName.slice(0,160);
  if(Number.isFinite(Number(value.wash)))result.wash=Math.min(98,Math.max(55,Number(value.wash)));
  return result;
}
function styles(state,p,simple=false){
  let color='#FFFFFF',image='none',size='auto',position='center top';
  if(state.preset==='paper')color=config.paperColor;
  if(state.preset==='color')color=state.color;
  if(state.preset==='mist'){
    color=Theme.mix('#FFFFFF',p.primary,.025);
    if(!simple)image='radial-gradient(ellipse at 5% 0%,'+Theme.rgba(p.primary,.13)+' 0%,transparent 55%),radial-gradient(ellipse at 100% 35%,'+Theme.rgba(p.secondary,.1)+' 0%,transparent 60%),radial-gradient(ellipse at 10% 100%,'+Theme.rgba(p.tertiary,.24)+' 0%,transparent 55%)';
  }
  if(state.preset==='image'&&state.image&&!simple){
    const wash=state.wash/100;image='linear-gradient('+Theme.rgba('#FFFFFF',wash)+','+Theme.rgba('#FFFFFF',wash)+'),url("'+state.image+'")';size='cover';
  }
  return{backgroundColor:color,backgroundImage:image,backgroundSize:size,backgroundPosition:position,backgroundRepeat:'no-repeat',backgroundAttachment:'scroll'};
}
function create({mount,articles=[],page=document.body,category,say,storageKey=null}){
  const hasArticle=articles.length>0;let state={article:defaults('article'),page:defaults('page')},revision=0;
  mount.classList.add('background-panel');
  mount.innerHTML='<summary>背景设置'+(hasArticle?' · 正文 / 编辑页':' · 主页')+'</summary><div class="background-options">'+(hasArticle?'<label for="background-target">设置位置</label><select id="background-target"><option value="article">公众号正文</option><option value="page">编辑页面</option></select>':'')+'<label for="background-preset">背景样式</label><select id="background-preset"></select><div id="background-color-row"><label for="background-color">背景颜色</label><input id="background-color" type="color" aria-label="自定义背景颜色"></div><div id="background-image-row"><label for="background-file">选择本地图片</label><input id="background-file" type="file" accept="image/png,image/jpeg,image/webp"><p id="background-image-name" class="background-hint"></p><label for="background-wash">白色柔化 <output id="background-wash-value"></output></label><input id="background-wash" type="range" min="55" max="98" step="1"></div><button type="button" id="background-reset">恢复栏目柔光</button><p class="background-hint">'+(hasArticle?'正文和编辑页分别设置。简化兼容版使用纯色底；微信中的背景效果仍需手机预览。':'背景跟随当前栏目；自定义图片只保存在本浏览器。')+'</p></div>';
  if(!document.getElementById('self-ui-background-css')){
    const css=document.createElement('style');css.id='self-ui-background-css';
    css.textContent='.background-panel{font-size:13px;color:#656675;margin:16px 0}.background-panel>summary{cursor:pointer;color:var(--topic-ink)}.background-options{margin-top:10px;padding:14px;border:1px solid #E3E2ED;border-radius:12px;background:#FFFFFFEE}.background-options label{display:block;font-size:12px;margin:10px 0 5px;color:#666674}.background-options select{display:block;width:100%;min-width:0;padding:9px;border:1px solid #DBDAE8;border-radius:9px;font:inherit;background:#FFF;color:var(--topic-ink)}.background-options input{max-width:100%;font:inherit}.background-options input[type=color]{width:100%;height:38px;padding:3px;border:1px solid #DBDAE8;border-radius:8px}.background-options input[type=file]{width:100%;font-size:12px}.background-options input[type=range]{width:100%;padding:0;accent-color:var(--topic-ink)}.background-options button{margin-top:10px;padding:8px 10px;border:1px solid #DBDAE8;border-radius:9px;color:var(--topic-ink);background:#FFF;font:inherit;cursor:pointer}.background-hint{font-size:12px;line-height:1.6;color:#777787;margin:8px 0 0}.background-panel [hidden]{display:none!important}.background-options :focus-visible{outline:3px solid var(--topic-primary);outline-offset:2px}';document.head.append(css);
  }
  const find=id=>mount.querySelector('#'+id),target=()=>hasArticle?find('background-target').value:'page';
  for(const [id,preset]of Object.entries(config.presets)){const option=document.createElement('option');option.value=id;option.textContent=preset.name;find('background-preset').append(option);}
  function apply(){
    const p=Theme.palette(category());Object.assign(page.style,styles(state.page,p));
    for(const article of articles){Object.assign(article.style,styles(state.article,p,article.dataset.version==='simple'),window.SelfUiAppearance?.backgroundStyle(state.article)||{});article.dataset.background=state.article.preset;}
  }
  function refresh(){
    const current=state[target()];find('background-preset').value=current.preset;find('background-color').value=current.color;
    find('background-wash').value=current.wash;find('background-wash-value').textContent=current.wash+'%';
    find('background-color-row').hidden=current.preset!=='color';find('background-image-row').hidden=current.preset!=='image';
    find('background-image-name').textContent=current.image?current.imageName||'已选择背景图片':'尚未选择图片，当前显示白底。';
  }
  function persist(){if(storageKey)try{localStorage.setItem(storageKey,JSON.stringify({page:state.page}));}catch(e){say('背景已应用，但本浏览器未能保存。');}}
  function changed(){apply();refresh();persist();}
  if(hasArticle)find('background-target').onchange=refresh;
  find('background-preset').onchange=()=>{revision++;state[target()].preset=find('background-preset').value;changed();say('已更新'+(target()==='article'?'正文':'页面')+'背景。');};
  find('background-color').oninput=()=>{state[target()].color=find('background-color').value;changed();};
  find('background-wash').oninput=()=>{state[target()].wash=Number(find('background-wash').value);changed();};
  find('background-reset').onclick=()=>{revision++;state[target()]=defaults(target());changed();say('已恢复跟随当前栏目色卡的柔光背景。');};
  find('background-file').onchange=async()=>{
    const input=find('background-file'),file=input.files?.[0],dest=target(),token=++revision;input.value='';if(!file)return;
    if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>config.maxInputBytes){say('请选择 10MB 以内的 PNG、JPG 或 WebP 图片。');return;}
    const url=URL.createObjectURL(file);
    try{
      const image=new Image();await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=reject;image.src=url;});
      if(token!==revision)return;
      const scale=Math.min(1,config.maxImageEdge/Math.max(image.naturalWidth,image.naturalHeight)),canvas=document.createElement('canvas');
      canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
      const context=canvas.getContext('2d');context.fillStyle='#FFFFFF';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(image,0,0,canvas.width,canvas.height);
      let data='',quality=.84;while(quality>=.3){data=canvas.toDataURL('image/jpeg',quality);if(data.length<=config.maxImageDataLength)break;quality-=.12;}
      if(data.length>config.maxImageDataLength)throw Error('image-size');
      state[dest]={...state[dest],preset:'image',image:data,imageName:file.name};changed();say('已应用本地背景图片；正文图片背景在微信里需实际预览。');
    }catch(e){say('这张图片未能载入，请换一张较小的图片。');}finally{URL.revokeObjectURL(url);}
  };
  document.addEventListener('selfui:themechange',apply);
  function restore(value){revision++;state={article:sanitize(value?.article,'article'),page:sanitize(value?.page,'page')};apply();refresh();}
  if(storageKey)try{restore(JSON.parse(localStorage.getItem(storageKey)||'null'));}catch(e){restore(null);}else restore(null);
  return{apply,restore,serialize:()=>clone(state)};
}
window.SelfUiBackground={create,styles,sanitize,defaults};
})();
