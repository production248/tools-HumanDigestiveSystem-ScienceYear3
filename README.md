> 最新五张动作表已重新处理为20帧，过程与验收见 [FRAME-REFRESH-REPORT.md](FRAME-REFRESH-REPORT.md)。

> 2026-12-05：全项目透明背景审计已完成，检查85张图片、修复54张PNG。详见 [TRANSPARENCY-AUDIT.md](TRANSPARENCY-AUDIT.md)。现在可以直接双击 index.html 或 index-preview.html 本地预览；HTTP(S)正式入口仍要求Edcloud授权。后文关于必须使用HTTP的说明属于旧版本。

> 最新更新：消化之旅左右阶段同步修复及实际检查见 [STAGE-SYNC-REPORT.md](STAGE-SYNC-REPORT.md)。下文素材去背修改范围为上一轮记录。

# Edcloud · 人体消化之旅

马来西亚三年级科学互动工具，纯 HTML、CSS、Vanilla JavaScript，无运行依赖。包含“食物消化之旅”和新增的“进食行为模拟器”两个 Tab，默认打开食物消化之旅。沿用原有九张消化系统图片、官方 Logo、生产授权模块及共享组件。

当前修复聚焦进食行为素材的内部白色残留：重新处理五张静态人物和二十个动作帧。Desktop／Mobile布局、动画逻辑与时长、教学反馈、三语、声音、消化之旅、Logo及授权文件本轮均未改动，并以文件哈希核对。两份开发规范中相关旧要求以最新用户指令为准。

## 本地运行

Windows 双击 `start-preview.cmd`，保持终端窗口开启，然后打开：

- 中文：<http://127.0.0.1:8765/index-preview.html?lang=zh>
- BM：<http://127.0.0.1:8765/index-preview.html?lang=ms>
- English：<http://127.0.0.1:8765/index-preview.html?lang=en>

也可在 VS Code 中右键 `index-preview.html`，选择 **Open with Live Server**，然后用顶部按钮切换语言。已使用本机安装的 Live Server 5.7.10 所带服务引擎实际测试根目录和子目录预览；未通过 VS Code 菜单自动点击操作。

已有 Node.js 时也可运行 `npm run preview` 或 `node scripts/preview-server.mjs`。服务器只绑定 `127.0.0.1`。停止时按 Ctrl+C。ES Modules 需要 HTTP；请勿直接双击 HTML 文件使用 `file://`。

本机已找到的 Node.js：

```powershell
& 'C:/Program Files/Microsoft Visual Studio/18/Community/MSBuild/Microsoft/VisualStudio/NodeJs/node.exe' scripts/preview-server.mjs
```

`index-preview.html` 仅供开发预览，设有 `noindex,nofollow`。**正式入口是 `index.html`，直接打开会被授权门禁拒绝，这是预期行为。不得将预览入口作为正式教学资源发布。**

## 使用

投食前，六个独立编号的器官按钮及人体模型热点都可自由点击，查看器官高亮、局部图和功能；实际实验始终保持“尚未开始”。名称可隐藏。工具不再提供点读。

食物之旅默认为手动：选择葡萄、饼干或米饭，拖到口腔，或使用“放入口腔”按钮。点击咀嚼五个模拟步骤后进入食道；按住模拟推动、按住模拟搅拌，松手即停。也可点击替代按钮开始／停止，或用键盘空格／Enter 按住。之后分别启动营养吸收、水分吸收及排出模拟。手动模式必须完成当前阶段才能进入下一步。

放入口腔即从第一阶段正式开始。之后不能通过器官按钮跳到尚未完成的阶段；当前阶段和已完成阶段仍可查看。

“上一步”及已完成器官按钮进入静态回顾，不删除或回滚当前食物、进度、阶段历史、暂停状态或播放方式。回顾时冻结实验，进度条保留当前实验进度。点击“返回当前实验”或当前阶段按钮可返回；回顾中的 Next 依次查看后续已完成阶段直至返回当前实验。

