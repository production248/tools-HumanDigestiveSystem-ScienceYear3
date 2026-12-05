# 新动作素材重建与清晰度检查

本轮已从用户替换的五张JPG重新切分、分割和输出全部20张动作帧，原JPG未覆盖。五张源图仍为1376×768，因此每帧原生尺寸为688×384；没有把插值放大当成高清修复。

## 修改

- `assets/eating-behaviour/frames/`：20张原生RGBA PNG和manifest，20张文件内容均不同于重建前版本。manifest保存最新JPG及每张PNG的SHA-256，当前素材版本为 `14ddf79964b00123`。
- `scripts/eating-masks/`：20张重新生成的语义分割蒙版及来源校验信息。没有读取旧透明PNG作为输入，也没有沿用旧帧蒙版。
- `scripts/eating-matte-config.json`、`scripts/eating-matte.cs`：按新姿势重新校准白鞋及食物保护；动作帧取消过宽的固定餐盘保护椭圆，修复其保留盘子上方白底的情况；保留蓝衣布料。仅在窄边缘区做颜色去污染，不处理整张图片模糊。
- `scripts/refresh-frame-config.mjs`、`scripts/segment-eating-mattes.mjs`、`scripts/review-eating-mattes.ps1`：本地校准、仅动作帧的GrabCut分割和三背景检查流程；OpenCV只用于离线工具，不进入应用，也未上传图片。
- `js/eating-scenes.js`：全部预加载、人物帧、局部动作和固定桌椅使用统一的新版本图片URL；重新校准眼睛、嘴部局部效果坐标。仍是单帧切换，无crossfade；688×384逻辑画布、整组偏移、显示大小及原有动作节奏未变。
- `js/eating-assets.js`、`scripts/build-frame-revision.mjs`：从真实源图及20张PNG的内容生成版本号，避免同名旧图缓存。
- `offline-preview.js`：从现有教学模块重新生成双击预览包。
- `assets/eating-behaviour/matte-report.json`、`scripts/check.mjs`、`tests/eating-clarity.mjs`、`tests/eating-matte-probes.json`、`tests/eating-matte-baseline.json`：更新来源、输出哈希和对应新姿势的材质检查。三个旧鞋采样点已位于新图背景，改为新图真实白鞋内部点，其他断言保留。

没有修改HTML、CSS、食堂背景、静态人物及按钮缩略图。Tab 1模块、教学内容、状态机、速度、音效、BGM、授权及共享组件文件与本轮开始时的哈希一致。没有commit或push。

## 实际测试

- `tests/eating-frames.mjs`：五种行为实际播放；20帧原尺寸解码、白鞋／浅色前景、帧顺序、单帧显示、固定桌椅、完整原有时长和音效事件时序全部通过；20张精确动作截图已保存。
- `tests/eating-clarity.mjs`：五种行为各自Idle、Start、Playing、End、Reset，共25张截图；确认20个带当前版本号的PNG真实成功加载，显示中的帧及桌椅均使用当前版本。20帧不透明内部采样RGB平均误差为0、梯度比为1，没有额外的内部平滑或降采样。
- `tests/eating-browser.mjs`：五行为、四种风险纠正、关闭／重试、运行中切换、Reset、指南、三语、单一音乐实例、触屏模拟、响应式及全屏回退通过。
- `tests/eating-mattes.ps1`：25张主素材画布检查及100个内部空隙／真实物体采样通过。全部25张另生成75张深色、彩色及实际食堂的原尺寸合成图；当前20帧已复核。
- 六背景审计输出位于 `test-results/new-frames-six-backgrounds/`，包括黑、棕、白、绿、棋盘及实际场景；三背景细节图位于 `test-results/new-frames-review/`。
- `tests/file-preview.mjs`：两个入口的file URL预览通过，带版本号帧可加载；两个Tab可操作。
- `scripts/check.mjs`：源图与输出哈希、离线包一致性、三语、品牌及授权文件检查通过。上述浏览器运行均无控制台异常或失败资源响应。

截图对照与浏览器数据：`test-results/eating-clarity/comparison.png`、`results.json`。备份与工具中间文件在被git忽略的 `.tools/frames-refresh/`；测试图在被忽略的 `test-results/`，没有放进发布素材目录。

## 限制

新动作表的原生尺寸并未增加，动作帧仍比1376×768静态人物少一半线性像素。因此播放与静态画面的细节密度仍可能不同，尤其大屏／高DPI显示；本轮保证使用新图原始细节，没有宣称恢复源图不存在的高清信息。原JPEG中的亚像素边界和压缩痕迹也无法无损还原。未实测实体设备、真实生产授权会话或人工试听音质；音效验证为程序触发时序和实例检查。
