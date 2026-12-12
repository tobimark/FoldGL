<p align="center">
  <a href="#动手试试"><img src="docs/hero.webp" width="100%" alt="FoldGL · 复制一行 JSON，就能带走一件会动的 3D 作品。动图依次展示四段配方和对应的实时渲染效果。"></a>
</p>

<p align="center">
  <strong>一行 JSON，复制粘贴一件会动的 3D 作品。</strong><br>
  WebGL 2 · 引擎 gzip 后 4.55 kB · 零运行时依赖 · <a href="LICENSE">MIT</a>
</p>

<p align="center">
  <a href="https://github.com/tobimark/FoldGL/raw/refs/heads/main/index.html"><strong>下载 Studio</strong></a> &nbsp;·&nbsp;
  <a href="#一个空格每帧少画-94752-个三角形">单字节实验</a> &nbsp;·&nbsp;
  <a href="docs/RECIPES.md">配方手册</a> &nbsp;·&nbsp;
  <a href="docs/API.md">引擎 API</a> &nbsp;·&nbsp;
  <a href="README.md">English</a>
</p>

## 动手试试

单独保存 [index.html](https://github.com/tobimark/FoldGL/raw/refs/heads/main/index.html)，或[下载仓库并解压](https://github.com/tobimark/FoldGL/archive/refs/heads/main.zip)。用支持 WebGL 2 的浏览器打开这个 HTML 文件，断网也能玩。点 **Code**，粘贴下面这行，再点 **Apply changes**。

```json
{"form":"dust"}
```

**15 字节，8,200 颗粒子，一次绘制。** 把 `dust` 改成 `fold`、`bloom` 或 `knot`，看看它会变成什么。拖到喜欢的角度，点 **Share → Save animated HTML**，就能把这件作品离线发给朋友。

秘诀藏在[播放器](dist/player.js)里。它已经知道每种形状怎么生成、怎么运动。你只需要写下变化的参数。把 Studio 部署到网上后，连同视角在内的整份配方都能装进一个网址。

## 一个空格，每帧少画 94,752 个三角形

[![左图 156 片，右图 15 片。两段 JSON 都占 37 字节，只有一个字符不同。](docs/one-byte.webp)](launch/README.md)

```diff
-{"form":"fold","count":156,"twist":3}
+{"form":"fold","count":15 ,"twist":3}
```

看第二个逗号前面。把 `6` 换成空格，JSON 就把数字读成了 `15`。两行原文都占 **37 字节**。每片有 672 个三角形，少了 141 片，每帧提交的三角形就从 104,832 个降到 10,080 个。少掉的部分，右图里看得见。

我们还把每个字节都换成了另外 255 种取值。**9,435 次替换，36 个结果通过校验，去重后剩 30 份配方。** [查看全部结果](launch/results.json) · [读实验代码](launch/one-byte.mjs)

[下载仓库 ZIP](https://github.com/tobimark/FoldGL/archive/refs/heads/main.zip)，解压后打开 `launch/index.html`，按**空格键**来回切换。点 **Explore all 30** 逐个翻看，挑中一个就点 **Remix in Studio** 接着改。

## 嵌进自己的网页

把 [player.js](dist/player.js) 放在 HTML 文件旁边。这个播放器已经包含引擎、造型生成器和动画循环，gzip 后一共 **7.28 kB**。

```html
<canvas id="art" style="width:100%;height:65vh;background:#0d0d0f"></canvas>
<script src="./player.js"></script>
<script>
  const stopArt = FoldGL.play(document.getElementById('art'), { form: 'fold' })
</script>
```

移除画布时调用 `stopArt()` 释放资源。也可以直接打开[完整示例](examples/embed.html)，或者用[网格、材质和相机](docs/API.md)搭自己的场景。

## 128 字节，能做出什么？

![同一颗橙色球，外面的紫色结分别用了 3、5、7 三种扭转参数](docs/knots.webp)

一颗橙色内核，外面绕着旋转的紫色结。中间这幅只用了 **119 字节**。把 `twist` 改成 `3` 或 `7` 就能得到左右两幅。

```json
{"layers":[{"form":"knot","twist":5,"spin":[0,0,0.16]},{"form":"sphere","scale":[0.3,0.3,0.3]}],"view":[-0.2,0.3,1.12]}
```

任意组合[六种动态造型和四种基础几何体](docs/RECIPES.md)，最多六层。把 JSON 解析后重新紧凑序列化，UTF-8 长度不超过 128 字节就算过关。[**贴出你的配方和截图**](https://github.com/tobimark/FoldGL/issues/new?template=remix.yml)，让别人也能复现你的作品。

## 让 AI 帮你改一版

在 Studio 里点 **Code → Copy AI instructions**，就能复制[配方说明](llms.txt)和当前场景的完整参数。粘给编程助手，再加上一句具体要求。

> 保留紫色结和相机视角，把内核改成冰蓝色，让结反向旋转。只返回修改后的 JSON。

如果助手能运行命令，用 Node.js 22 或更高版本在仓库根目录执行以下三行，就能分别校验配方、生成网址片段和导出独立网页。无需安装依赖。

```sh
node scripts/fold.mjs check examples/knot.json
node scripts/fold.mjs pack examples/knot.json
node scripts/fold.mjs html examples/knot.json > sculpture.html
```

第一条命令会返回以下统计。

```json
{"ok":true,"recipeBytes":119,"instances":211,"triangles":95296,"calls":2}
```

如果还想确认画面有没有超出边缘，可以用 Playwright [一次渲染三个时刻](CONTRIBUTING.md#visual-checks)。Studio 本身不会调用模型。

## 体积花在哪里？

| 可单独使用的文件 | 原始字节 | gzip -9 |
| --- | ---: | ---: |
| [引擎](dist/foldgl.js) · 场景图、几何体、相机、实例化与着色器 | 9,844 | **4,552** |
| [播放器](dist/player.js) · 引擎、配方生成器与动画播放 | 15,566 | **7,280** |
| [Studio](index.html) · 完整离线网页，含编辑器、字体、缩略图与导出工具 | 206,987 | **125,918** |

每行都包含它需要的全部代码。安装开发依赖后运行 `npm run size` 可复算。

**一个实现细节。** 4×4 仿射变换矩阵的最后一行有三个零。FoldGL [把 RGB 填进这三个位置](src/scene.js)，[顶点着色器](src/renderer.js)取出颜色后再把零补回去。这样，变换和颜色加起来每个实例只占 **64 字节**。在 `dust` 里，8,200 颗小球的实例数据只需上传一次，之后每帧旋转它们的父节点即可。

<details>
<summary><strong>同一个旋转立方体，和 Three.js、OGL 相比有多大？</strong></summary>

[三个示例](bench/README.md)都用透视相机、法线着色和同样的旋转速度。我们用 esbuild 移除未用代码并压缩，再用 gzip 计算包含示例入口的完整 JS 体积。

| FoldGL 0.1.0 | OGL 1.0.11 | Three.js 0.187.0 |
| ---: | ---: | ---: |
| **3,839 B** | 14,473 B | 132,930 B |

这组数字只反映这个场景的下载体积。FoldGL 面向程序化艺术和小型网页嵌入，API 与 Three.js 不兼容。如果需要 glTF、贴图、骨骼动画、阴影或 WebGPU，可以看看 [Three.js](https://github.com/mrdoob/three.js)。

[复现实验](bench/README.md) · [原始数据](bench/RESULTS.md)

</details>

## 本地运行

```sh
git clone https://github.com/tobimark/FoldGL.git
cd FoldGL
npm start
```

打开 [Studio](http://127.0.0.1:4173/) 或 [One Byte](http://127.0.0.1:4173/launch/)。仓库已包含构建好的页面。想改代码、运行测试或添加新造型，请看[贡献指南](CONTRIBUTING.md)。

[MIT 许可证](LICENSE) · [Manrope 字体许可](studio/OFL.txt) · [六个动态场景](docs/motion.webp)
