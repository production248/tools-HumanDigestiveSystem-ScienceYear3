# Edcloud Science Tool 通用开发规范

适用：马来西亚小学一年级至六年级科学互动工具（国小及华小）。供 New Chat、Codex / VS Code 重复使用。本文件是开发约束，不是要求每个工具包含所有功能。

## 1. 必须先检查参考项目

- UI / Layout 唯一主要参考：https://github.com/production248/tools-SmartGeometryLab-MathYear2
- 官方 Logo：https://github.com/production248/tools-SmartGeometryLab-MathYear2/blob/main/edcloud-app-icon.png
- Logo 原始文件：https://raw.githubusercontent.com/production248/tools-SmartGeometryLab-MathYear2/main/edcloud-app-icon.png
- 开始前先阅读参考项目 README.md、styles.css、index.html、index-preview.html、app.js、shared-components-loader.js 及相关 assets；检查当前项目已有代码、图片、声音及音乐。不要凭截图猜测完整实现。
- 已有项目采用增量修改，不要重写正常工作的功能。若无法访问参考仓库，明确说明并请求本地参考文件，不得自行发明品牌样式。
- 如已安装 frontend-design skill，可辅助实现，但不得覆盖参考项目的设计约束。

## 2. Logo / Icon 品牌统一（强制）

- 所有 Science Tool 的页首品牌 Logo、浏览器 favicon、应用图标统一使用原始 `edcloud-app-icon.png`，保存本地并使用相对路径。
- 不重新绘制、不生成新 Logo、不改色、不拉伸、不裁切、不叠加植物、动物、灯泡或其他图案。不用 emoji、SVG 或 AI 图代替官方 Logo。
- 已有自制品牌 icon 必须替换；检查 HTML、favicon、manifest（若有）及分享图标配置。若官方文件未取得，明确报告，不制作替代 Logo。
- 工具标题可以按科学主题变化；实验分类的小图标可以使用对应素材，但不属于品牌 Logo，不得替换页首 Logo。
- 若参考项目使用官方共享吉祥物、操作指南和完成反馈组件，优先复用；不要擅自新增品牌角色。

## 3. UI / Layout

- 沿用参考项目实际 CSS 变量、字体、按钮、边框、阴影、圆角、间距、页首和活动标签布局。奶油黄底、棕色实验面板、黄色主要按钮是现有科学工具的视觉方向；若与最新参考项目冲突，应报告并以已确认的品牌规范为准。
- 实验场景是主体，宽屏教室投影清晰；避免过多说明、重复控制面板、积分、累计星星及无教学意义的挑战。
- 保留三语切换、全屏、声音、操作指南、教师指南、Reset；按主题决定是否需要自动播放、上一步、下一步。
- 国小默认 BM，华小默认中文；BM / 中文 / EN 完整对应，中文沿用参考字体及合适楷体回退。切换语言不重启实验。
- 鼠标、触屏、键盘可操作；移动端无横向溢出；全屏仍可操作及退出。
- 使用 HTML、CSS、原生 JavaScript。CSS/JS 分离，清晰缩进；不擅自增加框架或运行时依赖。

## 4. 教学设计与实验逻辑

- 先读用户提供的课本、年级、单元、页码；列出学习目标、必要实验、学生操作、变量及预期结果。没有课本依据的新增内容明确标注为建议。
- 同类实验可整合成一个工具的不同标签，避免每个知识点单独建工具。
- 学生先操作条件，再观察结果；不要用纯视频替代核心互动。模拟数据明确标注为模拟，不冒充真实测量。
- 切换实验时停止旧实验的动画、计时器和音效，并重置其他实验。Reset 可完整重做；保留语言与声音偏好。
- 自动播放须能暂停、继续；手动跳转同步状态，防止快速点击产生重复动画或错乱。
- 对照实验起点一致，只改变指定条件；缺少必要条件时仍可展示失败结果，不得禁止所有有价值的失败实验。
- 完成反馈优先复用参考共享组件；居中弹窗、关闭 X、适度弹跳/光晕/彩纸及短音效。仅在真正完成或发现结果时触发一次；关闭后保留结果。实验失败提示应说明原因，不惩罚学生。
- 不默认设置连续挑战；只有课本目标确实需要才加入。

## 5. 怎样决定 3D 制作方式

目标是有立体感、易理解、能互动，不是每个对象都必须是真实三维网格。

| 对象 | 推荐实现 |
|---|---|
| 动物、人物、复杂器材 | Nano Banana 生成统一 3D 渲染素材，再分层制作 2.5D 动画 |
| 植物、种子、叶、果实 | 简单对象可用 SVG/CSS 立体渐变；要求高质量时使用 3D 渲染素材并分层 |
| 光线、反射、折射、杠杆、滑轮 | 程序控制的 SVG/CSS/Canvas，保证角度、位置、力学关系实时准确 |
| 环境 | 统一风格的 3D 背景图，前景与活动对象分离 |
| 必须自由旋转观察的物体 | 真正的 3D 网格/WebGL；先说明额外成本与依赖并取得同意 |

