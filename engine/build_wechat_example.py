# -*- coding: utf-8 -*-
"""运行 python3 engine/build_wechat_example.py 生成独立的 index.html。"""
from pathlib import Path
import base64
from html import escape
import json
from theme_data import theme_script, mix_hex, background_script

ROOT = Path(__file__).resolve().parents[1]
def read(relative):
    return json.loads((ROOT / relative).read_text(encoding='utf-8'))

BRAND = read('design-tokens/brand.json')
COLORS = read('design-tokens/colors.json')
CATEGORIES = read('design-tokens/categories.json')
TYPE = read('design-tokens/typography.json')
SPACING = read('design-tokens/spacing.json')
FX = read('design-tokens/effects.json')
LAYOUT = read('design-tokens/layout.json')
GRADIENTS = read('design-tokens/gradients.json')
ARTICLE_STYLE = read('design-tokens/article-style.json')
APPEARANCE = read('config/article-themes.json')
CLASSICAL_ONLY = APPEARANCE['edition'] == 'classical'
assert APPEARANCE['default'] in APPEARANCE['themes']
assert APPEARANCE['storagePrefix']
DATA = read('examples/article.json')
CATEGORY = CATEGORIES[DATA['category']]
B = COLORS['brand']

def rgba(hex_color, opacity):
    values = [int(hex_color[i:i+2], 16) for i in (1, 3, 5)]
    return 'rgba(%s,%s)' % (','.join(map(str, values)), opacity)

def style(values):
    return ';'.join(f'{key}:{value}' for key, value in values.items()) + ';'

def el(tag, content='', css=None, **attrs):
    if css is not None:
        attrs['style'] = style(css) if isinstance(css, dict) else css
    attr_text = ''.join(f' {key.replace("_", "-")}="{escape(str(value), quote=True)}"' for key, value in attrs.items())
    return f'<{tag}{attr_text}>{content}</{tag}>'

def text(tag, value, css, **attrs):
    return el(tag, escape(value), css, **attrs)

def gradient(palette, opacity=1):
    colors = [palette[key] for key in ('primary', 'secondary', 'tertiary')]
    if opacity != 1:
        colors = [rgba(value, opacity) for value in colors]
    stops = GRADIENTS['stops']
    return 'linear-gradient(%s,%s)' % (GRADIENTS['direction'], ','.join(f'{value} {stop}%' for value, stop in zip(colors, stops)))

def surface(palette, full, opacity=1):
    if not full:
        return {'background-color': mix_hex('#FFFFFF',palette['primary'],.06)}
    return {'background-color': '#FFFFFF' if opacity < 1 else palette['primary'], 'background-image':
        'radial-gradient(ellipse at %s,%s 0%%,rgba(255,242,219,0) 85%%),%s' %
        (GRADIENTS['warmLightPosition'], rgba(COLORS['warmLight'], .88), gradient(palette, opacity))}

def ink_css(kind, full):
    palette = B if kind == 'brand' else CATEGORY
    result = {'color': palette['ink']}
    if full:
        colors = B['inkGradient'] if kind == 'brand' else [CATEGORY['ink'], mix_hex(CATEGORY['ink'],CATEGORY['secondary'],.3)]
        result.update({'background-image': 'linear-gradient(90deg,' + ','.join(colors) + ')',
            'background-clip': 'text', '-webkit-background-clip': 'text', '-webkit-text-fill-color': 'transparent'})
    return result

def ink(value, kind, full):
    return text('span', value, ink_css(kind, full), data_color_role='brand-ink' if kind=='brand' else 'category-ink')

BODY = {'margin': '0 0 %spx' % SPACING['paragraphGap'], 'font-size': '%spx' % TYPE['body']['fontSize'],
    'line-height': TYPE['body']['lineHeight'], 'letter-spacing': '%spx' % TYPE['body']['letterSpacing'],
    'color': COLORS['text'], 'font-weight': TYPE['body']['fontWeight'], 'text-indent':'0', 'text-align':'left'}