自动播放供教师在投食后启动，与手动共用状态；暂停及切回手动保留进度。自动播放中进入回顾会冻结模拟，返回后继续原阶段。重置清除食物、进度、结果及弹窗，恢复自由探索与手动操作，并保留当前语言和声音偏好。

全部语言统一使用六阶段：口腔、食道、胃、小肠、大肠、肛门。默认 BM，可通过 `config.js` 的 `language` 或 `?lang=zh`／`en` 设置初始语言；没有学校模式或学校参数逻辑。

这是压缩时间的教学模拟。内部器官会自行运作，按钮只控制模拟；五次咀嚼不是实际建议次数。金色及蓝色粒子分别表示营养素及剩余水分，不表示实际数量、比例或消化时间。

## 进食行为模拟器

选择“慢慢吃、吃得太快、边吃边说话、边吃边跑、边吃边跳”中的一张人物图片，然后点击“开始进食”。默认慢慢吃。本次第二轮优化使用五张2×2动作素材表，按左上、右上、左下、右下裁出20个动作帧，全部在开始前预加载和解码。

| 行为 | 当前播放节奏 |
|---|---|
| 慢慢吃 | 5秒：准备0.7秒、抬匙0.8秒、入口0.5秒、慢嚼2.5秒、恢复0.5秒；慢嚼时持续有局部嘴部／脸颊动作、眨眼及轻微呼吸 |
| 吃得太快 | 每轮2秒，连续两轮，共4秒；明显缩短咀嚼停顿 |
| 边吃边说话 | 5.8秒；入口、转头、主角说话、同学回应，再交替对话；局部嘴部动作按说话者切换 |
| 边吃边跑 | 每帧130ms，四帧连续九轮，共4.68秒；原姿态变化配合有界横移和地面阴影 |
| 边吃边跳 | 每轮1秒，四轮共4秒；屈膝、起跳、腾空、落地，保留原图高度，仅改变阴影，不额外叠加大幅纵向位移 |

这些时间只控制教学演示，不是现实中的安全咀嚼时间标准。所有反馈均在完整动作结束后触发，改正行为会播放完整5秒的慢慢吃。

桌面面板最大1180px，场景按可用高度在380至480px之间调整；使用响应式 SVG 场景坐标及背景裁切，人物按场景高度统一放大，不拉伸人体或设置浏览器 Zoom。五个行为按钮横排且等宽等高；平板按可用宽度缩放，手机保留原有3+2按钮排列及纵向布局。

慢慢吃结束后显示绿色反馈及柔和光晕。不良行为结束后弹出可能风险及改善建议，可关闭、再试一次，或点击“改正行为”自动切回坐着慢慢吃并播放正确示范。成功改正后有简短音效和少量彩纸；不要求完成全部选项。

切换行为或 Reset 会停止旧动画和动作音效、关闭反馈并清除结果；Reset 恢复默认慢慢吃。切换 Tab 会重置两个实验，停止旧的动画／动作音效并取消待执行帧；保留语言及声音偏好。背景音乐由同一个实例播放，不因切换 Tab 重建。切换语言只更新文字，不重启模拟；打开操作／教师指南会暂停，关闭后继续。

去背已改为逐图前景／背景Trimap、离线GrabCut图割分割、保存的前景遮罩和局部Alpha Matting；同时处理封闭空隙、白边及原地面阴影。白鞋、米饭、餐盘、餐具、眼白与浅色衣料按前景保护，没有全局删除白色像素。全部25张素材均在深色、彩色、真实食堂背景上检查；角色位置和现有动态阴影不变，没有生成替代人物或背景。处理与验收见 [MATTE-REPAIR-REPORT.md](MATTE-REPAIR-REPORT.md)。

## 文件结构与实际变更

