# 进食行为人物素材去背修复报告

日期：2026-12-01，Asia/Kuala_Lumpur。本轮只处理透明素材、离线处理脚本和验收记录。应用的HTML、CSS、JavaScript、动画时长、教学反馈、声音及授权代码没有修改。

## 实际处理范围

从原JPEG重新处理全部25张主要人物素材：

- `assets/eating-behaviour/processed/normal.png`、`fast.png`、`talking.png`、`running.png`、`jumping.png`：五张1376×768静态人物。
- `assets/eating-behaviour/frames/normal-{1..4}.png`、`fast-{1..4}.png`、`talking-{1..4}.png`、`running-{1..4}.png`、`jumping-{1..4}.png`：二十张688×384动作帧。
- 同步重建processed目录的五张按钮缩略图、五张静止底层、十张旧局部层，避免衍生图继续使用旧白底。主要人物25张，加关联衍生图20张，本轮合计重输出45张现有PNG。

原六张人物／食堂JPEG、五张Sprite Sheet及原消化系统素材均保留。没有生成或下载替代人物。主素材的画布、原裁切、固定偏移和读取顺序不变；缩略图沿用修改前的裁切窗口；没有重新缩放人物、对齐鞋子或调整跳跃高度。

## 问题与处理

旧方法主要依赖边缘连通识别及少量共享背景种子，漏掉椅背、桌椅脚和手臂之间的封闭空隙。旧鞋子保护区还包含部分背景，浅蓝色衣料及浅色餐具也有误删。

本轮采用以下流程：

1. 建立逐图的前景／背景Trimap，保护真实白鞋、浅色食物／餐具和衣料，并识别内部封闭区域。
2. 本地运行OpenCV 4.13.0 GrabCut图割分割，利用颜色模型和图像边界求取前景；对难区保留逐图前景遮罩和精确修正多边形。不是全局删除白色像素。
3. 保存25张与原裁切尺寸一致的前景遮罩，位于 `scripts/eating-masks/`；原图／遮罩哈希、裁切及偏移记录在同目录manifest。
4. 从原JPEG复制前景颜色，在边缘未知区估计局部背景颜色、计算Alpha并去除白色污染；清理原地面阴影，保留现有动态阴影。原图鞋底边缘用于区分鞋子与地面，不改变脚的位置。
5. 按原文件名输出RGBA PNG，完全透明像素的RGB同时清零，减少边缘混色。日常重建直接使用审阅后的遮罩，不依赖OpenCV或网络。

运行时引用已检查：`js/eating-scenes.js`仍加载processed目录的五张透明人物和frames目录的二十张透明帧；按钮仍使用重建后的透明缩略图。只有食堂背景直接加载原JPEG，人物不会改用白底原图。

## 实际执行的测试

| 项目 | 实际结果 |
|---|---|
| 25素材三背景检查 | 已生成并逐组查看75张完整分辨率合成图：深色、紫蓝彩色渐变、真实食堂背景；分别检查五张静态人物及五组各四帧 |
| 内部空隙与材质 | `tests/eating-mattes.ps1`通过100个明确检查点：42个背景／空隙点透明，58个鞋子、食物、餐具、衣料等前景点保留不透明及原始RGB（允许8级边缘误差） |
| 画布和原位置 | 25张尺寸检查通过；程序保留原crop／offset，主人物不缩放，跳跃偏移与帧顺序沿用原清单 |
| 运行代码不变 | 修改前后23个HTML／CSS／JS／声音／Logo／授权等文件SHA256完全一致 |
| 离线重建 | 删除临时OpenCV库后，使用保存遮罩完整重建45张PNG；SHA256与应用实际素材全部一致 |
| `node scripts/check.mjs` | 通过：语法、122组三语、原图哈希、20帧格式、两入口一致、品牌／授权及三种食物状态机检查 |
| `node tests/eating-browser.mjs` | 17组通过：选择、完整纠正、重试、关闭、Reset、快速点击、指南、三语、全屏回退、触屏、响应式和声音系统 |
| `node tests/eating-frames.mjs` | 10组通过：实际播放五种行为、全部20个姿态、原时长／帧序、桌椅固定、音效时钟、完整结束后反馈及精确姿态截图 |
| `node tests/live-server.mjs` | 根目录及/tool/子目录预览通过，全部素材解码，原消化之旅探索、投食和咀嚼实际操作正常 |
| Console／Network | 上述浏览器检查没有新的控制台错误或失败资源响应 |