META = {'margin': '0', 'font-size': '9px', 'line-height': '1.5', 'letter-spacing': '1px', 'color': CATEGORY['ink']}

def classical_brand_header(full=False):
    css = {'margin':'0 0 28px','padding':'0','text-indent':'0'}
    return el('section',
        text('p', BRAND['nameEN'], {'margin':'0 0 8px','font-size':'10px','line-height':'1.5','font-weight':'600','letter-spacing':'2px','color':B['ink']}) +
        text('p', BRAND['nameCN'], {'margin':'0 0 10px','font-size':'26px','line-height':'1.35','font-weight':'600','color':B['primary']},data_color_role='brand-heading') +
        el('p',dots(10),{'margin':'0 0 20px','font-size':'10px','line-height':'12px'},data_brand_dots='true') +
        el('section','',{'height':'1px','background-color':mix_hex('#FFFFFF',B['secondary'],.2),'width':'100%'}),css,data_component='brand-header')

def dots(size=6.6):
    return ''.join(el('span','●',{'display':'inline-block','vertical-align':'middle','font-size':f'{size}px','line-height':'12px','color':B[key],'margin-right':'6px'}) for key in ('primary','secondary','tertiary'))

def window_frame(palette, full, margin):
    return {'box-sizing':'border-box','margin':margin,'padding':'8px','border-radius':'24px',**surface(palette,full),'text-indent':'0'}

def window_inner(palette, full):
    return {'padding':'5px 10px 10px','border-radius':'18px','background-color':rgba('#FFFFFF',.72) if full else mix_hex('#FFFFFF',palette['primary'],.025)}

def brand_header(full):
    if CLASSICAL_ONLY:
        return classical_brand_header(full)
    # 品牌色来自 colors.json，外框与章节共用参数。顶栏两端都用行内文字，无需浮动和定位。
    frame=window_frame(B,full,'0 0 28px')
    # 即使粘贴时渐变被过滤，仍然有一圈浅色底。
    frame['background-color']=mix_hex('#FFFFFF',B['primary'],.13)
    label={'display':'inline-block','vertical-align':'middle','margin':'0','font-size':'10px','line-height':'12px'}
    marks=''.join(text('span','●',{'color':B[key],'margin-right':'6px'}) for key in ('primary','secondary','tertiary'))
    top=el('section',
        el('p',marks,{**label,'width':'30%'},data_brand_dots='true')+
        text('p',BRAND['nameEN'],{**label,'width':'70%','text-align':'right','letter-spacing':'1.5px','font-weight':'600','color':B['ink']}),
        {'font-size':'0','line-height':'0','letter-spacing':'0'})
    name=text('p',BRAND['nameCN'],{'margin':'26px 0 0','font-size':'26px','line-height':'1.35','font-weight':'600','color':B['primary']},data_color_role='brand-heading')
    inner=el('section',top+name,{**window_inner(B,full),'box-sizing':'border-box','min-height':'108px','padding':'5px 10px 20px'},data_brand_window='true')
    return el('section',inner,frame,data_component='brand-header')

