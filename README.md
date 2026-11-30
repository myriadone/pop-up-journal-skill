# 立体手帐 · Pop-up Journal Skill

> [!TIP]
> **想了解更多立体手帐内容？请关注抖音「杨一万」｜WeChat：`ymyriad`**（抖音、小红书同名）

把照片、票根和几句回忆做成一本可以打开、翻页和操作的桌面 3D 纸艺手帐。仓库包含创作指引、可复用的书本底座、机关白模和一套虚构的毕业样书《散场以后》。

## 先看效果

下面是 **Paper Memories** 录屏中的作品截图，展示旅行、聚会和日常生活如何变成立体纸景。截图为定制作品展示；仓库内可直接打开的示例为下方的毕业样书《散场以后》。

| 城市记忆 · 火车纸景 | 跨年回忆 · 夜空烟花 |
| :---: | :---: |
| ![火车、红砖厂房与人物组成的立体纸景](docs/screenshots/train-pop-up.jpg) | ![跨年人物立牌与夜空中绽放的烟花](docs/screenshots/fireworks.jpg) |
| **美食日记 · 店铺与人物拼贴** | **九寨沟 · 月光与萤火虫** |
| ![餐厅招牌、美食与人物表情组成的手帐页面](docs/screenshots/food-collage.jpg) | ![月光下的森林、溪流、动物纸景与萤火虫](docs/screenshots/forest-fireflies.jpg) |
| **回家以后 · 立体客厅** | **生活片段 · 纸上卧室** |
| ![带有沙发、茶几和照片墙的立体客厅](docs/screenshots/cozy-interior.jpg) | ![从书页上展开的书桌、窗户与床铺](docs/screenshots/bedroom.jpg) |

克隆或下载仓库后，用桌面浏览器打开以下 HTML。GitHub 文件页只展示源码，互动请在本地打开。

| 文件 | 可以体验什么 |
| --- | --- |
| [毕业样书 · 阅读版](demo/index.html) | 开合、翻页、拉车票读留言、放烟花、打开投影 |
| [毕业样书 · 编辑预览](demo/editor.html) | 改字、换图、微调平贴照片、撤回，并导出阅读版和可编辑配置 |
| [11 种机关白模](assets/offline-book/white-models.html) | 查看不同纸艺机关的展开和折叠方式 |

## 做自己的书

让支持 Skills 的助手读取 [SKILL.md](SKILL.md)，然后给它几张照片和一段回忆。先做一页可以操作的草稿，确定什么要立起来、什么要平贴、观众可以做什么，再扩展到整本书。

也可以直接用 Node.js 生成。把 `assets/graduation/` 复制到自己的项目，修改 `book.json` 并替换图片。图片路径相对于配置文件，支持 PNG、JPEG 和 WebP。也可从 [空白配置](references/offline-book.example.json) 开始。

```bash
node scripts/build_offline_book.cjs assets/graduation/book.json output/my-book.html
node scripts/build_offline_book.cjs assets/graduation/book.json output/my-book-editor.html --editor
```

HTML 已内嵌资源，可在桌面浏览器离线打开；无需启动服务器或安装 npm 依赖。构建命令不会覆盖已有文件。配置字段见 [离线底座说明](references/offline-book.md)。

## 可以复用什么

- **书本底座：**换封面和背景、调开合角度和视角、多跨页翻阅、逐页控制章节标题。
- **纸艺机关：**通用生成器支持平贴、M09 整片 V 翼立牌和 M05 拉条。其余机关可参考 [机关目录](references/classic-mechanisms.md) 选型，再定制接入。
- **场景互动：**按页配置雪、萤火虫、烟花和照片投影。现成效果由本页按钮触发，翻页或合书时停止；直接操作纸上物件或串联多段演出需要定制。见 [互动指引](references/scene-interactions.md)。
- **编辑和阅读分开：**编辑器可导出可重新构建的 JSON。阅读版从封面开始，不显示编辑控件。

`demo/` 内置毕业样书只使用虚构校园插画和机关示意图；上方作品截图单独保存在 `docs/screenshots/` 中。Three.js 许可见[随附文件](assets/offline-book/THREE-LICENSE.txt)。

## 拼贴素材

- [胶带](assets/collage/tape)：7 款透明 PNG，包括素色、方格和条纹。
- [小贴纸](assets/collage/stickers)：6 款透明 PNG，包括相机、三叶草、雏菊、星星、蕨叶邮票和燕子邮票。

可以把这些素材合成到页图里，也可以请助手为指定页面做拼贴。现有编辑预览支持替换整张页图，没有独立的贴纸图层拖拽功能。

## 验证

```bash
node scripts/check_spread_visibility.mjs
node scripts/check_fold_invariants.mjs
```

毕业样书的开合、翻页、拉条、投影、编辑撤回和下载已在桌面 Chrome 兼容渲染模式检查。纸艺白模和数值检查不等于实体纸样验证。