实际播放保持原节奏：慢慢吃5秒、快速进食4秒、交谈5.8秒、跑步4.68秒、跳跃4秒。逐帧检查图及本轮运行截图未见原先的内部白色块；没有改变原本的关键姿态切换方式。没有声称做过实体设备长时间连续观察或扬声器试听。

本轮没有重新执行上一轮完整23组消化之旅浏览器回归；消化代码哈希未变，已执行三种食物状态机检查和Live Server实际投食／咀嚼检查。

测试修正也已记录：旧静态跳跃鞋面检测点(754,677)实际位于鞋子外的背景，已改用原图确认的鞋面内部点(778,642)。逐帧测试将弹窗和动画时间放在同一次读取中，避免截图期间动画正常结束引起跨帧误报。没有降低素材透明或前景保留要求。

## 查看证据

- `test-results/matte-review/{normal,fast,talking,running,jumping}-contact.png`：每组五素材×三背景，共75幅检查图。
- 同目录 `{素材id}-{dark,colour,canteen}.png`：可单独放大查看的原尺寸合成图。
- `test-results/eating-matte-results.json`：100点的坐标、原始RGB、实际Alpha、颜色差及结果。
- `test-results/eating-results.json`、`eating-frame-results.json`、`live-server-results.json`：本轮浏览器记录。
- `test-results/sprite-{行为}-{1..4}.png`：实际场景20个精确姿态截图。
- `assets/eating-behaviour/matte-report.json`：25张素材处理统计。

## 实际修改文件

重输出前述45张PNG。原有处理入口 `scripts/prepare-eating-assets.ps1`、`scripts/prepare-eating-frames.ps1` 改为调用新流程。

新增：

- `scripts/repair-eating-mattes.ps1`
- `scripts/eating-matte.cs`
- `scripts/eating-matte-config.json`
- `scripts/eating-masks/`内25张前景遮罩及manifest
- `scripts/segment-eating-mattes.mjs`（可选离线初始分割，不参与应用运行）
- `scripts/review-eating-mattes.ps1`
- `tests/eating-mattes.ps1`
- `tests/eating-matte-baseline.json`
- `tests/eating-matte-probes.json`
- `assets/eating-behaviour/matte-report.json`
- 本报告

修改两个浏览器测试中的检测点／时机断言，并同步README、TEST-REPORT和素材来源说明。应用入口、全部布局样式、实际教学／动画／声音／三语／授权代码均未修改。

## 重建与限制

重建所有主素材及关联衍生图：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/repair-eating-mattes.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/review-eating-mattes.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File tests/eating-mattes.ps1
```

以上使用Windows内置.NET和已保存遮罩，无需下载处理库。可选重新分割工具接受本地OpenCV.js；所用官方构建版本、来源和哈希记录在遮罩manifest及assets/CREDITS.md，未加入应用运行依赖，处理过程中没有上传原图。

原素材为JPEG且动作帧分辨率有限，极高倍放大时仍可能看到细小锯齿或原始渲染高光；本轮未将这些真实白色材质全部抹掉。已检查的常规视图没有原先明显的内部白底块。原四关键帧之间的姿态切换及既有动画细节保持原样。没有新增素材需求。

未验证：实体手机／平板和投影长时间播放、扬声器人工听感、真实Edcloud授权成功路径。本轮仅保留这些系统并核对代码及现有可运行的预览流程。
