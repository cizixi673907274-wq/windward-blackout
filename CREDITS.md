# 素材与许可

本项目原创的游戏代码、构建脚本与文档采用 [MIT 许可证](LICENSE)。项目为这款游戏制作的图像、实机截图和录像也以 MIT 条款提供可授权的权利。视频中的游戏录音沿用下列原始素材许可。

## 渲染引擎

`vendor/three.js` 是 Three.js r172（0.172.0）的浏览器打包版本，包含同版本的 `RoundedBoxGeometry` 和 `mergeGeometries`。打包版和离线 HTML 均保留 Three.js 的 MIT 版权声明。[上游版本](https://github.com/mrdoob/three.js/tree/r172) · [随附许可证](vendor/THREE-LICENSE.txt)

## 美术

封面、天空、感染体正反面图、植被和材质图使用为本项目生成并处理的图像。地图、第一人称武器和场景道具由游戏代码构建。地面反射图从各地图渲染，火焰序列由程序生成，武器栏图标来自游戏内模型。`media/` 中的演示来自本版本的实际游戏画面。

## 声音

游戏把原始录音剪辑、调速、滤波并分层混音，运行时再加入距离衰减、左右定位及各场景的混响。`assets/audio/` 提供游戏使用的单声道 32 kHz PCM WAV。下列录音包按 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) 提供。

| 来源 | 在游戏中的用途 |
| --- | --- |
| Tabasco · [Gunshot Sounds](https://opengameart.org/content/gunshot-sounds) | 枪声、机械动作与武器混音 |
| [Explosion](https://opengameart.org/content/explosion-0) · [25 CC0 bang / firework SFX](https://opengameart.org/content/25-cc0-bang-firework-sfx) | 爆炸与低频冲击 |
| [75 CC0 breaking / falling / hit SFX](https://opengameart.org/content/75-cc0-breaking-falling-hit-sfx) | 金属撞击、碎落与环境声 |
| StarNinjas · [16 Monster Growls](https://opengameart.org/content/16-monster-growls) | 感染体低吼 |
| rubberduck · [80 CC0 creature SFX](https://opengameart.org/content/80-cc0-creature-sfx) | 呼吸、受伤与死亡叫声 |
| [Monster snarls](https://opengameart.org/content/monster-snarls) · [Monster or beast sounds](https://opengameart.org/content/monster-or-beast-sounds) · [Big scary troll sounds](https://opengameart.org/content/big-scary-troll-sounds) | 扑击、重装感染体与远处咆哮 |
| [Alien Sounds](https://opengameart.org/content/alien-sounds-0) | 飞行感染体嘶声 |

录音选段可对照 [3d_shooter 的素材记录](https://github.com/Ollie1o1/3d_shooter/blob/main/assets/sfx/CREDITS.md) 和 [ZERO_FRAME 留存的 Tabasco 录音出处](https://github.com/xssl9/ZERO_FRAME/blob/b32748fb61/ASSET_CREDITS.md)。
