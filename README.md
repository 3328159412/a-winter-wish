# A Winter Wish · 雪夜来信

一个单文件离线圣诞互动网页：礼物盒开场、粒子圣诞树、照片星河回忆、内嵌音乐和星空视觉。

## 在线预览

部署到 GitHub Pages 后，预览地址通常为：

```text
https://<你的GitHub用户名>.github.io/<仓库名>/
```

仓库根目录的 `index.html` 就是分享给朋友直接体验的成品页面。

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
