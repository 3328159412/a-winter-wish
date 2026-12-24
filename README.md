# A Winter Wish · 雪夜来信

一个单文件离线圣诞互动网页：礼物盒开场、粒子圣诞树、照片星河回忆、内嵌音乐和星空视觉。

## 在线预览

- 网页地址：https://3328159412.github.io/a-winter-wish/
- 仓库地址：https://github.com/3328159412/a-winter-wish

仓库根目录的 `index.html` 就是分享给朋友直接体验的成品页面。

## 项目介绍

- **开场礼物盒**：粉色礼物盒配金色称呼文案；点击后先开盖，停留片刻，再粒子化并合成圣诞树。
- **粒子圣诞树**：约 40000 颗粉色粒子构成树体，搭配黄色螺旋灯带、顶部暖光星和外围轨道星芒。
- **星河回忆**：点击圣诞树后，粒子、照片与星星环绕散开；支持拖拽 360° 查看，主标题在树态与回忆态之间保留。
- **星空背景**：星点闪烁，多颗大小不一的流星划过；部分流星带渐变拖尾，部分不显示拖尾。
- **内嵌单曲**：音乐在开场触发后贯穿礼盒、圣诞树、星河回忆等后续场景。

## 创作与修改说明

1. 不要直接维护生成后的 `index.html`；视觉、文案、照片和音频改动应放在 `source/` 源码目录。
2. 树体粒子、星芒、灯带和相机交互主要在 `source/dist/fir.js`、`source/dist/photos.js` 与场景接线文件中调整。
3. 星空、流星和闪烁效果主要在 `source/dist/sky-background.js`、`source/dist/sky-image.js` 中调整。
4. 音乐与素材数据在 `source/dist/audio.js`、`source/dist/custom-song.js`、`source/dist/audio-recordings.js` 中查看。
5. 修改后先在本地浏览器打开成品页验收画面、音乐、点击旋转和照片查看，再提交推送。

## 源码获取步骤

```bash
git clone https://github.com/3328159412/a-winter-wish.git
cd a-winter-wish
```

未安装 Git 时，也可以在仓库网页选择 **Code → Download ZIP**，解压后查看源码。

## 静态部署方案

本仓库已通过 GitHub Pages 部署，来源分支为 `main`，发布目录为根目录；根目录 `index.html` 就是站点入口。

由于成品页已内嵌音乐、照片、字体和主要资源，也可以把 `index.html` 直接上传到 Netlify、Vercel、Cloudflare Pages、对象存储或任意静态网页空间；普通静态托管无需额外构建命令。

## 目录结构

```text
index.html              # GitHub Pages 成品页面，已内嵌音乐、照片、字体和主要资源
source/                 # 可维护源码
  dist/                 # 页面、场景、着色器、音频与素材数据
  scripts/              # 打包与回归脚本
  tests/                # 测试与指纹校验
  README.md             # 源码维护说明
```

## 本地构建

需要 Node.js 22+。

```bash
cd source
node scripts/pack.mjs --creator-only
```

构建结果会输出到 `offline/` 目录。

## 技术说明

- 页面可离线打开，成品 HTML 不依赖外部图片、CSS、JS 或字体请求。
- Three.js 运行时遵循 MIT 许可，原始许可见 `source/dist/three-LICENSE.txt`。
- 原始项目来自上游仓库 `ababanabk022-debug/a-winter-wish`。

## 开源与素材注意事项

公开发布前，请确认内嵌音乐、照片、字体和参考素材拥有公开传播或再分发授权。代码部分可按你选择的开源许可证发布；第三方素材版权归各自权利人所有。