- 默认采用轻量 2.5D：预渲染 PNG/WebP + CSS transforms + SVG/Canvas 效果 + JS 状态管理。不要把这种实现称作真正可旋转的 3D 模型。
- 3D 风格：高质量儿童教育动画渲染，柔和光影、圆润但科学结构正确；不过度写实，也不过度拟人。
- 动物眼睛自然，侧面只显示合理可见的眼睛；不要多余眼球、圆圈或过量反光。植物、种子、器材、太阳等非动物不加眼睛、嘴巴和人脸。
- 同一物种或对象各阶段保持颜色、材质、视角、光源、比例连续；不同阶段的教学特征必须明显。

## 6. Nano Banana 图片制作工作流

先由 ChatGPT 根据课本及现有界面，列出最少必要的图片清单、每张用途、参考图及独立可复制的英文 prompt。用户确认后再制作，不重复生成已有合格素材。

1. 先生成第一张主风格参考图，确认造型、材质、光线。
2. 后续每张图都引用已确认的主参考图；有旧网页截图时仅参考内容及位置，不复制 UI 到素材图。
3. 同一生命周期可先生成一张横向素材表，各阶段独立、充足间隔、不重叠、完整不裁切；必要时追加独立姿势或中间帧。
4. 前景素材透明背景优先；若生成器只输出纯白背景，后续去背必须检查内部空隙与半透明边缘。玻璃杯、蛙卵等不得简单删除所有白色像素。
5. 背景独立生成，默认 16:9，预留主角空间，不包含动物、植物实验对象、文字、按钮或 Logo。实际场景比例不同需重新校准裁切与锚点。
6. 检查所有图后统一交给 Codex。新项目若已可读取参考仓库，无需重复提供所有旧网页截图；修改特定旧画面时截图仍有帮助。

### 通用素材 Prompt 模板（英文）

```text
Create a high-quality stylized 3D educational asset sheet for Malaysian primary school science students. Match the supplied approved reference image in lighting, color palette, material, rendering style and camera angle. Show [OBJECTS OR STAGES] as separate, clearly spaced, complete subjects. Preserve scientifically accurate key structures and visible differences between stages. Soft natural lighting, rounded readable forms, gentle realistic shading, clean silhouettes. No excessive realism, no exaggerated cartoon distortion. For plants and objects: absolutely no faces, eyes, mouths or human features. For animals: anatomically appropriate eyes and limbs, no extra eyes. Transparent background if supported, otherwise pure white. No text, labels, arrows, logos, watermark, UI, or overlapping subjects.
```

### 通用环境 Prompt 模板（英文）

```text
Create a wide 16:9 stylized 3D educational environment of [HABITAT OR LAB]. Use the approved reference image as the visual style master. Match its soft natural lighting, material quality, color palette and depth. Follow the existing webpage screenshot only for scene composition and placement of relevant props. Keep the central demonstration area open and readable, with a clear ground or support surface. Fixed camera, no characters, no experiment subjects, no text, no logo, no interface elements. Designed as a reusable background layer for an interactive science tool.
```

## 7. 动画与 Effect（必须有教学意义）

- 动画由实验状态驱动，而不是单纯让整张图片反复左右摆动、缩放或旋转。
- 优先采用容易至中等难度：关键帧、分层贴图、局部旋转、遮罩、路径运动、少量粒子及短过渡。需要更复杂动作时追加姿势素材或 sprite frames，不强行拉伸单张图片。
- 植物：根向下延伸、茎向上长、叶展开、花开放、果实逐渐变大及成熟；缺水叶下垂、泥土干燥；缺光表现合理的苍白/生长不良；不将所有缺失条件画成同一种结果。
- 动物：蝌蚪游动与尾部摆动、幼蛙长出四肢并逐步缩短尾巴、成蛙捕虫后发声；毛毛虫局部蠕动、嘴接触叶缘且出现小咬痕；蝶蛹羽化、蝴蝶振翅；小鸡低头啄食后抬头；牛轻微呼吸、甩尾或低头吃草。只有在素材支持时做局部动作，不能把整个身体旋转假装低头。
- 阶段转换优先采用同一锚点的短淡入淡出或关键帧；避免重叠眼睛、残影、无意义圆圈、旧阶段留在新阶段、突变位置。实际蛙卵的透明胶质结构应保留。
- 昼夜过渡适合需要天数的实验：窗外天色与环境光同步变化，天数只在跨日时更新；实验的阳光条件独立于时间表现，对照组保持同一时间。结束停在明亮观察画面。五个植物生长阶段不等于五天。
- 水滴、气流、光线、落叶、花粉等效果应服务当前知识点，不挡文字及主对象。避免闪烁、强烈振动、长期循环粒子。
- 支持 prefers-reduced-motion；减少装饰动画但仍保留必要的阶段变化及结果。

## 8. 声音、音效与 Background Music

