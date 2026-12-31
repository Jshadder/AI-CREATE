# 沉钟夜曲　交接与迭代记录

北京时间 2027 年 1 月 1 日，第十个可玩构建「给你留一拍」，版本 0.10.0。单人中文动作探索游戏，可从空存档走到结局。本记录用于继续开发，包含剧透。

## 交付与恢复

|位置|用途|
|---|---|
|Drowned-Vespers.html|单文件离线游戏。图片、字体、音乐及游戏逻辑内嵌。|
|Drowned-Vespers-Play.zip|适合下载到本机并完整解压的随身版。可直接打开 HTML，或用包内 Play.py 从本机回环地址启动。|
|Drowned-Vespers-Project.zip|工程快照。内含已构建的 game、Play.py、本说明、源代码、关卡数据、实际使用的素材及回归测试。|
|Drowned-Vespers.mp4|90.47 秒游戏回放剪辑，共 29 段，1280×720、60 帧、双声道。使用本作的《你接第二下》，按回放时间混入游戏音效。|
|Guide.html|独立的随航手册，支持四组默认布局和输入高亮。用 node tools/manual.mjs 重新生成。|
|README.md、[航路簿](ROUTES.md)、[全城索引](ROOMS.md)|无剧透的开局说明、分支与结局条件、由当前数据生成的房间清单。|

云端工程位于 /workspace/AI-CREATE，成品集中放在 /workspace/releases。只需工程压缩包就能修改和重新构建游戏。原始制作素材和创作过程中的选片另存在当前云端 /workspace/studio，未打进工程包。下次换机器时，先保留工程包、存档 JSON。若要重新选取原画或混音，另外保留 studio/art、studio/audio、studio/gilt 下的原始图像和音频，以及制作脚本。

## 已经做完的内容

- **世界**有 12 个地区、161 间主世界房间、264 格地图、15 座传送灯台、119 处独立宝藏和 43 篇拾遗。全城详图从实际碰撞、门、升降笼和机关读取。中庭的高低路可交换攻略顺序，铸所、鲸骨与温室在书阁汇合。剧院、船坞、潮宫各有自己的动作机制、守门人和回路。
- **战斗**有 27 类普通敌人、12 位守门人、11 件主武器、10 种奏术、18 件饰物和 8 项能力。每件武器都有剑式和合鸣。试剑台可以先看示范再接管，水镜演武可以选择首领阶段并调慢动作。图鉴、手记和死亡页均有练习入口。另有新周目与独立的回声试炼。
- **两把剑**从长堤开始。绯跟随弥洛的脚步，延后出第二剑。在水镜相遇时，她们要用同一只停表去救不同的人。决斗后可以还剑，沿西侧寻找渡船的生路。救回孩子后回到长堤，能赴两人的旧约。三个主线结局分别有相应的尾声。
- **第二视角**在旅途手记解锁。五段《绯的前夜》使用独立的行装和战斗状态。胜过绯时在原存档中保留最多 24 次出手的剑谱，保存武器、奏术和间隔。《半寸之外》据此编排最后七剑。旧档无记录时有备用剑谱。三种答复单独记录，不会更换主线结局。
- **画面**以 480×270 为场景坐标，主角、同伴、敌人与界面可用独立的高清图层。主角有 276 个姿态。视差远景、中景、机关、角色、前景、天气和光照分层绘制。回血时数字和填充一起追上实际生命，受击时保留短暂损失段。计量条只负责表现，战斗和存档读取实际数值。
- **声音**有 24 首本作配乐，约 40 分钟。开场、决斗与尾声使用《你接第二下》的不同段落。区域环境层、录制的音效采样、合成音效、音乐分别混合。Web Audio 负责预解码、循环、交叉淡变和进度。留声机可切曲、暂停和跳转进度。
- **手感与存档**使用 120 Hz 固定逻辑步、输入缓冲、离地宽限和短按采集。支持键盘、标准手柄、触控、个人改键、摇杆试调及可选震动。断线会暂停。每个旅程栏位有一份覆盖前的备份，支持导入与导出 JSON。不同本地文件路径和浏览器的存储可能相互隔离，更新前请导出。

## 十轮可玩构建的重点

