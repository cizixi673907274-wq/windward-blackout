# 失联哨站 · Windward Blackout

雨夜，北闸失守。你从南岬检疫站出发，沿途守住六处防线，最后在云顶测风站撤离。这是一款用 Three.js 制作的单人第一人称丧尸射击游戏，一份 HTML 就能离线运行。

[![三张地图的实机片段，点击观看有声完整版](media/gameplay-preview.gif)](media/gameplay.mp4)

**[观看 24 秒有声实机视频](media/gameplay.mp4)** · **[下载游戏（ZIP）](https://github.com/cizixi673907274-wq/windward-blackout/archive/refs/heads/main.zip)**

## 开始游戏

下载并解压 ZIP，在桌面浏览器中打开 `windward-blackout-main` 文件夹里的 `index.html`。点击“进入隔离区”，再用鼠标控制视角。游戏使用 WebGL 2 和键盘鼠标。图像、声音与引擎已内嵌，单独留存这一份 HTML 就可以离线游玩。

| 操作 | 按键 |
| --- | --- |
| 移动、冲刺、跳跃 | WASD、Shift、空格 |
| 开火 | 鼠标左键或 F |
| 开镜、关镜 | 每点一次鼠标右键或 V 切换一次 |
| 换枪、切回上一把 | 1–9 或滚轮换枪，Q 切回 |
| 换弹、暂停 | R 换弹，P 暂停 |

## 战役

11 波尸潮共有 394 只感染体。地面怪物从前方闸门冲出，飞行怪物从闸门上空进入。击败怪物获得经验，升级时自动提高伤害和生命上限。守完本站后，走上亮起的接驳台即可前往下一站。

南岬检疫站 → 西风转运场 → 潮汐泵站 → 断轨编组站 → 余烬铸造厂 → 零号封锁区 → 云顶测风站

| 潮汐泵站 | 断轨编组站 | 余烬铸造厂 |
| :---: | :---: | :---: |
| [![水泵之间的短距离防线](media/tidal-pump.jpg)](media/tidal-pump.jpg) | [![铁轨、机车和尽头的北闸](media/rail-yard.jpg)](media/rail-yard.jpg) | [![炉火照亮的铸造车间](media/ember-foundry.jpg)](media/ember-foundry.jpg) |

九个武器栏位从执勤手枪、突击步枪延伸到巴雷特、火箭筒和加特林。实机视频里，`3` 号飓风霰弹枪用 16 发鼓匣守住泵站短廊，`8` 号发射器每发射一枚榴弹就转动八分之一圈，`9` 号岩隼可以开镜贯穿一列感染体。

## 修改与构建

`src/` 存放游戏逻辑、界面模板和样式。`src/campaign.js` 定义波次，`src/arsenal.js` 定义武器参数，`src/new_maps.js` 构建三张新增地图。`assets/` 存放图像、武器图标和可单独试听或替换的 WAV 音效。

在仓库根目录运行以下命令即可重新生成 `index.html`。构建只需要 Python 3 的标准库。

```sh
python3 scripts/build.py
```

如需用本地服务器试玩，可运行 `python3 -m http.server 8000 --bind 127.0.0.1`，然后打开 `http://127.0.0.1:8000/`。

## 开发与授权

《失联哨站》由想象师AI开发，欢迎试玩、交流与学习。原创代码、构建脚本、文档及项目有权授权的美术、截图和录像按 MIT 条款开放，保留版权及许可声明即可依许可商用。Three.js 和第三方音效沿用各自许可。[MIT 许可证](LICENSE) · [素材与许可](CREDITS.md)

如需以想象师AI官方名义发行、开展品牌联名或取得定制商业授权，请先联系想象师AI取得书面授权。[邮件联系想象师AI](mailto:673907274@qq.com)
