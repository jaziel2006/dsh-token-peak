# dsh-token-peak

DSH Web 左侧边栏底部的 **Token 高峰 / 空闲时段指示器**：根据当前时间实时判断并显示正处于 Token 使用的高峰时段还是空闲时段。

## 效果

侧边栏底部（设置按钮上方、工作区下方那一行）右侧会出现一个小胶囊，**只显示当前时段**：

```
[● 高峰]   或   [● 空闲]
```

- 琥珀色 = **高峰**（Token 使用繁忙时段），绿色 = **空闲**；颜色与文字随当前时间实时切换；
- 鼠标悬停胶囊可查看当前时间、下一时段切换与全部高峰时段；
- 点击胶囊打开设置卡：当前状态、下一时段倒计时、24 小时时段条（琥珀 = 高峰，绿 = 空闲，黑线标记当前时刻）、增删高峰时段（支持跨午夜，如 23:00–09:00）、一键预设（白天/夜间/全天/工作时间）、**每日状态**（可为周一~周日每天单独指定「高峰 / 空闲 / 跟随时段」，手动指定后全天忽略时段规则）、恢复默认、隐藏指示器；
- 隐藏后胶囊变为一个 `◎` 小圆钮，点击可重新展开；
- 设置保存在浏览器 localStorage（键 `dsh.tokenPeak.v1`），不会上传。

默认规则：`09:00–12:00、14:00–18:00` 为高峰，其余为空闲。所有时段均可自定义。

## 安装

本插件是浏览器端插件，宿主侧无任何逻辑。推荐从 GitHub 安装（仓库公开后）：

```bash
dsh plugin --profile web add github:jaziel2006/dsh-token-peak
```

本地开发时也可将本目录作为本地包安装到 web profile：

```bash
dsh plugin --profile web add link:D:/dsh-plugins/dsh-token-peak
```

`dsh plugin add` 会调用 pnpm 安装并把声明了 `dsh.bundle` 的包自动追加到 profile 的
`dsh.profile.bundles` 层列表。安装完成后**重启 DSH Web / DSH Desktop**，刷新页面即可在侧边栏底部看到指示器。

卸载：

```bash
dsh plugin --profile web remove dsh-token-peak
```

## 配置

所有配置都在插件自身的设置卡里完成（点击胶囊 → 设置卡），无需编辑 profile 配置。设置卡中的「高峰时段」「预设」「每日状态」三栏均**默认折叠**，点击栏头即可展开：

- **高峰时段**：可添加多条时段，格式为 `HH:MM`；开始时间大于结束时间表示跨午夜；
- **预设**：一键应用「白天 09–12 · 14–18」（当前唯一的预设，即默认高峰时段）；
- **每日状态**：为周一~周日每天选择「跟随时段 / 高峰 / 空闲」；手动指定后，该星期几整天固定为该状态，忽略时段规则（如周六全天空闲）；
- **隐藏指示器**：隐藏后侧边栏底部只剩一个 `◎` 小圆钮，点击可重新显示。

存储结构（`localStorage["dsh.tokenPeak.v1"]`）：

```json
{
  "ranges": [{ "start": 540, "end": 1380 }],
  "hidden": false,
  "dayOverrides": { "0": "idle", "6": "peak" }
}
```

- 时间以「分钟数」存储（0–1439；结束可为 1440 表示 24:00）；
- `dayOverrides` 的键为 `Date.getDay()` 的星期索引（0=周日 … 6=周六），值为 `"peak"` / `"idle"`；缺省或为其他值表示「跟随时段」；
- 无效数据会被忽略并回退默认值。

## 开发

```
src/index.ts   宿主入口（纯占位，无行为）
src/client.ts  浏览器端源码（UMD + 内联类型，家族风格）
lib/client.js  构建产物（tsdown/tsc 剥离类型后的同构文件，安装时实际加载）
cordis.patch.yml   bundle patch：向 profile 插入 token-peak 插件行
```

修改 `src/client.ts` 后需同步 `lib/client.js`（或在装有 tsdown 的仓库内运行 `pnpm build`）。