def chapter(number, title, full):
    css=window_frame(CATEGORY,full,'32px 0 24px')
    chapter_dots=''.join(el('span','●',{'display':'inline-block','font-size':'10px','line-height':'12px','color':CATEGORY[key],'margin-right':'5px'},data_color_role='category-dot',data_palette_channel=key) for key in ('primary','secondary','tertiary'))
    chrome=el('p',chapter_dots+text('span',BRAND['nameEN'],{'float':'right','font-size':'8px','line-height':'12px','color':CATEGORY['ink']},data_color_role='category-label'),{'margin':'0 0 8px','font-size':'10px','line-height':'12px'})
    badge=el('section',text('p','CHAPTER',{'margin':'0','font-size':'8px','line-height':'1.5','letter-spacing':'0','color':CATEGORY['ink']},data_color_role='category-label')+
        text('p',f'{number:02d}',{'margin':'0','font-size':f'{ARTICLE_STYLE["chapterNumberSize"]}px','line-height':'1.15','font-weight':'600','color':CATEGORY['ink']},data_chapter_number='true',data_color_role='category-label'),
        {'box-sizing':'border-box','display':'inline-block','width':f'{ARTICLE_STYLE["chapterBadgeWidth"]}px','min-height':'73px','padding':'8px 4px','border-radius':'17px','vertical-align':'middle','text-align':'center','background-color':rgba('#FFFFFF',.48) if full else mix_hex('#FFFFFF',CATEGORY['primary'],.13)},data_chapter_badge='true')
    offset=ARTICLE_STYLE['chapterBadgeWidth']+ARTICLE_STYLE['chapterGap']
    heading=el('h1',text('span',title,{'color':CATEGORY['ink']},data_color_role='category-heading'),
        {'box-sizing':'border-box','display':'inline-block','width':f'calc(100% - {offset}px)','vertical-align':'middle','margin':f'0 0 0 {ARTICLE_STYLE["chapterGap"]}px','font-size':f'{ARTICLE_STYLE["chapterTitleSize"]}px','line-height':'1.3','font-weight':'600','letter-spacing':'0','text-indent':'0'})
    row=el('section',badge+heading,{'width':'100%','font-size':'0','line-height':'1.3'},data_chapter_row='true')
    return el('section',el('section',chrome+row,window_inner(CATEGORY,full),data_chapter_content='true'),css,data_component='chapter')

def h2(label, full):
    css={'margin':'24px 0 16px','padding':f'0 0 0 {ARTICLE_STYLE["ruleGap"]}px','border-left':f'{ARTICLE_STYLE["ruleWidth"]}px solid '+CATEGORY['primary'],
        'font-size':f'{ARTICLE_STYLE["sectionTitleSize"]}px','line-height':'1.5','font-weight':'600','letter-spacing':'0','text-indent':'0','text-align':'left'}
    return el('h2',text('span',label,{'color':CATEGORY['ink']},data_color_role='category-heading'),css,data_component='h2',data_color_scope='category')

def bento(data, full):
    outer = {'box-sizing':'border-box','margin':'24px 0','border-radius':'24px',
        'box-shadow':FX['shadow'],**surface(CATEGORY,full)}
    main = text('p', data['label'], {**META,'margin':'0 0 17px'},data_color_role='category-label')
    main += ''.join(el('p',ink(line,'category',full),{'margin':'0 0 3px','font-size':'26px','line-height':'1.35','font-weight':'600','letter-spacing':'0'}) for line in data['main'])
    def small(item, opacity):
        return el('section',text('p',item['label'], {**META,'margin':'0 0 8px'},data_color_role='category-label') +
            el('p',ink(item['text'],'category',full), {'margin':'0','font-size':'15px','line-height':'1.5','font-weight':'600','letter-spacing':'0'}),
            {'box-sizing':'border-box','padding':'11px 10px','border-radius':'18px','background-color':rgba('#FFFFFF',opacity) if full else '#FFFFFF'})
    side = small(data['upper'],FX['bentoWhite'][1]) + el('section','',{'height':'8px'}) + small(data['lower'],FX['bentoWhite'][2])
    if full:
        ratio=LAYOUT['bento']['ratio']
        left_percent=round(ratio[0]/sum(ratio)*100,4)
        inner = el('table',el('tbody',el('tr',
            el('td',main,{'box-sizing':'border-box','width':f'{left_percent}%','padding':'14px','vertical-align':'middle',
                'border-radius':'18px','background-color':rgba('#FFFFFF',FX['bentoWhite'][0])}) +
            el('td',side,{'width':f'{100-left_percent}%','padding':'0','vertical-align':'top'}),{'padding':'0'}),{'padding':'0'}),
            {'width':'100%','border-collapse':'separate','border-spacing':'8px','table-layout':'fixed','font-size':'16px'},role='presentation')
    else:
        inner = el('section',el('section',main,{'padding':'16px','background-color':'#FFFFFF','border-radius':'18px','margin':'0 0 8px'}) + side, {'padding':'8px'})
    return el('section',inner,outer,data_component='bento',data_color_scope='category')