本轮新增：`scripts/eating-matte.cs`、`scripts/eating-matte-config.json`、`scripts/eating-masks/`（25张源尺寸前景遮罩及来源清单）、`scripts/repair-eating-mattes.ps1`、`scripts/segment-eating-mattes.mjs`、`scripts/review-eating-mattes.ps1`、`tests/eating-mattes.ps1`、`tests/eating-matte-baseline.json`、`tests/eating-matte-probes.json`、`MATTE-REPAIR-REPORT.md`，以及素材处理报告 `assets/eating-behaviour/matte-report.json`。

本轮重输出 `assets/eating-behaviour/processed/` 内25张PNG（5张主人物及20张关联缩略图／分层）和 `frames/` 内20张PNG；修改两个准备脚本，使以后重建继续采用审阅后的遮罩。测试代码修正旧鞋面检查点和异步截图时机断言；文档同步更新。应用HTML、CSS、JavaScript和声音代码均未改动。完整清单及实际检查结果见去背修复报告。

生产授权与共享加载器、官方 Logo／favicon、九张原始图、十五张食物透明图及原有声音合成配方保持不变。`js/state.js`、`js/scenes.js`、`js/scene-manifest.js` 的 SHA256 与本次修改前一致。未修改 `auth-localization.js`、`config.js` 或 `css/styles.css`。

原来的两份开发规范与 `assets/source/` 下九张 JPG 均原样保留。新建／复制的交付文件为：

| 文件／目录 | 用途 |
|---|---|
| `index.html`、`index-preview.html` | 授权生产入口与隔离的开发预览 |
| `app.js`、`preview-bootstrap.js`、`config.js` | 启动、开发入口及初始语言 |
| `auth-bootstrap.js`、`edcloud-tool-auth.js` | 从指定参考项目原样复制的生产授权模块 |
| `auth-localization.js` | 授权提示三语本地化，不修改授权逻辑 |
| `shared-components-loader.js` | 从参考项目原样复制，保留官方共享组件加载路径及 API |
| `edcloud-app-icon.png`、`manifest.webmanifest` | 原始官方 Logo、favicon、应用图标 |
| `css/styles.css` | 参考项目品牌变量、字体、圆角、阴影、按钮及响应式实验布局 |
| `js/content.js` | 完整三语文案及六器官教学内容 |
| `js/state.js` | 同一 reducer 管理手动、自动、暂停、独立查看／无损回顾、重置和完成状态 |
| `js/scene-manifest.js` | 九张源图的尺寸、裁切、器官轮廓、腔体遮罩、路径与锚点 |
| `js/scenes.js` | SVG 分层、局部形变、食物过渡、粒子与局部示意 |
| `js/audio.js` | 两个活动共用的唯一 Web Audio 音乐／音效引擎，无语音合成代码 |
| `css/eating.css` | 两个 Tab、食堂场景、图像行为按钮和风险反馈的品牌样式 |
| `js/eating.js` | 单次模拟、切换／重置清理、风险反馈、重试与自动改正 |
| `js/eating-content.js` | 五种行为、反馈、操作指南及教师指南的完整三语文案 |
| `js/eating-scenes.js` | 四帧切换、固定桌椅遮罩、局部咀嚼／眨眼／呼吸、响应式人物放置和动态阴影 |
| `js/eating-timeline.js` | 同一时钟下的帧序列、阶段时长、说话者和动作音效触发点 |
| `assets/eating-behaviour/` | 原六张1376×768 JPEG及新增五张同尺寸动作素材表，均为 `.jpg` |
| `assets/eating-behaviour/processed/` | 五张完整透明人物、五张静止底层、十张局部运动层、五张缩略图与素材清单 |
| `assets/eating-behaviour/frames/` | 二十张统一688×384透明动作帧及原图哈希／裁切／锚点清单 |
| `scripts/prepare-eating-assets.ps1` | 保留原件的连通去背、白鞋保护、边缘处理、局部分层和缩略图生成 |
| `scripts/prepare-eating-frames.ps1` | 动作表裁切、白鞋／浅色餐具保护、去白边和同组固定比例校准 |
| `assets/anatomy/overview.jpg` | 人体总览的派生裁切，保留完整人体 |
| `assets/backgrounds/lab.jpg` | 提供的实验室背景副本 |
| `assets/food/*.png` | 三种食物 × 五种形态，共十五张 256×256 RGBA 透明图片 |
| `assets/ui-icons/sound-on.png`、`sound-off.png` | 参考项目原始声音按钮图标 |
| `assets/CREDITS.md` | 素材与参考源码来源、授权说明、音频说明 |
| `scripts/prepare-assets.ps1` | 可重复执行的裁切与边缘连通去背；保护白米饭 |
| `scripts/build-entries.mjs` | 从同一模板生成两个入口，避免界面漂移 |
| `scripts/preview-server.mjs`、`start-preview.cmd` | 无依赖本地 HTTP 预览 |
| `scripts/check.mjs` | 语法、三语、素材、原始授权模块与状态检查 |
| `tests/cdp.mjs`、`tests/browser.mjs` | 无第三方依赖的真实 Chrome／Edge 浏览器验收 |
| `tests/eating-browser.mjs` | 新增活动17组真实浏览器检查、素材像素检查和响应式截图 |
| `tests/eating-frames.mjs` | 逐帧实际播放、透明像素、桌椅固定、完整时长、声音时钟及反馈时机检查 |
| `tests/visual.mjs`、`tests/layout.mjs` | 截图检查与响应式布局诊断 |
| `tests/scene-check.mjs` | 实际器官鼠标点击、腔体路径校准及局部动画截图 |
| `tests/live-server.mjs` | 使用已安装 VS Code Live Server 引擎检查根目录及子目录预览，不增加项目依赖 |
| `package.json`、`.gitignore` | 运行命令及排除开发缓存 |
| `README.md`、`TEST-REPORT.md` | 运行说明、变更清单及真实测试结果 |