|轮次|沉淀下来的改动|
|---|---|
|第一轮|外港、中庭、温室、铸所、鲸骨、书阁、钟楼、无名海形成主线。打通存档、首领奖励和结局。|
|第二轮|用按键路线查垂直房、陷阱、门落点及折返路径，将通关过程写成可重跑的输入脚本。|
|第三轮|增加提线剧院、空中船坞、跨区书信。留影能代踩机关，气流恢复空中动作。|
|第四轮|扩展白瓷潮宫，加入八向游水、冲撞、跃出水面、两种阀门顺序及独立首领。|
|第五轮|补上回声试炼，独立计时、装备预设、连战与成绩。测试主线存档不会被试炼消耗。|
|第六轮|手记追踪、已探索路线、战斗备用装备。按键脚本形成手柄输入回放，录下游戏实况。|
|第七轮|增加开局可去的水手学舍与二重奏室。三种格返节奏、九把武器的合鸣、早期回栈道与晚期开书阁捷径。|
|第八轮|铭牌变成六封信和三组回音，灯火响应归还。详图、渡船、单向回港和实体锁关联。修正快速点选，分开装载图像和乐曲，缓存生命条与暗部渐变，增加可选轻量绘制。|
|第九轮|弥洛与绯从并肩到交剑，增加西闸、渡船、赴约和第二视角。重做动作图集、字体、妆饰、光效、配乐与音效，增加剑式、演武、手柄试调及旧档恢复。|
|第十轮|寄灯岬的双灯、放灯与回信。救船后找钥匙，街道分层换人。隔窗剑室教暗号，绯在决斗时回应。新添四种观招奏术、试奏台、地形小地图、剑术与奔跑姿态、标题画、四首配乐。|

## 本版接续点

- 旧存档可以去长明中庭补剑室，已结束决斗也能练暗号。寄灯岬从初羽之枝或废模仓进入，有两条相反方向的回环。末段双灯和开梯顺序由持久化开关决定。
- 从白潮殿下行需渡船靠岸。双燕桥到短针与长针的两条街可自由选择，支持中途先拿一把钥匙开近路。退出房间后已解机关保留，当前踏板和人物的瞬时位置重新布置。
- 观招在正常探索遇敌时结算。旧档不推算此前击杀的房间，入门只需一次正确拆招，或在三个不同房间分别击败该敌人。试奏台有独立的角色和资源。
- 继续制作时先看 src/fourth.ts、parley.ts、remembrance.ts 中节奏和回忆的保存方式。不要直接改已发布存档中的事件键。两条街的机关在 alley.ts、duet.ts，放灯及回信用 headland.ts、paper.ts、correspondence.ts。观招见 apprentice.ts、fieldarts.ts 和 brasshall.ts。
- 地形小地图读本室实际平台和门，视线、锁、宝藏和详图共用已探索信息。维护时一起检查 sounding.ts、soundingspaint.ts、section.ts 和 etchings.ts。画面热加载涉及 loading.ts、prepare.ts、studio-worker.ts 和启动顺序。

## 怎样复现

从工程根目录执行。构建时使用 Node.js 24，依赖版本锁在 package-lock.json。仅运行成品不用安装 npm 包。开发服务器默认只监听本机 3000 端口。

~~~sh
npm ci
npm run verify
python3 Play.py
~~~

第三条用于本机启动成品。改动代码时单独使用 npm run dev。开发版全局对象包含调试入口，正式构建关闭全部调试入口。重新打包前先停掉会自动写入文件的开发服务器。

**增加文字和地图**时，字体需用 Python、fontTools 与 Noto Serif CJK Bold 重新裁切。Linux 常见字体包为 fonts-noto-cjk。CJK_FONT 可指定字体路径，CJK_INDEX 可指定 TTC 内的简中字体序号。图集锚点在 src/frames.ts，游戏运行用的图集在 game/assets/sprite/。增加书法、楷体或西文装饰字时，按 tools/font.py 文件头的说明将 DISPLAY_FONTS 指向原始字体目录。字体授权在 game/assets/font/OFL.txt。

~~~sh
python3 tools/font.py
node --experimental-strip-types tools/index-rooms.ts
node tools/manual.mjs
npm run verify
python3 tools/package.py
~~~