def task_card(lines, full):
    css={'margin':'20px 0 24px','padding':'8px','border-radius':'24px',**surface(CATEGORY,full,.55)}
    inner=text('p','WRITING BRIEF / 写作任务示例',{**META,'margin':'0 0 12px'},data_color_role='category-label')
    inner+=''.join(text('p',line,{**BODY,'margin':'0 0 10px'}) for line in lines)
    return el('section',el('section',inner,{'padding':'16px','border-radius':'18px','background-color':rgba('#FFFFFF',.78) if full else '#FFFFFF'}),css,data_component='task',data_color_scope='category')

def brand_footer(full):
    css={'margin':'32px 0 0','padding':'8px','border-radius':'24px',**surface(B,full,FX['footerGradient'])}
    words=text('p',BRAND['nameEN'],{'margin':'0 0 12px','font-size':'9px','line-height':'1.5','letter-spacing':'1.5px','color':B['ink']})
    slogan=''.join(el('p',ink(line,'brand',full),{'margin':'0','font-size':'30px','line-height':'1.13','font-weight':'600','letter-spacing':'0'}) for line in BRAND['sloganLines'])
    words+=el('section',slogan,{'margin':'0 0 14px','padding':'0 0 0 11px','border-left':'3px solid '+B['secondary']})
    words+=text('p',BRAND['sloganEN'],{'margin':'0','font-size':'10px','line-height':'1.5','letter-spacing':'1px','color':B['ink']})
    return el('section',el('section',words,{'padding':'14px 12px 12px','border-radius':'18px',
        'background-color':rgba('#FFFFFF',FX['footerWhite']) if full else mix_hex('#FFFFFF',B['primary'],.025)}),css,data_component='brand-footer')

def article(full):
    parts=[el('header',text('h1',DATA['title'],{'margin':'0 0 24px','padding':'0','font-size':'23px','line-height':'1.45','font-weight':'600','letter-spacing':'0','color':'#30313B','overflow-wrap':'anywhere'},**{'class':'article-title-preview'}),data_component='article-title'),brand_header(full),text('p',CATEGORY['english']+' / '+CATEGORY['name'],
        {'margin':'0 0 12px','font-size':'10px','line-height':'1.5','letter-spacing':'1px','color':CATEGORY['ink']},data_component='category-label'),text('p',DATA['intro'],BODY)]
    for i,section in enumerate(DATA['sections'],1):
        parts.append(chapter(i,section['title'],full))
        for j,sub in enumerate(section['subsections'],1):
            parts.append(h2(f'{i}.{j} '+sub['title'],full))
            parts.extend(text('p',p,BODY) for p in sub['paragraphs'])
            if 'bento' in sub:
                parts.append(bento(sub['bento'],full))
            if 'task' in sub:
                parts.append(task_card(sub['task'],full))
    parts.append(brand_footer(full))
    parts.append(text('p',DATA['footnote'],{'margin':'16px 0 0','font-size':'11px','line-height':'1.7','color':'#777777'},data_component='article-footnote'))
    return el('section','\n'.join(parts), {'box-sizing':'border-box','width':'100%','margin':'0','padding':f'24px {SPACING["pagePadding"]}px 28px',
        'background-color':'#FFFFFF','font-size':'16px','line-height':'1.7','letter-spacing':'0.5px',
        'font-weight':'400','color':COLORS['text'],'text-align':'left','text-indent':'0','overflow-wrap':'break-word'},
        id='article-full' if full else 'article-simple', data_category=DATA['category'], data_version='full' if full else 'simple')

