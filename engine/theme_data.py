"""读取公众号编辑器的品牌、排版及栏目配置。"""
from pathlib import Path
import hashlib
import json

ROOT = Path(__file__).resolve().parents[1]
VERSION = '2026-11-27.3'

def mix_hex(a,b,t):
    return '#' + ''.join('%02x' % int(int(a[i:i+2],16)*(1-t)+int(b[i:i+2],16)*t+.5) for i in (1,3,5))

def theme_data():
    def read(name):
        return json.loads((ROOT / 'design-tokens' / name).read_text(encoding='utf-8'))
    data = {'version': VERSION, 'brand': read('brand.json'), 'colors': read('colors.json'),
            'categories': read('categories.json'), 'gradients': read('gradients.json'),
            'backgrounds': read('backgrounds.json'),
            'articleStyle': read('article-style.json'),
            'creativeCards': read('creative-cards.json'),
            'endSection': json.loads((ROOT / 'config/end-section.json').read_text(encoding='utf-8')),
            'brandSignoff': json.loads((ROOT / 'config/brand-signoff.json').read_text(encoding='utf-8')),
            'writingModes': json.loads((ROOT / 'config/writing-modes.json').read_text(encoding='utf-8'))}
    data['brandSignoff']['brandColor'] = data['colors']['brand']['primary']
    data['brandSignoff']['qrRadius'] = read('radius.json')['inner']
    assert data['categories'], '缺少基础色卡'
    for palette in data['categories'].values():
        for key in ('primary', 'secondary', 'tertiary', 'ink'):
            value = palette[key]
            assert len(value) == 7 and value.startswith('#')
            int(value[1:], 16)
    data['hash'] = hashlib.sha256(json.dumps(data, ensure_ascii=False, sort_keys=True).encode()).hexdigest()[:12]
    return data

def theme_script():
    return (ROOT / 'engine/theme_common.js').read_text(encoding='utf-8').replace(
        '__THEME_DATA__', json.dumps(theme_data(), ensure_ascii=False).replace('</', '<\\/'))

def background_script():
    return (ROOT / 'engine/backgrounds.js').read_text(encoding='utf-8')
