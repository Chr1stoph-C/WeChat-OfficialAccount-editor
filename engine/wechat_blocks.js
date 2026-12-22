/* 轻量内容块编辑器：同一份文字模型，渲染完整与简化两种文章。 */
(()=>{'use strict';
const Theme=window.SelfUiTheme;
const Cards=window.SelfUiCards;
const names={paragraph:'正文段落',h1:'一级章节 H1',h2:'二级标题 H2',h3:'三级标题 H3',ul:'无序列表',ol:'步骤列表',quote:'引用框',divider:'分隔线',bento:'原理与应用卡片',task:'写作任务卡片',...Cards.names};
const node=(tag,css,text)=>{const e=document.createElement(tag);Object.assign(e.style,css||{});if(text!==undefined)e.textContent=text;return e;};
const copy=value=>JSON.parse(JSON.stringify(value));
const shortType=type=>['h1','h2','h3','bento'].includes(type);
const singleField=(type,index)=>Cards.has(type)?Cards.singleLine(type,index):shortType(type)||(type==='task'&&index===0);
function normalize(type,index,value){
  const text=String(value).replace(/\r\n?/g,'\n');
  if(Cards.has(type)&&!singleField(type,index))return text.replace(/\n{3,}/g,'\n\n');
  return singleField(type,index)?text.replace(/[\n\t]+/g,' ').replace(/ {2,}/g,' ').trim():text.replace(/\n{3,}/g,'\n\n').replace(/\n+$/,'');
}
function renderInline(element,value,type){
  const color=(window.SelfUiAppearance?.palette()||Theme.palette(document.documentElement.dataset.theme)).ink;
  element.replaceChildren();const pattern=/\*\*([^*\n]+?)\*\*/g;let start=0,match;
  while((match=pattern.exec(value))){
    element.append(document.createTextNode(value.slice(start,match.index)));
    const strong=node('strong',{fontWeight:'600',color,webkitTextFillColor:color,backgroundImage:'none'},match[1]);strong.dataset.colorRole='category-strong';element.append(strong);start=pattern.lastIndex;
  }
  element.append(document.createTextNode(value.slice(start)));element.removeAttribute('data-raw-edit');
}
function lineType(line){
  let m;if((m=/^(#{1,3})(?:[ \t]+(.*)|$)/.exec(line)))return{type:'h'+m[1].length,text:m[2]||''};
  if(/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(line))return{type:'divider',text:''};
  if((m=/^\s*[-*+](?:[ \t]+(.*)|$)/.exec(line)))return{type:'ul',text:m[1]||''};
  if((m=/^\s*\d+\.(?:[ \t]+(.*)|$)/.exec(line)))return{type:'ol',text:m[1]||''};
  if((m=/^>(?:[ \t]?(.*))$/.exec(line)))return{type:'quote',text:m[1]||''};
  return{type:'paragraph',text:line};
}
function parseText(text){
  const result=[];let pending=null;
  const flush=()=>{if(pending){result.push(pending);pending=null;}};
  for(const line of String(text).replace(/\r\n?/g,'\n').split('\n')){
    if(!line.trim()){flush();continue;}
    const item=lineType(line);
    if(['h1','h2','h3','divider'].includes(item.type)){flush();result.push({type:item.type,values:item.type==='divider'?[]:[item.text]});continue;}
    if(!pending||pending.type!==item.type){flush();pending={type:item.type,values:[]};}
    if(['ul','ol'].includes(item.type))pending.values.push(item.text);
    else pending.values[0]=pending.values.length?pending.values[0]+'\n'+item.text:item.text;
  }
  flush();return result;
}
function create({articles,mount,category,say,onEdit,mode=()=> 'v3'}){
  const originals={},templates={},history=[];let blocks=[],selected=null,editing=false,rendering=false,counter=0;
  const id=()=> 'block-'+Date.now().toString(36)+'-'+(++counter).toString(36);
  function typeOf(e){return({chapter:'h1',h2:'h2',bento:'bento',task:'task'})[e.dataset.component]||'paragraph';}
  function fields(e,type){
    if(Cards.has(type))return[...e.querySelectorAll('[data-card-field]')].sort((a,b)=>Number(a.dataset.cardField)-Number(b.dataset.cardField));
    const leaf=p=>p.children.length===1&&p.firstElementChild.tagName==='SPAN'?p.firstElementChild:p;
    if(type==='h1')return[leaf(e.querySelector('h1'))];
    if(type==='h2'||type==='h3')return[leaf(e)];
    if(type==='paragraph'||type==='quote')return[e];
    if(type==='bento'||type==='task')return[...e.querySelectorAll('p')].map(leaf);
    return[...e.querySelectorAll('[data-list-text]')];
  }
  for(const article of articles){
    const version=article.dataset.version;originals[version]={};templates[version]={};
    // 保留旧草稿的 text-N 对照，只用于迁移文字，不恢复旧 HTML 或样式。
    let legacyIndex=0;
    for(const e of article.querySelectorAll('p,h1,h2')){
      if(e.closest('[data-component="article-title"]'))continue;
      if(e.closest('[data-component="brand-header"],[data-component="brand-footer"],[data-component="chapter"]')&&e.tagName!=='H1')continue;
      if(e.tagName==='P'&&parseFloat(e.style.fontSize)<=11)continue;
      const leaf=e.children.length===1&&e.firstElementChild.tagName==='SPAN'?e.firstElementChild:e;
      leaf.dataset.legacyKey='text-'+legacyIndex++;
    }
    let index=0;
    for(const child of [...article.children]){
      if(child.dataset.component==='brand-footer')break;
      if(['article-title','brand-header','category-label'].includes(child.dataset.component))continue;
      const type=typeOf(child),base='seed-'+index++,fs=fields(child,type);
      if(version==='full')blocks.push({id:base,base,type,values:fs.map((e,i)=>normalize(type,i,e.textContent)),legacy:fs.map(e=>e.dataset.legacyKey||null)});
      originals[version][base]=child.cloneNode(true);
      if(!templates[version][type])templates[version][type]=child.cloneNode(true);
      child.remove();
    }
  }
  for(const block of blocks)if(block.type==='h2')block.values[0]=block.values[0].replace(/^\d+\.\d+\s+/, '');
  const defaults={paragraph:[''],h1:[''],h2:[''],h3:[''],ul:[''],ol:[''],quote:[''],divider:[],
    bento:['PRINCIPLE / 原理与应用','核心原理','应用方法','01 / WHY','为什么','02 / HOW','怎么做'],
    task:['WRITING BRIEF / 写作任务示例','受众：','目标：','材料：','格式：'],...Cards.defaults};
  const make=(type,values)=>({id:id(),type,values:values||copy(defaults[type])});
  mount.innerHTML='<h3>新增写作框</h3><p class="block-tip">点右侧内容可单独复制，列表按整组复制。未选中时，新增内容放在文末。</p><div class="block-add"><select id="block-type" aria-label="新增写作框类型"></select><button type="button" id="add-block" class="primary">新增一块</button></div><p id="block-selection" aria-live="polite"></p><div class="actions block-actions"><button type="button" class="primary" id="copy-block" disabled>复制本块</button><button type="button" id="move-block-up">上移</button><button type="button" id="move-block-down">下移</button><button type="button" id="remove-block">删除本块</button><button type="button" id="undo-block">撤销操作</button></div><p class="block-tip" id="block-copy-status" role="status"></p><button type="button" id="parse-block">识别本块符号并拆分</button><details><summary>粘贴文字或基础 Markdown</summary><p>支持 # / ## / ###、- 列表、1. 步骤、&gt; 引用和 --- 分隔线。这里不会替换整篇文章。</p><textarea id="block-source" rows="6" aria-label="待插入文字" placeholder="# 新章节&#10;## 小节标题&#10;正文内容&#10;- 一条要点"></textarea><button type="button" id="insert-block-source">插入到选中块后</button></details><p class="block-tip">正文按 Enter 新增段落，Shift+Enter 在块内换行；标题按 Enter 转入下一段。</p>';
  const pick=document.getElementById('block-type');
  for(const [value,label]of Object.entries(names)){const option=node('option',{},label);option.value=value;pick.append(option);}
  function updateControls(){
    const index=blocks.findIndex(b=>b.id===selected),block=blocks[index];
    document.getElementById('block-selection').textContent=block?'已选：'+names[block.type]+' · 第 '+(index+1)+' 块':'未选中内容 · 新内容会插在品牌结尾前';
    document.getElementById('copy-block').disabled=!block;
    document.getElementById('block-copy-status').textContent='';
    document.getElementById('move-block-up').disabled=index<=0;
    document.getElementById('move-block-down').disabled=index<0||index===blocks.length-1;
    document.getElementById('remove-block').disabled=index<0;
    document.getElementById('parse-block').disabled=!block||block.type!=='paragraph';
    document.getElementById('undo-block').disabled=!history.length;
    for(const article of articles)for(const e of article.querySelectorAll('[data-block-id]'))e.toggleAttribute('data-selected',e.dataset.blockId===selected);
  }
  function selectBlock(value){selected=value;updateControls();}
  function snapshot(){history.push({blocks:copy(blocks),selected});if(history.length>30)history.shift();}
  function custom(block){
    const p=Theme.palette(category()),type=block.type;
    if(type==='h3'){
      const h=node('h3',{margin:'20px 0 12px',fontSize:'19px',lineHeight:'1.5',fontWeight:'600',letterSpacing:'0'});h.dataset.component='h3';
      const dot=node('span',{display:'inline-block',width:'11px',height:'11px',borderRadius:'50%',marginRight:'10px',verticalAlign:'1px'});dot.dataset.colorRole='category-fill';
      const text=node('span');text.dataset.colorRole='category-ink';h.append(dot,text);return h;
    }
    if(type==='ul'||type==='ol'){
      const list=node(type,{margin:'12px 0 20px',padding:'0 0 0 '+Theme.data.articleStyle.listPadding+'px',listStyleType:type==='ol'?'decimal':'disc',listStylePosition:'outside',color:p.ink,textIndent:'0',textAlign:'left'});list.dataset.component=type;list.dataset.colorRole='category-label';
      block.values.forEach((value,i)=>{
        const li=node('li',{margin:'8px 0',padding:'0 0 0 '+Theme.data.articleStyle.listItemPadding+'px',textIndent:'0',textAlign:'left',fontSize:'16px',lineHeight:'1.7',overflowWrap:'anywhere'});
        const text=node('span',{fontSize:'16px',lineHeight:'1.7',letterSpacing:'.5px'});text.dataset.listText='';text.dataset.colorRole='category-label';
        li.append(text);list.append(li);
      });return list;
    }
    if(type==='quote')return node('blockquote',{margin:'20px 0 24px',padding:'10px 0 10px '+Theme.data.articleStyle.ruleGap+'px',borderLeft:Theme.data.articleStyle.ruleWidth+'px solid '+p.primary,borderRadius:'0',backgroundColor:'transparent',fontSize:'16px',lineHeight:'1.7',letterSpacing:'.5px',color:p.ink});
    return node('hr',{width:'76%',height:'3px',border:'0',borderRadius:'2px',margin:'28px auto'});
  }
  function renderBlock(block,version,chapter,sub){
    const original=originals[version][block.base];
    const prototype=(original&&typeOf(original)===block.type?original:null)||templates[version][block.type];
    let root=Cards.has(block.type)?Cards.render(block,Theme,editing):prototype?prototype.cloneNode(true):custom(block);
    const presentation=Theme.data.writingModes.modes[mode()]||Theme.data.writingModes.modes.v3;
    if(block.type==='h1'&&presentation.chapterStyle==='plain'){
      const heading=root.querySelector('h1').cloneNode(true);heading.style.display='block';heading.style.width='auto';heading.style.margin='0';
      root=node('section',{margin:'28px 0 20px',padding:'0',textIndent:'0'});root.dataset.component='plain-chapter';root.append(heading);
    }
    root.dataset.blockId=block.id;root.dataset.blockType=block.type;
    if(block.type==='quote'||block.type==='divider')root.dataset.component=block.type;
    let fs=fields(root,block.type);
    if(block.type==='h3')fs=[root.lastElementChild];
    for(const e of root.querySelectorAll('[data-legacy-key]'))e.removeAttribute('data-legacy-key');root.removeAttribute('data-legacy-key');
    fs.forEach((e,index)=>{
      renderInline(e,normalize(block.type,index,block.values[index]||''),block.type);e.dataset.editKey=block.id+':'+index;e.dataset.fieldIndex=index;
      e.dataset.editMode=singleField(block.type,index)?'single':'paragraph';
      e.dataset.placeholder=Cards.has(block.type)?Cards.placeholders[block.type][index]:['h1','h2','h3'].includes(block.type)?'输入标题':'点击输入文字';
      e.style.whiteSpace='pre-wrap';e.style.overflowWrap='anywhere';e.style.wordBreak='normal';
      if(editing){e.setAttribute('contenteditable','plaintext-only');e.tabIndex=0;}
    });
    // 空三级标题在编辑时保留输入位；完成编辑后隐藏整块，避免零高度标题的绝对定位圆点越出。
    if(block.type==='h3')root.hidden=!editing&&!fs[0].textContent.trim();
    if(block.type==='h1'&&presentation.chapterStyle!=='plain')root.querySelector('[data-chapter-number]').textContent=String(chapter).padStart(2,'0');
    if(block.type==='h2'&&presentation.sectionNumbers){
      const number=fs[0].cloneNode(false);for(const a of [...number.attributes])if(a.name.startsWith('data-edit')||['data-field-index','data-placeholder','contenteditable','tabindex'].includes(a.name))number.removeAttribute(a.name);
      number.textContent=(chapter?chapter+'.'+sub:String(sub))+' ';fs[0].before(number);
    }
    // 让长词和窄屏在单元格内换行，不改变原卡片的比例。
    for(const cell of root.querySelectorAll('td')){cell.style.overflowWrap='anywhere';cell.style.minWidth='0';}
    root.style.maxWidth='100%';root.style.textIndent='0';root.style.textAlign='left';return root;
  }
  function render(){
    rendering=true;
    for(const article of articles){
      article.querySelectorAll('[data-block-id]').forEach(e=>e.remove());
      const fragment=document.createDocumentFragment();let chapter=0,sub=0;
      for(const block of blocks){if(block.type==='h1'){chapter++;sub=0;}if(block.type==='h2')sub++;fragment.append(renderBlock(block,article.dataset.version,chapter,sub));}
      article.querySelector('[data-component="brand-footer"]').before(fragment);
      article.dataset.editing=String(editing);article.dataset.writingMode=mode();Theme.paintArticle(article,category());
    }
    updateControls();rendering=false;
  }
  function focusBlock(value,index=0,offset=null,scroll=true){
    const article=articles.find(a=>!a.parentElement.hidden);const root=article.querySelector('[data-block-id="'+value+'"]');
    if(!root)return;selectBlock(value);const leaf=root.querySelector('[data-field-index="'+index+'"]')||(root.matches('[data-field-index]')?root:null);
    if(leaf){leaf.focus({preventScroll:true});const range=document.createRange();range.selectNodeContents(leaf);if(offset===null)range.collapse(false);else{const text=leaf.firstChild;if(text)range.setStart(text,Math.min(offset,text.textContent.length));range.collapse(true);}const selection=getSelection();selection.removeAllRanges();selection.addRange(range);}
    if(scroll)root.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  function start(){if(!editing){editing=true;render();onEdit();}}
  function insert(items,replace=false){
    if(!items.length)return;snapshot();start();
    const index=blocks.findIndex(b=>b.id===selected),at=index<0?blocks.length:index+(replace?0:1);
    blocks.splice(at,replace&&index>=0?1:0,...items);selected=items[0].id;render();focusBlock(selected);
    say('已'+(replace?'转换':'新增')+items.length+'块内容，两种预览同步；请保存本机草稿。');
  }
  function sync(block,index,value,source){
    block.values[index]=normalize(block.type,index,value);
    for(const article of articles)for(const e of article.querySelectorAll('[data-edit-key]'))if(e.dataset.editKey===block.id+':'+index&&e!==source)renderInline(e,block.values[index],block.type);
  }
  function caret(leaf){
    const s=getSelection();if(!s.rangeCount||!leaf.contains(s.anchorNode))return[leaf.textContent.length,leaf.textContent.length];
    const selectedRange=s.getRangeAt(0),before=selectedRange.cloneRange();before.selectNodeContents(leaf);before.setEnd(selectedRange.startContainer,selectedRange.startOffset);
    const from=before.toString().length;return[from,from+selectedRange.toString().length];
  }
  function enter(event,leaf,block,index){
    event.preventDefault();const value=leaf.innerText.replace(/\r\n?/g,'\n'),at=blocks.indexOf(block);
    if(Cards.has(block.type)){
      if(singleField(block.type,index)){say('卡片标签与标题自动折行；说明字段可按 Enter 换行。');return;}
      const [from,to]=caret(leaf);snapshot();block.values[index]=normalize(block.type,index,value.slice(0,from)+'\n'+value.slice(to));render();focusBlock(block.id,index,from+1,false);return;
    }
    if(block.type==='bento'||(block.type==='task'&&index===0)){say('卡片短句会自动折行；详细说明请新增正文段落。');return;}
    if(block.type==='paragraph'&&!value.includes('\n')){
      const syntax=lineType(value);
      if(syntax.type!=='paragraph'){
        const first=make(syntax.type,syntax.type==='divider'?[]:[syntax.text]);
        const next=['ul','ol'].includes(syntax.type)?null:make('paragraph');
        if(!next)first.values.push('');snapshot();blocks.splice(at,1,first,...(next?[next]:[]));selected=(next||first).id;render();focusBlock(selected,next?0:1);say('已按符号转换为'+names[syntax.type]+'。');return;
      }
    }
    snapshot();const [from,to]=caret(leaf);
    if(['ul','ol'].includes(block.type)){
      if(!value.trim()){
        block.values.splice(index,1);const next=make('paragraph');blocks.splice(at+1,0,next);if(!block.values.length)blocks.splice(at,1);selected=next.id;render();focusBlock(selected);return;
      }
      block.values.splice(index,1,value.slice(0,from),value.slice(to));render();focusBlock(block.id,index+1,0);return;
    }
    const heading=['h1','h2','h3'].includes(block.type);
    if(!heading)block.values[index]=value.slice(0,from);
    const next=make('paragraph',[heading?'':value.slice(to)]);blocks.splice(at+1,0,next);selected=next.id;render();focusBlock(selected,0,0);
  }
  for(const article of articles){
    let softBreak=false;
    article.addEventListener('click',event=>{const root=event.target.closest('[data-block-id]');if(root)selectBlock(root.dataset.blockId);});
    article.addEventListener('focusin',event=>{
      const root=event.target.closest('[data-block-id]');if(root)selectBlock(root.dataset.blockId);
      const leaf=event.target.closest('[data-edit-key]');if(!leaf)return;const block=blocks.find(b=>b.id===root.dataset.blockId);
      leaf.textContent=block.values[Number(leaf.dataset.fieldIndex)];leaf.dataset.rawEdit='true';
    });
    article.addEventListener('input',event=>{
      const leaf=event.target.closest('[data-edit-key]');if(!leaf)return;const block=blocks.find(b=>b.id===leaf.closest('[data-block-id]').dataset.blockId);
      sync(block,Number(leaf.dataset.fieldIndex),leaf.innerText,leaf);
    });
    article.addEventListener('keydown',event=>{
      const leaf=event.target.closest('[data-edit-key]');if(!leaf||event.isComposing||event.key!=='Enter')return;
      if(event.shiftKey&&leaf.dataset.editMode!=='single'){softBreak=true;setTimeout(()=>softBreak=false,0);return;}
      const block=blocks.find(b=>b.id===leaf.closest('[data-block-id]').dataset.blockId);
      enter(event,leaf,block,Number(leaf.dataset.fieldIndex));
    });
    article.addEventListener('beforeinput',event=>{
      const leaf=event.target.closest('[data-edit-key]');if(!leaf||event.isComposing)return;
      if(event.inputType==='insertParagraph'||event.inputType==='insertLineBreak'){
        const block=blocks.find(b=>b.id===leaf.closest('[data-block-id]').dataset.blockId);
        if(softBreak){softBreak=false;return;}
        enter(event,leaf,block,Number(leaf.dataset.fieldIndex));
      }
    });
    article.addEventListener('paste',event=>{
      const leaf=event.target.closest('[data-edit-key]');if(!leaf||!event.clipboardData)return;event.preventDefault();
      const block=blocks.find(b=>b.id===leaf.closest('[data-block-id]').dataset.blockId),index=Number(leaf.dataset.fieldIndex);
      const value=normalize(block.type,index,event.clipboardData.getData('text/plain'));
      let done=false;try{done=document.execCommand('insertText',false,value);}catch(e){}
      if(!done){const [from,to]=caret(leaf);leaf.textContent=leaf.innerText.slice(0,from)+value+leaf.innerText.slice(to);sync(block,index,leaf.textContent,leaf);focusBlock(block.id,index,from+value.length,false);}
    });
    article.addEventListener('focusout',event=>{
      if(rendering)return;
      const leaf=event.target.closest('[data-edit-key]');if(!leaf)return;const block=blocks.find(b=>b.id===leaf.closest('[data-block-id]').dataset.blockId);if(!block)return;
      const index=Number(leaf.dataset.fieldIndex);if(leaf.dataset.rawEdit==='true')sync(block,index,leaf.innerText,leaf);renderInline(leaf,block.values[index],block.type);Theme.paintArticle(article,category());
    });
  }
  document.getElementById('add-block').onclick=()=>insert([make(pick.value)]);
  for(const [button,delta]of [['move-block-up',-1],['move-block-down',1]])document.getElementById(button).onclick=()=>{
    const at=blocks.findIndex(b=>b.id===selected),next=at+delta;if(at<0||next<0||next>=blocks.length)return;snapshot();[blocks[at],blocks[next]]=[blocks[next],blocks[at]];render();say('已移动内容块，章节编号已更新。');
  };
  document.getElementById('remove-block').onclick=()=>{
    const at=blocks.findIndex(b=>b.id===selected);if(at<0)return;snapshot();blocks.splice(at,1);selected=blocks[at]?.id||blocks[at-1]?.id||null;render();say('已删除本块；误删可点“撤销操作”。');
  };
  document.getElementById('undo-block').onclick=()=>{const prev=history.pop();if(!prev)return;blocks=prev.blocks;selected=prev.selected;render();say('已撤销上一次结构操作。');};
  document.getElementById('parse-block').onclick=()=>{const block=blocks.find(b=>b.id===selected);if(block?.type!=='paragraph')return;insert(parseText(block.values[0]).map(b=>make(b.type,b.values)),true);};
  document.getElementById('insert-block-source').onclick=()=>{
    const input=document.getElementById('block-source');const items=parseText(input.value).map(b=>make(b.type,b.values));
    if(!items.length){say('请先粘贴要插入的文字。');return;}insert(items);input.value='';
  };
  function restore(saved){
    if(saved?.schema===2&&Array.isArray(saved.blocks)){
      const ids=new Set();const valid=saved.blocks.every(b=>b&&typeof b.id==='string'&&/^[a-zA-Z0-9-]+$/.test(b.id)&&!ids.has(b.id)&&ids.add(b.id)&&Object.hasOwn(names,b.type)&&Array.isArray(b.values)&&b.values.every(v=>typeof v==='string')&&(b.type==='divider'?b.values.length===0:['ul','ol'].includes(b.type)?b.values.length>0:b.values.length===defaults[b.type].length));
      if(!valid)throw Error('草稿结构无效');
      blocks=copy(saved.blocks);for(const block of blocks)block.values=block.values.map((v,i)=>normalize(block.type,i,v));
    }else if(saved?.values){
      for(const block of blocks)block.values=block.values.map((v,i)=>typeof saved.values[block.legacy[i]]==='string'?normalize(block.type,i,saved.values[block.legacy[i]]):v);
      for(const block of blocks)if(block.type==='h2')block.values[0]=block.values[0].replace(/^\d+\.\d+\s+/,'');
    }
    history.length=0;selected=null;render();
  }
  render();
  return{restore,serialize:()=>blocks.map(({id,base,type,values})=>({id,...(base?{base}:{}),type,values:copy(values)})),
    setEditing(value){editing=value;render();},
    finish(){for(const block of blocks)block.values=block.values.map((v,i)=>normalize(block.type,i,v));editing=false;render();},
    insertBlocks(items){insert(items.map(b=>make(b.type,copy(b.values))));},parseText,names};
}
window.SelfUiBlocks={create,parseText};
})();