PAGE_CSS='''
*{box-sizing:border-box}body{margin:0;background:#F3F3F7;color:#30313B;font:14px/1.7 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif}
.workspace{max-width:1240px;margin:auto;padding:32px 26px;display:grid;grid-template-columns:minmax(280px,1fr) minmax(0,var(--preview-width,375px));gap:clamp(24px,5vw,66px);align-items:start}
.guide{position:sticky;top:20px;max-height:calc(100dvh - 40px);overflow-y:auto;overscroll-behavior:contain;padding:4px 12px 12px 4px;scrollbar-gutter:stable}.eyebrow{font-size:10px;letter-spacing:2px;color:#7563BB;margin:0 0 15px}.guide h2{font-size:28px;line-height:1.35;margin:0 0 12px;font-weight:600}
.muted{color:#727383}.version-list{display:flex;gap:8px;margin:22px 0 10px}button{cursor:pointer;border:1px solid #DBDAE8;background:#FFF;color:#5858BE;border-radius:10px;padding:10px 13px;font:inherit;font-size:13px}
.version-list button[aria-pressed=true]{background:#5858BE;color:#FFF;border-color:#5858BE}.actions{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.primary{background:#5858BE;color:#FFF;border-color:#5858BE}
label{display:block;font-size:11px;color:#727383;margin-top:22px;margin-bottom:7px}input{display:block;width:100%;padding:12px 13px;border:1px solid #DBDAE8;border-radius:10px;font:inherit;color:#35374F;background:#FFF}
#copy-decoration-hint{margin:10px 0 0;color:#535469;font-size:12px;line-height:1.6}
#copy-decoration-hint button{margin-left:6px;padding:0 3px;border:0;background:transparent;font-size:12px;text-decoration:underline;text-underline-offset:3px}
#copy-status{color:#5858BE;font-size:12px;min-height:1.6em;margin:10px 0}.palette{padding:14px;background:#FFF;border-radius:12px;margin:18px 0;color:#646575;font-size:12px}.chip{display:inline-block;width:10px;height:10px;border-radius:50%;margin:0 5px 0 10px}.chip:first-child{margin-left:0}
details{margin:16px 0;color:#656675;font-size:12px}summary{cursor:pointer;color:#5858BE}.steps{padding-left:20px}.steps li{margin:8px 0}.notice{border-left:3px solid #8981D8;padding-left:12px;color:#6F6B80;font-size:12px;margin:20px 0}a{color:#5858BE;text-underline-offset:3px}
.preview-label{font-size:10px;color:#888895;letter-spacing:1px;display:flex;justify-content:space-between;margin:0 0 12px}.paper{width:var(--preview-width,375px);background:#FFF;border-radius:18px;outline:1px solid #E3E2ED;overflow:hidden;box-shadow:0 8px 35px #2D2A4B0C}
.article-title-preview{margin:0 0 24px;padding:0;font-size:23px;line-height:1.4;font-weight:600;letter-spacing:0;color:#30313B}.version-panel[hidden]{display:none!important}
.preview{min-width:0}.paper{max-width:100%}.article-title-preview{overflow-wrap:anywhere}
.writing-mode-panel{margin:18px 0 8px}.writing-mode-panel select{display:block;width:100%;min-width:0;padding:11px 12px;border:1px solid #DBDAE8;border-radius:10px;background:#FFF;color:#35374F;font:inherit}.mode-description{font-size:13px;color:#626575;margin:8px 0}.mode-structure{font-size:12px;color:var(--topic-ink);margin:8px 0 10px;line-height:1.7}.mode-hint{font-size:11px;color:#777787;margin:7px 0}#writing-mode-label{color:var(--topic-ink);letter-spacing:0}.preview-label{flex-wrap:wrap;gap:6px}
.block-composer{margin:18px 0;padding:16px;background:#FFFFFF;border:1px solid #E3E2ED;border-radius:14px}.block-composer h3{font-size:16px;margin:0 0 6px}.block-tip,#block-selection{font-size:12px;color:#727383;margin:6px 0 10px}.block-add{display:flex;gap:8px;flex-wrap:wrap}.block-add select{min-width:0;flex:1;padding:10px;border:1px solid #DBDAE8;border-radius:10px;background:#FFF;font:inherit;color:var(--topic-ink)}.block-composer textarea{width:100%;resize:vertical;min-height:110px;padding:10px;font:inherit;font-size:13px;line-height:1.6;border:1px solid #DBDAE8;border-radius:10px;background:#FFF;color:#30313B}.block-composer button:disabled{opacity:.4;cursor:default}.block-composer details{margin-bottom:0}.block-composer .actions{gap:6px}.block-composer button{padding:8px 10px}
[data-editing=true] [data-block-id][data-selected]{outline:2px solid var(--topic-primary);outline-offset:6px}
[data-edit-key][contenteditable]:empty:before{content:attr(data-placeholder);opacity:.45;pointer-events:none}
[data-edit-key][contenteditable]:empty{display:inline-block;min-width:4em;min-height:1.5em}
[data-block-type=paragraph][contenteditable]:empty{display:block;min-height:1.7em}
[data-card-field][contenteditable]:empty{display:block;min-width:0;max-width:100%}
textarea:focus-visible,select:focus-visible{outline:3px solid var(--topic-primary);outline-offset:2px}
button:focus-visible,input:focus-visible,summary:focus-visible,a:focus-visible{outline:3px solid #8981D8;outline-offset:3px}
@media(max-width:1050px){.preview-wide .workspace{display:block}.preview-wide .guide{position:static;max-height:none;overflow:visible;margin-bottom:24px}.preview-wide .preview{max-width:578px;width:100%;margin:auto}}
@media(max-width:900px){.workspace{display:block;padding:24px 0}.guide{position:static;max-height:none;overflow:visible;scrollbar-gutter:auto;padding:0 20px 20px}.preview{max-width:var(--preview-width,375px);margin:auto;width:100%}.preview-label{padding:0 14px}.paper{width:100%;border-radius:0;border-left:0;border-right:0}.paper>section{width:100%!important}.guide h2{font-size:26px}}
@media print{.guide,.preview-label,.article-title-preview{display:none}.workspace{display:block;padding:0}.preview,.paper{margin:auto;width:375px;max-width:100%;border:0;box-shadow:none}.paper>section{width:100%!important}}
'''

