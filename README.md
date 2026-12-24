# Zotero 体检（Zotero Checkup）

一键检查 Zotero 的 Word / WPS 加载项、GB/T 7714 国标样式、数据目录，缺什么补什么。

作者：小猫Lolita日记 · 主页：https://github.com/haitaibaobaobao-sketch/zotero-checkup

## 它能做什么

在 Zotero 的「工具」菜单里多一个「**Zotero 体检…**」，点开就会检查：

- **Word 加载项**：Word 的启动文件夹里有没有 Zotero.dotm（Word 里没有 Zotero 标签，多半是这个缺了）
- **WPS 加载项**：WPS 的启动文件夹里有没有 Zotero.dotm（WPS 一更新，这个文件经常被冲掉）
- **GB/T 7714 样式**：Zotero 里有没有装国标参考文献样式
- **数据目录**：Zotero 数据目录在不在
- **Zotero 自带的 Zotero.dotm**：Zotero 安装目录里那份源文件在不在

**一键修复**：Word / WPS 加载项缺了，点「一键修复」，自动把 Zotero 自带的 Zotero.dotm 复制到对应的启动文件夹。改完完全退出 Word / WPS 再重新打开就生效。

## 安装

1. 到 Releases 下载 `zotero-checkup-1.0.2.xpi`
2. 打开 Zotero → 工具 → 插件（旧版叫附加组件）
3. 点右上角齿轮 → 「Install Add-on From File…」（从文件安装插件）
4. 选下载好的 `.xpi`，重启 Zotero
5. 工具菜单里点「Zotero 体检…」

## 兼容性

- Zotero 7 / 8 / 9 / 10（Windows）
- 需要 Zotero 安装目录里有 `integration/word-for-windows/Zotero.dotm`（Zotero 7 起自带的那个）
- WPS 用加载项需要装 WPS VBA 支持，没装的话体检会提示

## 许可证

MIT
