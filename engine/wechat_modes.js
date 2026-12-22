/* 写作模式与独立草稿；文章模式 V1/V2/V3 与存储版本互不混用。 */
(()=>{'use strict';
const config=window.SelfUiTheme.data.writingModes,ids=Object.keys(config.modes),clone=v=>JSON.parse(JSON.stringify(v));
function create({select,blocks,title,background,appearance,storagePrefix,category,applyTheme,finishEditing,say}){
  const key=storagePrefix+'.wechatDraft.v3';
  let active=config.default,records={};
  const initial=()=>({title:title.value,category:category(),blocks:blocks.serialize(),background:background.serialize(),appearance:appearance.serialize()});
  function capture(){records[active]=initial();}
  function starter(id){
    const mode=config.modes[id];return{title:mode.title,category:category(),appearance:appearance.serialize(),background:background.serialize(),blocks:mode.starter.map((b,i)=>({id:'mode-'+id+'-'+i,type:b.type,values:clone(b.values)}))};
  }
  function describe(){
    const mode=config.modes[active];document.getElementById('writing-mode-description').textContent=mode.description;
    document.getElementById('writing-mode-structure').textContent=mode.structure;
    document.getElementById('writing-mode-label').textContent=mode.name;
  }
  function load(id){
    const record=records[id]||starter(id);select.value=id;
    blocks.restore({schema:2,blocks:record.blocks});
    title.value=typeof record.title==='string'?record.title:config.modes[id].title;
    document.querySelectorAll('.article-title-preview').forEach(e=>e.textContent=title.value);
    appearance.restore(record.appearance);background.restore(record.background);applyTheme(record.category);active=id;records[id]=record;describe();
  }
  function persist(){
    try{localStorage.setItem(key,JSON.stringify({schema:3,version:SelfUiTheme.data.version,activeMode:active,modes:records}));return true;}
    catch(e){say('本次页面中的稿件仍保留，但浏览器未能保存。关闭前请分别下载稿件留存。');return false;}
  }
  select.onchange=()=>{
    const next=select.value,previous=active;if(!ids.includes(next)||next===previous)return;
    finishEditing();capture();
    try{load(next);capture();if(persist())say('已切换到'+config.modes[next].name+'；上一个模式的稿件已暂存。');}
    catch(e){select.value=previous;blocks.setEditing(false);say('这个模式的草稿未能读取，当前稿件仍保留。');}
  };
  document.getElementById('insert-mode-outline').onclick=()=>{blocks.insertBlocks(config.modes[active].starter);say('已插入'+config.modes[active].name+'的写作提纲；请替换提示文字后再复制。');};
  try{
    const current=JSON.parse(localStorage.getItem(key)||'null');
    if(current?.schema===3&&current.modes&&ids.includes(current.activeMode)){
      for(const id of ids)if(Object.hasOwn(current.modes,id))records[id]=clone(current.modes[id]);
      if(!records[current.activeMode])throw Error('missing-mode');load(current.activeMode);say('已恢复'+config.modes[active].name+'；另外两个模式的稿件也分别保留。');
    }else{
      const legacy=JSON.parse(localStorage.getItem(storagePrefix+'.wechatDraft.v2')||localStorage.getItem(storagePrefix+'.wechatDraft.v1')||'null');
      if(legacy){blocks.restore(legacy);title.value=typeof legacy.title==='string'?legacy.title:title.value;document.querySelectorAll('.article-title-preview').forEach(e=>e.textContent=title.value);applyTheme(legacy.category);say('已将旧稿放入 V3 模式，保留原文字和内容块；旧草稿记录没有覆盖。');}
      capture();describe();
    }
  }catch(e){records={};active=config.default;select.value=active;capture();describe();say('草稿未能完整读取，原记录未改动。请先保留旧文件，再保存新稿。');}
  return{save(){capture();if(persist())say('已保存三个模式中已有的稿件、背景和文章栏目；旧版草稿仍保留。');},get active(){return active;},serialize(){capture();return clone({schema:3,activeMode:active,modes:records});}};
}
window.SelfUiModes={create};
})();