SCRIPT='''
(()=>{'use strict';const say=s=>document.getElementById('copy-status').textContent=s;
document.querySelectorAll('[data-version-button]').forEach(b=>b.addEventListener('click',()=>{const current=b.dataset.versionButton;document.querySelectorAll('[data-panel]').forEach(p=>p.hidden=p.dataset.panel!==current);document.querySelectorAll('[data-version-button]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));document.getElementById('current-version').textContent=current==='full'?'完整视觉版':'简化兼容版';say('已切换。复制按钮只复制当前版本的正文。');}));
document.getElementById('copy-title').addEventListener('click',async()=>{const t=document.getElementById('article-title');try{await navigator.clipboard.writeText(t.value);say('标题已复制，粘贴到独立标题栏。');}catch(e){t.focus();t.select();say('标题已选中，请按 ⌘C / Ctrl+C。');}});
})();
'''

def appearance_script():
    data=read('config/article-themes.json')
    for theme in data['themes'].values():
        if 'asset' in theme:
            theme['motif']='data:image/png;base64,'+base64.b64encode((ROOT/theme['asset']).read_bytes()).decode('ascii')
    return (ROOT/'engine/wechat_appearance.js').read_text(encoding='utf-8').replace('__APPEARANCE_DATA__',json.dumps(data,ensure_ascii=False).replace('</','<\\/'))