运行时无需 npm install。`scripts/prepare-assets.ps1` 使用 Windows 自带 .NET System.Drawing；重建素材时运行 `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/prepare-assets.ps1`。仅重建入口可运行 `node scripts/build-entries.mjs`。

进食人物派生素材可用 `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/prepare-eating-assets.ps1` 重建。原始 JPG 不会被覆盖，处理坐标、保护区域及原文件 SHA256 记录在 `processed/manifest.json`。

动作帧可用 `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/prepare-eating-frames.ps1` 重建；全部25张主素材可用 `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/repair-eating-mattes.ps1` 重建，直接使用仓库保存的审阅遮罩，无需下载OpenCV。所有帧保持688×384及原固定平移，跳跃纵向偏移始终为0。缩略图沿用原裁切窗口，人物和家具不重新定位。75张三背景合成检查图可运行 `scripts/review-eating-mattes.ps1` 生成。

## 授权和共享组件集成

三个上游文件 `auth-bootstrap.js`、`edcloud-tool-auth.js`、`shared-components-loader.js` 逐字保留自参考 commit `3c7af091cc83657a0b86967d29a0f7574e2c2ebe`。生产流程先执行 Edcloud Tool protocol v1 握手，通过同源 `/api/auth/me` 验证短期 Tools token，然后才加载 `app.js`。Token 只留在内存；未写入 URL、日志或浏览器存储。仅声音布尔偏好写入 localStorage。

生产共享组件沿用原始查找路径：`/edcloud-shared-components/v1/edcloud-shared-loader.js`，并保留参考项目的相对路径及旧组件回退路径。可用时挂载 `EdCloudOperationGuide`，并用 `EdCloudCorrectCelebration.show()` 显示完成反馈。官方组件不可用时，本工具有三语原生对话框回退。开发预览明确使用本地回退，不发送缺失共享包请求，不伪造官方吉祥物或组件。

