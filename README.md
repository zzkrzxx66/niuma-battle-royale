# 牛马大逃杀 · NIUMA BATTLE ROYALE

像素风肉鸽大逃杀：牛马用中美各家 AI 当武器，升级、融合、跑毒，活到最后再上班。
桌面（键鼠）与移动端（虚拟摇杆 + 自动瞄准）均可游玩。

完整项目评审、Concept、GDD、TDD、Art Bible、LDD 与数值表见 [`docs/`](docs/README.md)。

## 0.6.0 试玩版

[三阶段玩法、六个流派和复测数据](docs/10-gameplay-0.6.md) · [0.5 优化记录](docs/09-optimization-0.5.md) · [0.4 评审](docs/08-playtest-review.md)

点「开始上班」进入经典模式。先在试用期生存约 60 秒，再与 19 名 AI 同事竞争。成为最后一名员工后，补满生命挑战老板。遇到红色裁员章，及时变向离开落点。

捡同款芯片提升主武器，满级后找搭档融合。升级时选两张同流派的不同卡，激活额外效果。金币用于局外解锁。自定义保留免试至 6 个月和内推信自选武器。每日挑战统一开局，无尽可立即开波。

## 运行

```bash
npm ci           # Node 22
npm test         # 需要可用的 Chrome 或 Chromium，可用 CHROMIUM_PATH 指定
npm run dev      # 开发服务器 http://localhost:5173
npm run build    # 生产构建到 dist/
```

## Android 构建

使用 JDK 21、Android SDK 36 和 Build Tools 36.0.0。在上面的网页生产构建完成后执行以下命令。

```bash
npx cap copy android
cd android
./gradlew assembleDebug assembleRelease bundleRelease
```

- 调试包使用独立包名 `com.niuma.battleroyale.debug`，正式包使用 `com.niuma.battleroyale`，两个应用的本地存档相互独立。
- 本地签名需要设置 `ANDROID_KEYSTORE_PATH`（密钥库绝对路径）、`ANDROID_STORE_PASSWORD`、`ANDROID_KEY_ALIAS` 和 `ANDROID_KEY_PASSWORD`。将密钥库和密码单独备份到安全位置，后续更新需沿用原签名。
- 推送到 `main` 或手动运行 GitHub Actions 会执行测试，分别上传调试包、Release APK 与 AAB 及校验文件，保留 30 天。若使用自动签名，在仓库 Secrets 中设置 `ANDROID_KEYSTORE_BASE64`（代替本地路径）和其余三个同名变量。
- 无签名配置时，Release 产物为未签名文件，需签名后再安装 APK 或提交 AAB。签名配置缺项会导致构建失败。请勿将私钥或密码提交到仓库。

## 架构

游戏引擎是**纯 JS 模块**（不依赖 React），React 只负责 UI 层，两边通过 `bridge.js` 通信
（事件：击杀播报/缩圈通告；版本号订阅：HUD 以 ~10Hz 节流刷新）。

```
src/
├── game/                  # 引擎（框架无关）
│   ├── constants.js       # 视口、平衡数值（TUNE：血量/缩圈/Boss 时间轴）
│   ├── data/              # ★ 内容数据表——扩展游戏主要改这里
│   │   ├── weapons.js     #   12 把 live 主武器 + 扩展定义 + 8 条可用融合配方
│   │   ├── skills.js      #   升级三选一职场技能（含实验 persona 数据；局内由 contentPolicy 过滤）
│   │   ├── contentPolicy.js #  live/实验内容上架策略（v0.4 默认隐藏 persona）
│   │   ├── tech.js        #   技术卡 / 蒸馏能力 / 诅咒 / 精英野怪
│   │   ├── builds.js      #   六个流派、卡片归属与组合进度
│   │   ├── consumables.js #   地面消耗品
│   │   └── copy.js        #   全部文案（机器人名字/Boss台词/死亡语录…）
│   ├── sprites.js         # 字符画像素精灵
│   ├── audio.js           # WebAudio 合成音效
│   ├── input.js           # 键盘 / 鼠标 / 触屏摇杆
│   ├── core.js            # 对局状态机、战斗、AI、缩圈、Boss、野怪、拾取
│   ├── render.js          # Canvas 渲染 + 小地图
│   └── bridge.js          # 引擎 <-> React 桥
├── components/
│   ├── GameCanvas.jsx     # 画布挂载 + 主循环（RAF）
│   ├── Hud.jsx            # 血条/武器卡/击杀播报/小地图/诅咒栏
│   ├── TouchControls.jsx  # 虚拟摇杆 + 触屏按钮
│   └── overlays/          # 入职登记、晋升审批单、图鉴、暂停和结算
└── App.jsx                # 按状态机组装
```

## 怎么扩展

- **加武器**：`data/weapons.js` 加一条，`kind` 决定弹道（mg/sniper/shotgun/lob/homing/chain/
  single/twin/gacha/boomerang/charge/drone），需要新弹道就在 `core.js` 的 `updateWeapon`
  switch 里加一个 case；想让它可融合就在 `RECIPES` 里配对。
- **加技能**：`data/skills.js` 加 `{ id, name, max, eff, tag, apply(mods) }`；
  数值类改 `mods`，行为类在 `core.js` 里消费对应 mods 字段。
- 新增技术卡时，在 `data/tech.js` 的 `TECH` 定义条目，在 `core.js` 的 `applyTechPickup` 实现效果。每张常规新卡都要在 `data/builds.js` 分配一个流派，执行 `npm test` 检查。
- **加野怪 / 小 Boss**：`data/tech.js` 的 `ELITES` 加条目（`tier: 1`=普通野怪走 22s 刷新，
  `tier: 2`=职场怪物小 Boss 走 55s 刷新、全屏通告、额外道具）+ `core.js` 的 `updateElite`
  加行为分支。现有小 Boss：PPT 大师（光锥预警爆发）、向上管理大师（给敌人挂 `empowerT`
  光环+奶血）、小报告专家（`reportedT` 全场集火）。
- **调平衡**：`constants.js`（缩圈时间轴/Boss）+ `core.js` 里搜 `经典模式前两圈`（同事战伤害）、`enterDuel` 和 `spawnBoss`（决战）。

## 调试

开发模式或本地 `npm run build -- --mode playtest` 构建时，引擎挂在 `window.__niuma`（getG / update / startGame / applyDamage / …），
可在控制台直接快进对局：`for (let i=0;i<600;i++) __niuma.update(1/60)`。