**浏览器测试**额外需要 Playwright 与 Chromium，未作为游戏依赖打包。检查时用独立测试浏览器，CHROMIUM 可指定浏览器可执行文件，URL 可指定本机开发地址。下列命令使用 Bash。先启动 npm run dev，另开终端运行下列命令。角色从正常初始数值开始。路线脚本的声明格式可查 tests/pilot.ts。

~~~sh
npm install --no-save --package-lock=false playwright
QUIET=1 SAVE=all REPORT=1 node --experimental-strip-types --disable-warning=ExperimentalWarning tools/route.ts tests/harbor.route tests/garden.route tests/forge.route tests/reef.route tests/return.route tests/library.route tests/silver.route tests/dawn.route tests/dusk.route tests/finale.route tests/theatre.route tests/airships.route tests/reprise.route tests/blue.route tests/school.route tests/headland.route tests/lanterns.route tests/fold.route tests/alley.route
SHOTS=1 STRIDE=97 node tools/pad.cjs
QUIET=1 SAVE=start node --experimental-strip-types tools/route.ts tests/harbor.route
node tools/live.cjs test-results/start.json normal
LIGHT=1 node tools/live.cjs test-results/start.json light
node tools/rates.cjs
node tools/guide-test.cjs
for test in musicbox mirror mixcheck splice; do STREAM=1 node tools/$test.cjs; done
node --experimental-strip-types tools/recital.ts normal
for test in window apprentice sky threshold soundings flick forms curators passage otherhand; do QUIET=1 SERIES=$test node tools/$test.cjs; done
for test in input touch advanced matches listen letters details; do node tools/$test.cjs; done
~~~

完成开发版测试后停止开发服务器，运行下列命令。最后一条可附加已解压工程的目录，核查包内的启动器。tools/reel.cjs 和 tools/finish-reel.ts 用于重录实况，需要先生成完整回放、准备足够的磁盘空间和 FFmpeg。剪辑点是回放里的物理步编号，改了路线要重选。以 FILM=test-results/cinema9 WIDTH=1440 STEP=2 node tools/reel.cjs record 录制，然后以 FILM=test-results/cinema9 node --experimental-strip-types tools/finish-reel.ts dist/Drowned-Vespers.mp4 混音输出。

~~~sh
npm run verify
node tools/offline.cjs
python3 tools/portable.py dist/play10
node tools/package-test.cjs dist/play10
node tools/early.cjs
python3 tools/package.py
node tools/package-test.cjs
~~~

## 本次验收记录

|项目|第十版结果|
|---|---|
|构建和逻辑|TypeScript 检查、264 项测试、正式版分体与单文件构建。关卡索引和字体子集已更新。|
|完整路线|从初始数值进行 6,491 段输入，共 208,208 个逻辑步。经过 161 间房、264/264 格，完成 12/12 位守门人、119/119 处宝藏、43/43 篇拾遗、19 段双人故事及三个主线结局。|
|浏览器手柄回放|Chromium 使用模拟的标准 Gamepad 输入，经过游戏的按键映射。重载保留三个结局、剑谱和全部地图格。回放加速并抽帧绘制。|
|专项测试|隔窗剑室 243 种暗号、四种观招练习和实战、试奏、地图、标题画及 24 首音乐解码和重播。之前独立核查绯的前夜、决斗剑谱、最后一剑三种回应、还剑、赴约、试剑台、初见回看、升降与渡船、手柄试调、触觉接口、手册布局及存档兼容。|
|帧率无关性|在 30 至 240 Hz 的 12 种显示采样频率下分别模拟三档速度。检查跳跃顶点、单帧攻击和短于一个物理步的按键。30 至 144 Hz 的摇杆与方向键短按覆盖 48 组组合。|
|离线游戏|Chromium 从回环地址打开正式版单文件，再切断网络。可开始游戏、跳跃、攻击、查地图和暂停。音乐、字体和图像从文件内部读取，游戏向文件外请求 0 次。测试环境的浏览器策略禁止 file 协议，未在这里验证双击文件的启动路径。|
|启动|单文件在只收到开头 9,792,270 字节时已可游玩。开发版无头浏览器快速开始，三轮第一帧计算用时从 199、154、143 毫秒降到 17、13、10 毫秒。机器负载和浏览器缓存会影响这组数值。|
|第九版连续绘制基线|四核云端，1280×720 无头 Chromium，自动画质。相同脚本每处抽样 260 帧。长堤 44.6、镜厅 40.8、海心 39.8、中庭 41.2、守火厅 43.7 帧/秒。先前同脚本镜厅为 28.5，超过 34 毫秒的长帧由 61 次降至 24 次。云端负载波动明显，仍需在实体显卡、手柄和显示器上复测。|