公开共享仓库查询返回 Repository not found，当前也没有同级共享包及真实 Edcloud 授权环境。因此尚未验证官方共享组件实际视觉／音频行为、真实 token 握手和生产服务器部署。本地可运行不等于生产已验收。

## 科学与素材限制

教材术语依据项目内的两份规范；按本次指令统一呈现完整六阶段。未提供教材 PDF，尚未逐页核验。基本生理概念沿用已核对内容：小肠吸收大部分营养素及水分，大肠吸收剩余水分，直肠暂存粪便。参考来源记录于 `assets/CREDITS.md`。

九张图片是预渲染 2.5D 素材，不是真正可旋转的三维网格。总览采用白色人体展示板，避免破坏半透明蓝色人体；实验室仅作背景。食道食团沿可见腔体路径运动并显示局部收缩波；胃的食物及胃液均裁在腔体内，胃壁仅作局部微形变；肠道动画只使用可见剖面与有标注的放大示意，不虚构肠袢连接。

口腔没有独立下颚／牙齿／舌头图层，因此本次移除额外的二维示意，保留主图中的食物碎块、食团形成及唾液效果；原始口腔图保持稳定。肛门原有程序开口和简洁排出叠层继续保留，其他器官的路径、遮罩及动画没有大幅重写。未拉伸、旋转或移动整张器官图冒充运动。

若需进一步提高原画风格的一致性，需补充：

1. **一套口腔分层透明 PNG**：固定上颚、下颚含下排牙齿、独立舌头、被遮挡区域的干净底图；所有图层与现有口腔图同视角、同尺寸、同锚点。用途是让原始 3D 图直接自然咀嚼。当前仅呈现可用的食物变化，没有声称已经实现自然的下颚运动。
2. **一张肛门轻微开启状态或独立出口图层**：与现有直肠剖面图完全对齐，简洁非写实。用途是替换程序模拟开口。

没有为此生成或下载新图片。

本轮已使用每种行为四个真实关键姿态，不再依靠旧单图的四肢小幅旋转模拟跑跳。为了避免双重人物和手脚，没有整图交叉淡化或身体变形插帧，因此关键姿态之间仍有可见的切换，不能等同于连续骨骼动画。嘴部／脸颊是幅度有限的像素局部动作，不是独立真实下颚模型。人物遮罩连接处及白鞋细边在放大时仍可能有少量锯齿或接缝；原始单图与素材表的构图细节也略有差异。

进一步提高自然度需要与现有角色完全一致的素材：

1. **坐姿进食**：补充取食至入口、放下汤匙之间的中间姿态，建议每组8至12帧；若要求精确自然咀嚼，还需独立下颚、脸颊、嘴形、眼睑及遮挡底图。
2. **交谈**：补充同一固定桌椅视角下的连续转头、张合嘴及点头中间帧，保持桌面和餐具完全一致。
3. **跑步**：补充完整左右脚接地、经过、腾空的中间帧，建议8帧连续步态；现四帧的食物／手部位置及姿态跨度较大。
4. **跳跃**：补充起跳与落地之间的过渡帧、落地缓冲帧；保持同一地面基线和原始离地高度。

声音使用现有原创合成系统；交谈音是轻柔合成低语提示，并非真人录音。实际课堂听感及真实设备仍需人工验收。

## 验证

```text
node scripts/check.mjs
powershell -NoProfile -ExecutionPolicy Bypass -File tests/eating-mattes.ps1
node tests/browser.mjs
node tests/eating-browser.mjs
node tests/eating-frames.mjs
node tests/layout.mjs
node tests/scene-check.mjs
node tests/live-server.mjs
```

需要已安装 Chrome 或 Edge；浏览器验收会启动独立隐藏实例，自动关闭自己创建的浏览器和本地测试服务器，不操作用户现有浏览器。受限环境可能需要批准启动浏览器。实际结果、未验证事项和已知限制见 [TEST-REPORT.md](TEST-REPORT.md)。