def build():
    full=article(True)
    simple=article(False)
    # 古典题头留在正文外的模板中，避免隐藏文字进入复制内容。
    header_template='' if APPEARANCE['edition']!='combined' else '<template id="classical-brand-header">'+classical_brand_header()+'</template>'
    html='''<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>''' + escape(BRAND['nameCN']) + ''' · 微信公众号文章写作</title><style>'''+PAGE_CSS+'''</style></head><body><div class="workspace"><aside class="guide"><p class="eyebrow">KNOWLEDGE LAB / WECHAT TEST</p><h2>微信公众号<br>文章写作与排版</h2><p class="muted">选择文章栏目，在预览里编辑文字。<br>复制或下载排版后，到公众号保存草稿。</p>
<div class="version-list"><button type="button" data-version-button="full" aria-pressed="true">完整视觉版</button><button type="button" data-version-button="simple" aria-pressed="false">简化兼容版</button></div>
<label for="article-title">标题单独填入公众号标题栏</label><input id="article-title" readonly value="'''+escape(DATA['title'],quote=True)+'''">
<div class="actions"><button class="primary" type="button" id="copy-body">复制当前正文</button><button type="button" id="select-body">选中正文</button><button type="button" id="copy-title">复制标题</button></div><p id="copy-status" role="status" aria-live="polite">仅复制当前版本正文，不含本栏说明与外部标题。</p>
<div class="palette"></div>
<details open><summary>怎么放到公众号？</summary><ol class="steps"><li>登录 <a href="https://mp.weixin.qq.com/" target="_blank" rel="noopener noreferrer">微信公众平台</a>，新建图文。</li><li>标题单独填写，点击正文区域，按 ⌘V / Ctrl+V 普通粘贴。</li><li>按后台要求补充封面等信息，保存为草稿。</li><li>古典完整版可直接复制。需要带云纹时，在“公众号云纹设置”中填写对应的图片地址，再复制。保存草稿后请用手机预览。</li></ol></details>
<details><summary>按钮无效时怎么复制？</summary><p>点“选中正文”后按 ⌘C / Ctrl+C。不要全选整个网页。切换版本后重新复制。</p></details>
<div class="notice">完整视觉版保留渐变、双层窗口和主一副二卡片；简化版改成纯色与单列。两版文字相同。<strong>实际微信兼容性待你粘贴、保存草稿并用手机预览验证。</strong></div>
<p class="muted" style="font-size:11px"><a href="README.md">查看使用说明</a></p><noscript><p>请手动拖选右侧正文复制。未启用脚本时只显示完整视觉版。</p></noscript></aside>
<main class="preview"><p class="preview-label"><span id="current-version">完整视觉版</span><span id="preview-width-label">375px 手机参考</span></p><div class="paper"><div class="version-panel" data-panel="full">'''+full+'''</div><div class="version-panel" data-panel="simple" hidden>'''+simple+'''</div></div></main></div>'''+header_template+'''<script>'''+SCRIPT+'''</script></body></html>'''
    modules = ['wechat_export', 'wechat_media_export', 'wechat_cards', 'wechat_end',
               'brand_signoff', 'wechat_signoff', 'wechat_blocks', 'wechat_modes', 'wechat_writing']
    scripts = [(ROOT / 'engine' / (name + '.js')).read_text(encoding='utf-8') for name in modules]
    extra = '\n'.join([appearance_script(), *scripts])
    html=html.replace('<script>'+SCRIPT, '<script>'+theme_script()+'</script><script>'+background_script()+'</script><script>'+SCRIPT)
    html=html.replace('</script></body>', '</script><script>'+extra+'</script></body>')
    ui_css='''<style>
body{background:var(--topic-canvas,#F3F3F7)}
button,summary,a,#copy-status{color:var(--topic-ink,#5056A9)}
.primary,.version-list button[aria-pressed=true]{background:var(--topic-ink,#5056A9);border-color:var(--topic-ink,#5056A9);color:#FFFFFF}
button:focus-visible,input:focus-visible,summary:focus-visible,a:focus-visible{outline-color:var(--topic-primary,#5858BE)}
.notice{border-left-color:var(--topic-primary,#5858BE)}
</style>'''
    # 单文件可独立分发，在页头注释中保留完整许可和素材范围。
    license_text = (ROOT / 'LICENSE').read_text(encoding='utf-8')
    notice = (ROOT / 'NOTICE.md').read_text(encoding='utf-8')
    attribution = f'<!--\n{license_text}\n{notice}-->\n'
    html=html.replace('</head>',ui_css+attribution+'</head>',1)
    target=ROOT/'index.html'
    target.write_text(html,encoding='utf-8')
    print('已生成', target.name, '·', ' / '.join(t['name'] for t in APPEARANCE['themes'].values()))

if __name__=='__main__':
    build()
