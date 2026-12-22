(()=>{'use strict';
const data=__THEME_DATA__;
const ids=Object.keys(data.categories);
const english=Object.fromEntries(ids.map(id=>[id,data.categories[id].english]));
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
const mix=(a,b,t)=>'#'+rgb(a).map((n,i)=>Math.round(n*(1-t)+rgb(b)[i]*t).toString(16).padStart(2,'0')).join('');
const rgba=(hex,a)=>'rgba('+rgb(hex).join(',')+','+a+')';
const category=id=>ids.includes(id)?id:ids[0];
const palette=id=>data.categories[category(id)];
const gradient=(p,opacity=1)=>'linear-gradient('+data.gradients.direction+','+['primary','secondary','tertiary'].map((k,i)=>(opacity===1?p[k]:rgba(p[k],opacity))+' '+data.gradients.stops[i]+'%').join(',')+')';
const inkGradient=p=>'linear-gradient(90deg,'+p.ink+','+mix(p.ink,p.secondary,.3)+')';
function setPage(id){
  id=category(id);const p=palette(id),root=document.documentElement;
  root.dataset.theme=id;root.dataset.themeVersion=data.version;root.dataset.themeHash=data.hash;
  for(const k of ['primary','secondary','tertiary','ink'])root.style.setProperty('--topic-'+k,p[k]);
  root.style.setProperty('--topic-canvas',mix('#FFFFFF',p.primary,.035));
  const b=data.colors.brand;
  root.style.setProperty('--brand',b.primary);root.style.setProperty('--brand-ink',b.ink);
  root.style.setProperty('--brand-gradient','linear-gradient(90deg,'+b.inkGradient.join(',')+')');
  document.dispatchEvent(new CustomEvent('selfui:themechange',{detail:{id}}));
  return p;
}
function paintSurface(el,p,full,opacity){
  el.style.backgroundColor=full?'#FFFFFF':mix('#FFFFFF',p.primary,.06);
  el.style.backgroundImage=full?'radial-gradient(ellipse at '+data.gradients.warmLightPosition+','+rgba(data.colors.warmLight,.88)+' 0%,rgba(255,242,219,0) 85%),'+gradient(p,opacity):'none';
}
function alignReading(article){
  const inset=data.articleStyle.readingInset;
  if(!Number.isFinite(inset))return;
  const margin=(el,left=inset)=>{el.style.marginLeft=left+'px';el.style.marginRight=inset+'px';};
  // 正文与小标题共线，卡片内留白单独控制，避免缩窄页边距后文字贴框。
  for(const el of article.querySelectorAll('[data-block-type="paragraph"],[data-block-type="ul"],[data-block-type="ol"],[data-component="plain-chapter"],[data-component="article-footnote"]'))margin(el);
  for(const el of article.querySelectorAll('[data-component="h2"],[data-component="quote"]'))margin(el,inset-data.articleStyle.ruleWidth-data.articleStyle.ruleGap);
  for(const el of article.querySelectorAll('[data-block-type="h3"]')){
    const gutter=data.articleStyle.ruleWidth+data.articleStyle.ruleGap;
    margin(el,inset-gutter);el.style.position='relative';el.style.paddingLeft=gutter+'px';
    const marker=el.querySelector('[data-color-role="category-fill"]');
    if(marker){
      const size=Math.max(1,gutter-2);
      Object.assign(marker.style,{position:'absolute',left:'0',top:'calc(.75em - '+size/2+'px)',width:size+'px',height:size+'px',marginRight:'0'});
    }
    const text=el.querySelector('[data-field-index]');if(text)text.style.display='block';
  }
  const padding=Math.max(0,data.articleStyle.cardInset-data.creativeCards.gap)+'px';
  for(const el of article.querySelectorAll('[data-component="bento"]')){
    const main=el.querySelector('table>tbody>tr>td:first-child')||el.querySelector(':scope>section>section:first-child');
    if(main){main.style.paddingLeft=padding;main.style.paddingRight=padding;}
  }
  for(const el of article.querySelectorAll('[data-component="task"]>section')){el.style.paddingLeft=padding;el.style.paddingRight=padding;}
}
function paintArticle(article,id){
  window.SelfUiAppearance?.reset(article);
  const p=palette(id),full=article.dataset.version==='full';article.dataset.category=id;
  article.dataset.themeHash=data.hash;article.dataset.themeVersion=data.version;
  for(const el of article.querySelectorAll('[data-color-role="category-ink"]')){
    el.style.color=p.ink;el.style.backgroundImage=full?inkGradient(p):'none';
    el.style.backgroundClip=full?'text':'border-box';el.style.webkitBackgroundClip=full?'text':'border-box';
    el.style.webkitTextFillColor=full?'transparent':p.ink;
  }
  for(const el of article.querySelectorAll('[data-color-role="category-label"]'))el.style.color=p.ink;
  for(const el of article.querySelectorAll('[data-color-role="category-heading"]')){
    el.style.color=p.ink;el.style.webkitTextFillColor=p.ink;el.style.backgroundImage='none';
  }
  for(const el of article.querySelectorAll('[data-color-role="category-dot"]')){
    el.style.color=p[el.dataset.paletteChannel];el.style.backgroundColor='transparent';
  }
  for(const chapter of article.querySelectorAll('[data-component="chapter"]')){
    paintSurface(chapter,p,full,1);
    const inner=chapter.querySelector('[data-chapter-content]');if(inner)inner.style.backgroundColor=full?rgba('#FFFFFF',.72):mix('#FFFFFF',p.primary,.025);
    const badge=chapter.querySelector('[data-chapter-badge]');if(badge)badge.style.backgroundColor=full?rgba('#FFFFFF',.48):mix('#FFFFFF',p.primary,.13);
  }
  for(const el of article.querySelectorAll('[data-color-role="category-strong"]')){
    el.style.color=p.ink;el.style.webkitTextFillColor=p.ink;el.style.backgroundImage='none';
  }
  const label=article.querySelector('[data-component="category-label"]');
  if(label){label.textContent=english[id]+' / '+p.name;label.style.color=p.ink;}
  for(const heading of article.querySelectorAll('[data-component="h2"]')){
    heading.style.borderLeftColor=p.primary;heading.style.borderImage='none';
  }
  for(const el of article.querySelectorAll('[data-component="bento"]'))paintSurface(el,p,full,1);
  for(const el of article.querySelectorAll('[data-component="task"]'))paintSurface(el,p,full,.55);
  for(const el of article.querySelectorAll('[data-color-role="category-fill"]')){
    el.style.backgroundColor=p.primary;el.style.backgroundImage=full?gradient(p):'none';
  }
  for(const el of article.querySelectorAll('[data-color-role="category-tint"]')){
    el.style.backgroundColor=mix('#FFFFFF',p.primary,.12);el.style.color=p.ink;
  }
  for(const el of article.querySelectorAll('[data-component="quote"]')){
    el.style.borderLeftColor=p.primary;el.style.backgroundColor='transparent';el.style.color=p.ink;
  }
  for(const el of article.querySelectorAll('[data-component="divider"]')){
    el.style.backgroundColor=full?'transparent':p.primary;
    el.style.backgroundImage=full?'linear-gradient(90deg,transparent,'+p.primary+','+p.secondary+','+p.tertiary+',transparent)':'none';
  }
  window.SelfUiCards?.paint(article,p,full,window.SelfUiTheme);
  alignReading(article);
  window.SelfUiAppearance?.paint(article);
}
window.SelfUiTheme={data,ids,english,category,palette,rgb,mix,rgba,gradient,inkGradient,setPage,paintArticle,alignReading};
})();
