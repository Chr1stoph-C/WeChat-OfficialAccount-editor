## 微信公众号文章编辑器 · 双主题版

解压后用 Chrome 或 Edge 双击打开 [index.html](index.html)，就能在浏览器里写稿、预览和复制排版。无需安装依赖或启动服务器。

默认使用「现代 · 计算机技术」。在「文章栏目」切换到「古典 · 玄黑朱金」，同一篇文章可以直接对比两种排版。

| 现代 · 计算机技术 | 古典 · 玄黑朱金 |
| --- | --- |
| ![计算机技术预览](docs/computer.png) | ![玄黑朱金预览](docs/classical-crimson.png) |

## 写第一篇文章

1. 选择 V1 轻量笔记、V2 主题长文或 V3 深度文章。三个模式分别存稿。
2. 填写标题，点「编辑正文」直接改右侧示例。也可以在「新增写作框」粘贴基础 Markdown，插入标题、段落、引用或列表。
3. 选择完整视觉版或简化兼容版，分别查看 375px 手机宽度和 578px 编辑区宽度。正文复制后宽度自适应。
4. 点「完成编辑」，再点「保存本机草稿」。换电脑、移动文件或清理浏览器之前，先下载完整预览留存。
5. 点「复制当前正文」，粘贴到公众号正文区域，标题另填。只取一段时，选中右侧内容，点「复制本块」。

草稿、背景、落款和设置保存在当前浏览器。不同版本使用独立存储空间。下载的 HTML 用于预览或复制排版，无法还原为编辑器草稿。发布前请在公众号中保存、重新打开并用手机检查排版。

## 带云纹复制

玄黑朱金的完整预览直接显示内嵌云纹。标题和章节编号始终是可编辑文字。

- 只复制排版时，可以留空「公众号云纹设置」，复制的正文将省略云纹，本地预览照常显示。
- 需要在公众号保留云纹时，先下载原云纹素材，上传到自己的公众号，复制该图片的 `mmbiz.qpic.cn` 地址并填入设置。再复制正文或下载公众号正文。
- 完整视觉版的「下载公众号正文」需要有效图片地址。「下载完整预览」可直接带上本地云纹。

## 修改与测试

| 要修改的内容 | 文件 |
| --- | --- |
| 初始示例文章 | [examples/article.json](examples/article.json) |
| 题头与品牌落款 | [design-tokens/brand.json](design-tokens/brand.json) 和 [config/brand-signoff.json](config/brand-signoff.json) |
| 写作模式和提纲 | [config/writing-modes.json](config/writing-modes.json) |
| 栏目配置和本机存储前缀 | [config/article-themes.json](config/article-themes.json) |
| 基础色卡与排版 | [design-tokens/categories.json](design-tokens/categories.json) 和 [design-tokens/article-style.json](design-tokens/article-style.json) |
| 编辑、复制与下载 | [engine/wechat_writing.js](engine/wechat_writing.js) 和 [engine/wechat_export.js](engine/wechat_export.js) |
| 云纹原图 | [crimson-clouds-trim.png](assets/themes/classical/crimson-clouds-trim.png) |

在项目根目录运行 `python3 engine/build_wechat_example.py` 重新生成 `index.html`。生成器只用 Python 标准库。示例文件提供初始内容和卡片模板，修改示例文字时保留各类内容块的结构。

用 Node.js 24 和 Chrome 运行 `node tests/check_copy_block.mjs`。测试使用临时浏览器资料和模拟剪贴板，检查内容块、三种模式、草稿恢复和 HTML 导出。若 Chrome 不在 macOS 默认路径，请将 `CHROME_PATH` 设置为浏览器可执行文件的绝对路径。

## 许可与素材

本项目代码采用 [MIT 许可证](LICENSE)，版权署名为 `Copyright (c) 2026 Chr1stoph-C`。可以使用、修改、分发和商用代码。分发代码副本或其重要部分时，请保留版权和许可声明。

品牌标识、示例文章、预览图和云纹素材单独管理，详见[授权范围](NOTICE.md)。生成的 `index.html` 在源码注释中保留了许可证全文和素材说明。
