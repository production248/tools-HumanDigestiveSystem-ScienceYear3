# 素材及源码来源

## 用户提供的九张已确认图片

`assets/source/` 内以下原件均保留，实际格式 JPEG，尺寸均为 1376×768。仅按本任务授权在此工具中使用，没有为用户提供的素材虚构第三方许可证。

- `digestive-system-overview.jpg`
- `digestive-mouth-cross-section.jpg`
- `digestive-oesophagus-cross-section.jpg`
- `digestive-stomach-cross-section.jpg`
- `digestive-small-intestine-cross-section.jpg`
- `digestive-large-intestine-cross-section.jpg`
- `digestive-rectum-anus-cross-section.jpg`
- `digestive-food-stages-asset-sheet.jpg`
- `digestive-science-lab-background.jpg`

派生图：`anatomy/overview.jpg` 裁切原图 `(480,20,420,725)`；`backgrounds/lab.jpg` 是背景原件副本；`food/` 内十五张图片按三行五列裁切，去背后输出 256×256 RGBA PNG。白米饭采用更严格的灰度判据及手工轮廓保护，未删除全部白色像素。裁切坐标、算法见 `scripts/prepare-assets.ps1`。

这些素材没有附带独立公开许可证或来源链接；本项目记录用户提供的使用依据，不将其声明为 CC0 或公有领域。后续对外分发仍适用素材原权利人的授权范围。

## 本次用户提供的进食行为素材

实际文件位于 `assets/eating-behaviour/`，均为1376×768 JPEG，扩展名为 `.jpg`，不是需求示例中的 `.png`：

- `eating-behaviour-normal.jpg`
- `eating-behaviour-fast.jpg`
- `eating-behaviour-talking.jpg`
- `eating-behaviour-running.jpg`
- `eating-behaviour-jumping.jpg`
- `eating-behaviour-canteen-background.jpg`

六个原文件逐字保留，SHA256 记录于 `eating-behaviour/processed/manifest.json`。素材由用户指定用于本工具，没有另外生成图片或下载替代人物；没有附带独立公开许可证，不声明为 CC0。

`scripts/prepare-eating-assets.ps1` 从五张人物原图生成五张完整透明 PNG、五张静止底层、十张局部层和五张256×256缩略图。本轮已改用 `repair-eating-mattes.ps1`、逐图前景遮罩与局部Matting，清理封闭空隙并保护浅色材料；缩略图沿用原裁切窗口。人物内部颜色来自原JPEG，未重画脸部、发型、服装或肢体；食堂背景直接使用原文件。

以上旧分层保留，原完整透明人物继续用于初始画面，缩略图用于行为按钮。本轮播放改用下列动作素材表，不再以旧的单图四肢旋转作为主要动作。

## 第二轮用户提供的五张动作素材表

以下五个文件均为1376×768 JPEG，每张2行×2列，按左上、右上、左下、右下读取：

- `eating-behaviour-slow-spritesheet.jpg`
- `eating-behaviour-fast-spritesheet.jpg`
- `eating-behaviour-talking-spritesheet.jpg`
- `eating-behaviour-running-spritesheet.jpg`
- `eating-behaviour-jumping-spritesheet.jpg`

原件均未修改、重新生成或替换；来源与使用依据为用户提供本工具使用，未附独立公开许可证，不声明为 CC0。

`scripts/prepare-eating-frames.ps1` 生成 `eating-behaviour/frames/` 内20张688×384 RGBA PNG。本轮保留原 `manifest.json` 的裁切顺序和固定平移，改用逐帧前景遮罩及Matting重建；没有缩放或重新对齐角色，跳跃高度不变。原地面阴影被分割为背景，沿用应用已有动态阴影。

## 本轮去背工具及遮罩

25张审阅遮罩保存在 `scripts/eating-masks/`。清单记录原图哈希、遮罩哈希、画布、裁切与平移；`eating-matte-config.json` 保存额外的精确背景修正和前景保护区。日常重建只使用Windows .NET System.Drawing与保存的遮罩，不需要第三方运行依赖。

