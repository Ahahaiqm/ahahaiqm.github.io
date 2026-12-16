# 夜航手记

[访问博客](https://ahahaiqm.github.io/) · [查看部署记录](https://github.com/Ahahaiqm/ahahaiqm.github.io/actions)

## 发布文章

在仓库首页点击 Add file → Create new file。参考 [示例文章](procedural-orbit.md)，用小写字母、数字和短横线命名，例如 my-first-post.md。把下方内容复制进去，替换标题、日期、标签、摘要和正文，再提交到 main。GitHub Actions 会自动更新网站。

```markdown
---
title: 我的第一篇手记
category: 编程笔记
date: 2026-12-15
tags: 编程,学习笔记
description: 一句话介绍这篇文章。
cover: orbit.webp
---

## 小标题

在这里写正文。
```

封面可选。将图片上传到仓库根目录，在 cover 中填写文件名，或删除整行来隐藏封面。文件名决定文章链接，改标题不影响链接。二级标题会自动生成文章目录。发布新文章后，可以移除示例文章。

## 维护

- site.json 设置作者、头像和 GitHub 链接。
- home.json 的 featuredPost 可填写置顶文章文件名，省略 .md，留空则按日期倒序。
- about.html 是关于页正文。friends.json 是友链列表，每项填写 name、url 和 description。
- site.css 控制样式，site.js 负责搜索、收藏、主题和目录定位。
- 在本地使用 Node.js 22 或以上版本执行 `node build.mjs`，然后打开 dist/index.html。