- 先扫描当前 assets/sounds、assets/music 及参考项目可用音频。试听已有声音，确认用途、音质、时长及授权；合适则复用，不重新下载或生成。
- 缺少声音才补充：可用合法授权的本地音效、原创音效或 Web Audio 合成；动物叫声优先清晰自然的录音。无法取得合适素材时报告缺失，不用错误声音冒充。
- 所有素材记录来源及许可证（例如 assets/CREDITS.md）；不直接引用不明授权音乐或远程热链。
- BGM 选择柔和、轻松、无歌词、可循环的背景音乐，音量低于教学音效及旁白；不抢注意力。建议初始 BGM 10–15%，短音效 25–40%，实际试听后调整。
- 动作与声音同步：水滴落下才有滴水声、种皮裂开轻微声音、青蛙捕虫后呱呱、毛毛虫吃叶有轻微咀嚼、小鸡啄食有短啄声。小牛与成年牛使用不同的叫声；小鸡与母鸡也需区分。
- 水波声音不应每个阶段反复大声播放；可用极轻环境声或仅在实际入水动作时播放。不要持续播放成长魔法音效。
- 浏览器要求用户交互后才开始播放音频；预加载必要短音效，避免首次播放明显延迟。全局 Bunyi / 声音 / Sound 按钮同时控制 BGM、SFX 和旁白，静音立即生效。
- 切换实验、Reset、暂停、关闭弹窗时清理相应音频及定时任务，避免叠播；BGM 使用单一实例，页面隐藏时暂停或降低音量。

## 9. 素材及文件结构

建议结构（已有项目按实际情况适配）：

```text
project/
  index.html
  index-preview.html        # 如适用，仅开发预览
  edcloud-app-icon.png
  css/styles.css
  js/app.js
  js/content.js             # 三语及教学内容
  js/scenes.js              # 场景与动画
  js/audio.js
  assets/
    source/                 # 原始素材表
    animals/                # 如适用
    plants/                 # 如适用
    equipment/
    backgrounds/
    sounds/
    music/
    CREDITS.md
  README.md
```

- 原始素材表裁切为独立 PNG 或透明 WebP；背景可压缩为 WebP。保持高清、干净边缘、真实 alpha；检查白边、孔洞、裁切错误及透明玻璃。
- 通过统一场景坐标和锚点放置对象；植物根部对齐土面，动物脚部对齐地面，蛹挂在树枝下，青蛙站在荷叶上。使用适当接触阴影；不要悬浮或拉伸背景。
- 不擅自删除 source、共享组件、授权模块或部署必要文件。交付前仅清理确认无用的临时测试结果、缓存、node_modules、.tools 等；不要删除仍需运行的测试源码、配置或依赖声明。

## 10. Edcloud 集成及发布安全

参考仓库 README 当前明确区分生产授权入口 index.html 与本地开发入口 index-preview.html，并包含共享组件与授权流程。新工具若进入 Edcloud 生产环境，必须沿用团队确认的集成规范，不能为了 GitHub Pages 或本地打开方便而移除授权。

- 检查现有 auth-bootstrap.js、edcloud-tool-auth.js、shared-components-loader.js 等集成模块是否适用；不自行假设接口或复制错误凭证。
- 开发预览与生产入口隔离；不把绕过授权的预览作为正式教学入口公开发布。
- Token 不进入 URL、本地存储、日志、分析或错误信息；不要在代码中写死凭证。
- 本地视觉测试优先使用参考项目支持的 preview 方式；若共享包或授权环境缺失，列为未验证事项，不宣称生产已就绪。

## 11. 完成前验收

- [ ] 官方 Logo 及 favicon 一致，无自制 Logo。
- [ ] UI 与参考仓库一致，三语完整，投影及移动端可用。
- [ ] 所有实验条件及教学结果正确，数据与图像一致。
- [ ] 3D 素材风格统一，无多余眼睛、脸、白边或残影。
- [ ] 动画动作符合教学内容，速度适中，无循环叠加。
- [ ] 音效同步、BGM 柔和、静音有效，无重复播放。
- [ ] 自动播放、暂停、手动跳转、切换实验、Reset、全屏正常。
- [ ] 弹窗只在适当时触发，关闭后结果保留。
- [ ] 检查控制台、404、资源路径、快速点击及 reduced motion。
- [ ] 检查部署、授权与共享组件（如适用）。
- [ ] 提供修改文件列表、实际测试结果、未测试项目、素材来源及已知限制。

## 12. 给 Codex 的执行要求

先检查当前项目和参考仓库，再按本规范直接修改代码；不要只给建议或伪代码。优先利用已存在的图片、声音、环境及组件，缺少才补充。若需要我制作额外 Nano Banana 素材，明确说明图片数量、每张动作/阶段、参考图及 prompt。不要擅自改变课本内容、品牌 Logo、实验逻辑或加入额外功能。完成后运行可用的测试并报告实际结果，不声称未做过的测试已通过。