初始遮罩使用 [OpenCV官方GrabCut](https://github.com/opencv/opencv/blob/4.x/doc/js_tutorials/js_imgproc/js_grabcut/js_grabcut.markdown) 在本地生成，随后结合原图逐张检查与修正。使用的官方OpenCV.js构建报告版本4.13.0，下载自 `https://docs.opencv.org/4.x/opencv.js`，SHA256为 `63366510248adf3a7eddf3e793dd825404efb7df3749f4d6f8557c7fa4ca8aa0`。OpenCV受其Apache-2.0及所含第三方许可约束；本仓库不分发该临时库，也不在应用中加载它。

可选脚本 `segment-eating-mattes.mjs` 接受本地OpenCV构建，用于重新建立初始分割；不会上传图像。最终RGBA由 `eating-matte.cs` 作局部背景颜色估计、Alpha Matting及去白色污染，从原JPEG采样，没有生成替代人物像素。需要复核边缘的地区见去背修复报告。

运行时用固定第一帧的家具／餐盘底层配合人物遮罩，降低坐姿桌椅抖动。帧间直接切换，不合成新人物或做整图交叉淡化。四帧之间缺少的中间动作和局部接缝限制见 README。

## Edcloud 品牌、样式和集成

来源：[production248/tools-SmartGeometryLab-MathYear2](https://github.com/production248/tools-SmartGeometryLab-MathYear2)，读取版本 `3c7af091cc83657a0b86967d29a0f7574e2c2ebe`。

- `edcloud-app-icon.png`：仓库原始文件，未重绘、改色、裁切或叠加。用于页首、favicon、Apple touch icon 和 manifest。
- SHA256：`c36f96800d6c6e29a9712d44fe5efc2f7a637badc573ac2f61ab79603dc9760a`。
- `assets/ui-icons/sound-on.png`、`sound-off.png`：参考项目原始 UI 图标。
- `auth-bootstrap.js`、`edcloud-tool-auth.js`、`shared-components-loader.js`：参考项目原样复制。
- `css/styles.css`：沿用参考项目实际品牌 tokens、字体栈、背景渐变、棕色面板、按钮边框、圆角和阴影，并适配此工具布局。

品牌及引用代码的原有权利归 Edcloud／原权利人所有。参考仓库未提供独立 LICENSE 文件；以上复用依据是本任务明确指定的 Edcloud 同系列工具开发要求，不另行声明为开源许可。

## 声音和音乐

项目最初没有声音／音乐，既有消化之旅已使用原创合成系统。本次继续复用该系统。参考项目的 CC0 蜡笔／翻页音效与几何教学语音不适合此主题，因此没有复制它们。

`js/audio.js` 使用原创 Web Audio 合成，未下载或热链第三方声音、音乐或语音：

- 24 秒可循环的柔和无歌词器乐：五声音阶轻拨弦及低音铺底，单一背景音乐实例，gain 0.12。
- 轻咀嚼、吞咽、柔和混合、营养吸收提示、水分吸收提示、阶段转换、成功完成：原创滤波噪声／正弦音合成示意音效，gain 0.32；不是人体录音。
- 新 Tab 复用轻咀嚼及成功提示，新增急促咀嚼、轻柔交谈提示、脚步、落地和风险提示的原创合成信号；交谈是合成低语示意，不是真人录音。
- 本轮新增原创轻餐具提示音；缩短脚步及落地音效，使其适配130ms关键帧节奏和落地动作。原有消化之旅七种音效及背景音乐合成配方保持不变。声音触发点与逐帧播放共用模拟时钟，没有另开音频定时器。
- 两个活动共用一个背景音乐实例和一个动作音效通道。切换 Tab／行为／Reset 停止旧动作音效，静音控制全部音频。没有点读或浏览器语音合成代码。

原创合成信号可随此项目使用，不涉及第三方录音授权。尚未在真实扬声器上进行人工试听，音色与课堂响度需要最终试听调整。

## 教学依据

课程术语、分组、页码、年级与范围来自本项目两份开发规范。未取得书本原件。基础消化概念交叉参考：[NIDDK — Your Digestive System & How It Works](https://www.niddk.nih.gov/health-information/digestive-diseases/digestive-system-how-it-works)。没有把外部网页内容复制进应用。

进食行为的教学文案按用户提供的三年级范围编写，风险均使用“可能／boleh／may”。一般的坐稳、慢吃、避免边移动边吃原则另参考 [CDC — Choking Hazards](https://www.cdc.gov/infant-toddler-nutrition/foods-and-drinks/choking-hazards.html)。该页面面向更小年龄的儿童，仅用于核对一般原则，不作为8至9岁专门研究或课本逐页对应的依据。
