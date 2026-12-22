/* 原库概念海报与 Bento 卡片的可编辑文字实现；不将预览图片作为正文。 */
(()=>{'use strict';
const names={concept:'核心概念大块（MVP 原版）','card-medium':'中块（整行卡片）','card-small-row':'三列小块（小1｜小2｜小3）'};
const defaults={concept:['CORE CONCEPT','MVP','最小可行产品','Minimum Viable Product','以最小投入检验产品假设。'],
  'card-medium':['01 / 要点','输入卡片标题','在这里说明一个要点、例子或应用。'],
  'card-small-row':['01 / 要点','小1','说明第一个要点。','02 / 要点','小2','说明第二个要点。','03 / 要点','小3','说明第三个要点。']};
const placeholders={concept:['概念标签','缩写','中文名称','英文名称','概念解释'],
  'card-medium':['卡片标签','卡片标题','卡片说明'],
  'card-small-row':['小1标签','小1标题','小1说明','小2标签','小2标题','小2说明','小3标签','小3标题','小3说明']};
const has=type=>Object.hasOwn(names,type);
const singleLine=(type,index)=>type==='concept'?index<4:index%3<2;
const node=(tag,css={})=>{const e=document.createElement(tag);Object.assign(e.style,css);return e;};
function render(block,Theme,editing){
  const cfg=Theme.data.creativeCards,type=block.type;
  const textPadding=Math.max(0,Theme.data.articleStyle.cardInset-cfg.gap);
  const outer=node('section',{boxSizing:'border-box',width:'100%',margin:'24px 0',padding:type==='card-small-row'?'0':cfg.gap+'px',borderRadius:cfg.outerRadius+'px'});
  outer.dataset.component=type;outer.dataset.colorScope='category';
  const field=(index,size,role='category-ink',extra={})=>{
    const p=node('p',{margin:'0',fontSize:size+'px',lineHeight:'1.5',fontWeight:role==='category-ink'?'600':'400',letterSpacing:'0',textIndent:'0',textAlign:'left',minWidth:'0',maxWidth:'100%',...extra});
    p.dataset.cardField=String(index);if(role)p.dataset.colorRole=role;else p.style.color='#333333';return p;
  };
  const inner=(white,css={})=>{const e=node('section',{boxSizing:'border-box',padding:'16px',borderRadius:cfg.innerRadius+'px',...css});e.dataset.cardWhite=String(white);return e;};
  if(type==='concept'){
    const c=cfg.concept;outer.dataset.cardSurfaceOpacity=String(c.outerOpacity);
    const content=inner(c.innerWhite,{padding:'8px '+textPadding+'px 20px',minHeight:c.innerMinHeight+'px'});
    const group=node('section',{margin:'14px 0 0 -2px'});
    const heading=node('section',{position:'relative',paddingLeft:'14px',minHeight:c.ruleMinHeight+'px'});
    const rule=node('section',{position:'absolute',left:'0',top:'0',bottom:'0',width:c.ruleWidth+'px',borderRadius:'1.5px'});rule.dataset.cardRule='true';
    const acronym=field(1,c.acronymSize,'category-ink',{marginLeft:'-2px',lineHeight:'1'});acronym.hidden=!editing&&!block.values[1].trim();
    heading.append(rule,acronym,field(2,c.titleSize,'category-ink',{lineHeight:'1.3'}));
    if(acronym.hidden)heading.style.minHeight='0';
    group.append(heading,field(3,c.englishSize,'category-label',{marginLeft:'14px'}));
    content.append(field(0,c.labelSize,'category-label'),group,field(4,c.bodySize,null,{marginTop:'16px',lineHeight:'1.7'}));
    outer.append(content);
  }else if(type==='card-medium'){
    const c=cfg.medium;outer.dataset.cardSurfaceOpacity=String(c.outerOpacity);
    const content=inner(c.innerWhite,{paddingLeft:textPadding+'px',paddingRight:textPadding+'px'});
    content.append(field(0,c.labelSize,'category-label',{marginBottom:'12px',letterSpacing:'1px'}),field(1,c.titleSize,'category-ink',{marginBottom:'8px',lineHeight:'1.35'}),field(2,c.bodySize,null,{lineHeight:'1.7'}));outer.append(content);
  }else{
    const c=cfg.smallRow;outer.dataset.cardSurfaceOpacity=String(c.outerOpacity);
    const table=node('table',{boxSizing:'border-box',width:'100%',border:'0',borderCollapse:'separate',borderSpacing:cfg.gap+'px',tableLayout:'fixed',fontSize:'16px'});
    table.setAttribute('role','presentation');table.setAttribute('border','0');table.setAttribute('cellpadding','0');table.setAttribute('cellspacing',String(cfg.gap));
    const body=node('tbody'),row=node('tr');
    for(let i=0;i<3;i++){
      const cell=node('td',{boxSizing:'border-box',width:(100/3)+'%',padding:'12px '+textPadding+'px',verticalAlign:'top',border:'0',borderRadius:cfg.innerRadius+'px',minWidth:'0'});cell.dataset.cardWhite=String(c.innerWhite[i]);
      cell.append(field(i*3,c.labelSize,'category-label',{marginBottom:'10px'}),field(i*3+1,c.titleSize,'category-ink',{marginBottom:'8px',lineHeight:'1.4'}),field(i*3+2,c.bodySize,null,{lineHeight:'1.6'}));row.append(cell);
    }
    body.append(row);table.append(body);outer.append(table);
  }
  return outer;
}
function paint(article,p,full,Theme){
  const cfg=Theme.data.creativeCards;
  for(const outer of article.querySelectorAll('[data-card-surface-opacity]')){
    outer.style.backgroundColor=full?'#FFFFFF':Theme.mix('#FFFFFF',p.primary,.06);
    outer.style.backgroundImage=full?'radial-gradient(ellipse at '+Theme.data.gradients.warmLightPosition+','+Theme.rgba(Theme.data.colors.warmLight,cfg.warmOpacity)+' 0%,'+Theme.rgba(Theme.data.colors.warmLight,0)+' '+cfg.warmEnd+'%),'+Theme.gradient(p,Number(outer.dataset.cardSurfaceOpacity)):'none';
  }
  for(const inner of article.querySelectorAll('[data-card-white]'))inner.style.backgroundColor=full?Theme.rgba('#FFFFFF',Number(inner.dataset.cardWhite)):'#FFFFFF';
  for(const rule of article.querySelectorAll('[data-card-rule]')){rule.style.backgroundColor=p.primary;rule.style.backgroundImage=full?Theme.gradient(p):'none';}
}
window.SelfUiCards={names,defaults,placeholders,has,singleLine,render,paint};
})();
