/* 古典 A1 表现层：真实文字、细金边，纹样贴底；长标题自动留出装饰区。 */
(()=>{'use strict';
const config=__APPEARANCE_DATA__;
let active=config.default;const snapshots=new WeakMap(),ornaments=new WeakMap(),observers=new WeakMap();
const texture=kind=>'url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".62 .38" numOctaves="3" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 '+(kind==='paper'?'0':'1')+' 0 0 0 0 '+(kind==='paper'?'0':'1')+' 0 0 0 0 '+(kind==='paper'?'0':'1')+' .06 .06 .06 0 0"/></filter><rect width="160" height="160" filter="url(#grain)"/></svg>')+'")';
const valid=id=>Object.hasOwn(config.themes,id)?id:config.default;
const palette=()=>active==='modern'?null:config.themes[active];
function set(article,el,styles){
  if(!el)return;let map=snapshots.get(article);if(!map){map=new Map();snapshots.set(article,map)}
  if(!map.has(el))map.set(el,el.getAttribute('style'));
  Object.assign(el.style,styles);
}
function reset(article){
  observers.get(article)?.disconnect();observers.delete(article);
  for(const el of ornaments.get(article)||[])el.remove();ornaments.delete(article);
  const map=snapshots.get(article);if(map)for(const [el,style]of map){if(style===null)el.removeAttribute('style');else el.setAttribute('style',style)}
  snapshots.delete(article);
}
function sizeOrnament(el,p,width,fillPanel){
  const box=p.ornament;
  Object.assign(el.style,{bottom:-(box.crop??6)+'px',height:'0',paddingTop:width*box.height/box.width+'%',margin:'0 0 '+(-width*box.bottomPadding/box.width)+'% 0',backgroundSize:'100% auto'});
  if(box.mode==='panel'&&fillPanel)Object.assign(el.style,{bottom:'0',height:'100%',paddingTop:'0',margin:'0',backgroundSize:'cover'});
}
function addOrnament(article,host,p,width=p.ornament.chapterWidth||85,fillPanel=false){
  const el=document.createElement('section');el.dataset.classicalOrnament='true';el.setAttribute('aria-hidden','true');
  const box=p.ornament;
  const right=host.dataset.component==='chapter'?(box.chapterRight||0):0;
  Object.assign(el.style,{position:'absolute',right:right+'%',zIndex:'0',pointerEvents:'none',width:width+'%',backgroundImage:'url("'+p.motif+'")',backgroundPosition:'right bottom',backgroundRepeat:'no-repeat'});
  sizeOrnament(el,p,width,fillPanel);
  host.append(el);if(!ornaments.has(article))ornaments.set(article,[]);ornaments.get(article).push(el);
}
function fitChapter(chapter,p,full){
  const content=chapter.querySelector('[data-chapter-content]'),heading=chapter.querySelector('h1');
  if(!content||!heading)return;
  if(!full)return true;
  const width=chapter.getBoundingClientRect().width;if(!width)return true;
  // 用户确认的原结构：固定字号与编号尺寸，文字自然换行，装饰图不另占行。
  const scale=1,article=chapter.closest('[data-appearance]'),s=(el,css)=>set(article,el,css),st=window.SelfUiTheme.data.articleStyle;
  s(chapter,{minHeight:124*scale+'px',borderRadius:24*scale+'px'});
  s(content,{padding:12*scale+'px 17px '+17*scale+'px'});
  const chrome=content.firstElementChild;
  s(chrome,{fontSize:10*scale+'px',lineHeight:12*scale+'px',marginBottom:8*scale+'px'});
  chrome.querySelectorAll('span').forEach(el=>s(el,{fontSize:(el.style.cssFloat?8:10)*scale+'px',lineHeight:12*scale+'px'}));
  const badge=chapter.querySelector('[data-chapter-badge]');
  s(badge,{width:st.chapterBadgeWidth*scale+'px',minHeight:73*scale+'px',padding:8*scale+'px '+4*scale+'px',borderRadius:17*scale+'px'});
  badge.querySelectorAll('p').forEach(el=>s(el,{fontSize:(el.hasAttribute('data-chapter-number')?st.chapterNumberSize:8)*scale+'px'}));
  s(heading,{fontSize:st.chapterTitleSize+'px',width:'calc(100% - '+(st.chapterBadgeWidth+st.chapterGap)+'px)',marginLeft:st.chapterGap+'px'});
  chapter.querySelectorAll('span[leaf]').forEach(el=>s(el,{fontSize:'inherit'}));
  heading.querySelectorAll('[data-color-role="category-heading"]').forEach(el=>s(el,{webkitTextStroke:1.35*scale+'px '+p.titleFoil.edge,textShadow:'0 '+(-.55*scale)+'px 0 '+p.titleFoil.highlight+','+(.5*scale)+'px '+(.7*scale)+'px '+(.15*scale)+'px '+p.titleFoil.shade}));
  const ornament=chapter.querySelector('[data-classical-ornament]');
  if(ornament){
    sizeOrnament(ornament,p,p.ornament.chapterWidth||70,true);
  }
  return true;
}
function fitBrand(article,p,full){
  const brand=article.querySelector('[data-component="brand-header"]');if(!full||!brand)return;
  const width=brand.getBoundingClientRect().width;if(!width)return;
  const scale=1,s=(el,css)=>set(article,el,css);
  s(brand,{minHeight:124*scale+'px',padding:14*scale+'px 17px',borderRadius:24*scale+'px'});
  const paragraphs=[...brand.querySelectorAll('p')].filter(el=>!el.hasAttribute('data-brand-dots'));
  s(paragraphs[0],{fontSize:'10px',marginBottom:'8px',letterSpacing:'2px'});
  s(paragraphs[1],{fontSize:'26px',marginBottom:'10px'});
  const dots=brand.querySelector('[data-brand-dots]');
  s(dots,{lineHeight:12*scale+'px'});
  dots?.querySelectorAll('span').forEach(el=>s(el,{fontSize:10*scale+'px',lineHeight:12*scale+'px'}));
  brand.querySelectorAll('span[leaf]').forEach(el=>s(el,{fontSize:'inherit'}));
}
function layout(article){
  const p=config.themes[article.dataset.appearance];if(!p?.ornament)return;
  for(const chapter of article.querySelectorAll('[data-component="chapter"]'))fitChapter(chapter,p,article.dataset.version==='full');
  fitBrand(article,p,article.dataset.version==='full');
}
function paint(article){
  const p=palette();article.dataset.appearance=active;if(!p)return;
  const full=article.dataset.version==='full',s=(el,css)=>set(article,el,css);
  const each=(selector,css)=>article.querySelectorAll(selector).forEach(el=>s(el,css));
  const textInk=color=>({color,webkitTextFillColor:color,backgroundImage:'none',backgroundClip:'border-box',webkitBackgroundClip:'border-box'});
  const ink=textInk(p.ink),panelInk=p.panelInk||p.ink,panel=p.panel||p.paper,dots=p.dots||[p.primary,p.secondary,p.tertiary];
  each('[data-color-role="category-ink"],[data-color-role="category-heading"],[data-color-role="category-label"],[data-color-role="category-strong"],[data-color-role="brand-ink"],[data-component="article-title"] h1,[data-component="category-label"]',ink);
  each('[data-color-role="category-fill"],[data-card-rule]',{backgroundColor:p.gold,backgroundImage:'none'});
  each('[data-color-role="category-tint"]',{backgroundColor:p.tint,color:p.ink});
  each('[data-component="h2"],[data-component="quote"]',{borderLeftColor:p.gold,color:p.ink});
  each('[data-component="divider"]',{backgroundImage:'none',backgroundColor:p.gold,height:'1px'});
  for(const dot of article.querySelectorAll('[data-color-role="category-dot"]'))s(dot,{color:p[dot.dataset.paletteChannel==='tertiary'?'gold':dot.dataset.paletteChannel]});
  const surface={backgroundColor:p.paper,backgroundImage:'none',border:'1px solid '+p.gold,boxShadow:'none'};
  const frame={backgroundImage:full&&p.texture?texture(p.texture):'none',borderColor:p.frameAccent||p.gold,boxShadow:full&&p.frameAccent?'inset 0 0 0 1px '+p.gold:'none'};
  for(const chapter of article.querySelectorAll('[data-component="chapter"]')){
    s(chapter,{...surface,...frame,backgroundColor:panel,padding:'0',minHeight:'124px',position:'relative',isolation:'isolate',overflow:'hidden'});
    const content=chapter.querySelector('[data-chapter-content]');
    s(content,{backgroundColor:'transparent',backgroundImage:'none',padding:'12px 17px 17px',position:'relative',zIndex:'1'});
    for(const label of chapter.querySelectorAll('[data-color-role="category-label"],[data-color-role="category-heading"],[data-color-role="category-strong"]'))s(label,textInk(panelInk));
    const badge=chapter.querySelector('[data-chapter-badge]');
    s(badge,{backgroundColor:p.badge||p.paper,backgroundImage:full&&p.texture?texture('paper'):'none',boxShadow:'inset 0 0 0 1px '+p.secondary});
    for(const el of badge?.querySelectorAll('[data-color-role]')||[])s(el,textInk(p.badgeInk||p.ink));
    [...chapter.querySelectorAll('[data-color-role="category-dot"]')].forEach((el,i)=>s(el,{color:dots[i%3]}));
    for(const heading of chapter.querySelectorAll('h1')){
      s(heading,{overflowWrap:'anywhere',wordBreak:'normal'});
      if(full)for(const title of heading.querySelectorAll('[data-color-role="category-heading"]'))s(title,{webkitTextStroke:'1.35px '+p.titleFoil.edge,paintOrder:'stroke fill',textShadow:'0 -.55px 0 '+p.titleFoil.highlight+',.5px .7px .15px '+p.titleFoil.shade});
    }
    const compact=fitChapter(chapter,p,full);
    if(full)addOrnament(article,chapter,p,undefined,compact);
  }
  if(typeof ResizeObserver!=='undefined'){
    const observer=new ResizeObserver(()=>layout(article));
    observer.observe(article);article.querySelectorAll('[data-component="chapter"] h1').forEach(el=>observer.observe(el));observers.set(article,observer);
  }
  const brand=article.querySelector('[data-component="brand-header"]');
  if(brand){
    s(brand,{...surface,...frame,boxSizing:'border-box',backgroundColor:panel,padding:'14px 17px',minHeight:'124px',position:'relative',isolation:'isolate',borderRadius:'24px',overflow:'hidden'});
    for(const el of brand.querySelectorAll('p'))s(el,{...textInk(panelInk),position:'relative',zIndex:'1'});
    const dotRow=brand.querySelector('[data-brand-dots]');
    if(dotRow){s(dotRow,{marginBottom:'0'});[...dotRow.children].forEach((el,i)=>s(el,{color:dots[i%3],webkitTextFillColor:dots[i%3]}));}
    const line=brand.lastElementChild;if(line?.tagName==='SECTION')s(line,{display:'none'});
    if(full)addOrnament(article,brand,p,p.ornament.brandWidth||62,true);
    fitBrand(article,p,full);
  }
  const label=article.querySelector('[data-component="category-label"]');if(label)label.textContent='CLASSICAL / '+p.name.split(' · ').pop();
  each('[data-component="bento"],[data-component="task"],[data-card-surface-opacity],[data-component="brand-footer"]',surface);
  each('[data-card-white]',{backgroundColor:p.paper});
  for(const el of article.querySelectorAll('[data-component="bento"] td,[data-component="bento"] td>section,[data-component="task"]>section,[data-component="brand-footer"]>section')){
    if(el.style.backgroundColor)s(el,{backgroundColor:p.paper});
  }
  for(const k of ['primary','secondary','tertiary','ink'])document.documentElement.style.setProperty('--topic-'+k,p[k]);
  document.documentElement.style.setProperty('--topic-canvas',p.tint);
}
function backgroundStyle(state){const p=palette();return p&&state.preset==='mist'?{backgroundColor:p.paper,backgroundImage:'none',backgroundSize:'auto',backgroundPosition:'center top',backgroundRepeat:'no-repeat'}:null;}
function create({articles}){
  // 切换时只挂载一个品牌题头。古典独立版没有现代题头，也不需要切换。
  const template=document.getElementById('classical-brand-header');
  const headers=template?articles.map(article=>({
    modern:article.querySelector('[data-component="brand-header"]'),
    classical:template.content.firstElementChild.cloneNode(true)
  })):[];
  function restore(id){
    for(const article of articles)reset(article);
    const next=valid(id);
    if((active==='modern')!==(next==='modern')){
      for(const {modern,classical} of headers){
        if(next==='modern')classical.replaceWith(modern);
        else modern.replaceWith(classical);
      }
    }
    active=next;
  }
  return{serialize:()=>active,restore,get active(){return active}};
}
window.SelfUiAppearance={config,create,reset,paint,layout,palette,backgroundStyle,get active(){return active}};
})();