docs/validation/controller.json 和 webaudio.json 为第十版，calm、calmstress、plated 和 loading 保留上一版的基准。完整路线用熟练输入验证通路，不能估算首次游玩时长。剪辑按固定逻辑时钟逐帧录制。离线单文件建议使用新版桌面浏览器，解压到固定目录并在原浏览器继续游戏。

## 下轮优先级

1. **在实体设备上验证手感。** 当前没有接入实体手柄。用 Xbox、DualSense、Switch Pro 的 USB 与蓝牙分别检查按键布局、摇杆回中、格返窗口、断线恢复、双马达触觉。浏览器的标准映射和震动支持不一致。有系统保留键时改用另一枚面键。
2. **先查海心的帧时间。** 对相同回放并排采集更新、Canvas 提交、光效混合与系统合成耗时。重点看阶段切换和多层弹幕。测试中单纯降低文字层分辨率没有稳定收益，因此保留清晰文字。应先保持判定、预警和动作完整。
3. **请没看攻略的人从头玩。** 记录引灯亭漏看率、铸所金板辨识、空中牵星失误、回形书井折返、合鸣教学、鲸骨到书阁的迷路点与首领前后耗时。路线通过只证明可达。首次通关、三种难度的公平性及自由组合强度仍需真人样本。
4. **补姿态与场景特写。** 当前使用像素风图集、程序驱动的动作、光效和分层场景，部分招式和敌人共用过渡帧。优先补重剑收势、急停转身、非人首领二阶段的辨识帧。检查大屏和触摸屏上文字换行、图标对比度。
5. **继续听混音。** 用耳机和外放分别听格返、低血量、机关声、区域切换和重复循环。检查移动浏览器后台恢复、音量归零再启、大量切曲下的内存峰值。优先补跨设备存档和单文件启动兼容性，再考虑扩区。

## 关键文件和借鉴点

- 同行与还剑在 companion.ts、truce.ts。西闸、赴约、前夜和重演分别在 sluices.ts、reeds.ts、nightwatch.ts 和 otherhand.ts。swordbook.ts 负责编解码有限长度的剑谱。展示和战斗分离，vitals.ts 负责血条，quality.ts 负责绘制分辨率。

- src/world.ts、wings.ts、palace.ts、builders.ts 定义地图。修改旧房间对象顺序会影响默认生成的拾取 ID，需作存档迁移或保留旧 ID。地图、联通和详图分别在 chart.ts、paths.ts、section.ts。
- player.ts、physics.ts、combat.ts、boss.ts、foes.ts 控制动作与战斗。cadence.ts、weave.ts、tide.ts 分别负责合鸣与教学、留影与气流、赤鲤玩法。独立试炼在 recital.ts。
- story.ts、names.ts、quest.ts 定义剧情、铭牌与线索。save.ts 和 ui.ts 管理栏位、导出、导入与菜单。当前存档格式 1，保留对早期栏位的默认值补齐。
- draw.ts、actors.ts、terrain.ts、scenery.ts、render.ts、hud.ts 和各专用绘制文件负责显示。prepare.ts、studio-worker.ts 用于房间预制和音效预生成。audio.ts、loops.ts、foley.ts 管理配乐与合成音效。
- 公开资料参考了 [Celeste 的玩家控制器说明](https://github.com/NoelFB/Celeste/blob/master/Source/Player/Readme.md) 中更新顺序与动作状态拆分的讨论、[Ultimate 2D Controller](https://github.com/Matthew-J-Spencer/Ultimate-2D-Controller/blob/main/README.md) 中离地宽容与输入缓冲的设计、[Metroidvania System](https://github.com/KoBeWi/Metroidvania-System/blob/master/README.md) 的区域、房间与已探索单元组织方式。
- 本作品使用原创世界、角色与关卡。图像素材借助图像生成工具制作并纳入游戏图集，音乐使用 Sound 制作并进行混音和循环编辑。未使用参考商业作品的地图、角色、原曲或录音。

