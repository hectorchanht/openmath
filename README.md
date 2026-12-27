# OpenMath

**[繁體中文](README.md) | [English](README.en.md)**

令數學變回簡單（Make Math Stupid Again）。

OpenMath 要令數學簡單到任何人都明白：先好奇、先有趣，公式是種子，不是閘門。三歲小朋友亦學得懂，而深度階梯會帶每位學習者走到自己想去的深度。

網站：https://openmath.dawnstudio.app/

> 本頁為繁體中文簡介。每一步的完整記錄（量度數字、測試規則、每件工具的參數）篇幅甚長，收錄於 [README.en.md](README.en.md)（英文）。

## 現況

以網站上的 STATUS 一節為準，任何改動上線時同步更新。截至 2026-12-27，四件展品已上線，頁面做到第 112 步。

| 展品 | 內容 |
|---|---|
| Mandelbrot 探索器 | 一打開即見整個集合；可拖動、雙指縮放、捲動或輕按放大，深至 10¹² 倍，即 64-bit 數字的極限 |
| Julia 集合 | 長按任何一點，或按中央十字的「呢點嘅 Julia」，即打開該點 c 的 Julia 集合 |
| 一條規則，不斷重複 | Sierpinski 三角形及 Koch 雪花，由第 0 步逐步推進，可放大觀察 self-similarity |
| 大自然的 fractal | 分叉樹（可調彎度及收縮，預設西蘭花、閃電、河口三角洲）及 Barnsley 蕨 |

下一步為第 113 步，等待 Hector 決定 cubic series approximation 應否上線。現時此功能只在分支 `experiment-step108-series-ship`，不在網站上；論據見 [`measure/step112/DECISION.md`](measure/step112/DECISION.md)。

- 可取之處：在界線以外（放大 1e7 或以上，並可跳過 41 步或以上），邊緣為主的畫面約快四分之一（33 → 26 ms，43 → 32 ms），圍繞微型 Mandelbrot 集合的畫面約快二十分之一（211 → 200 ms）。
- 無改善之處：內部為主的畫面（seahorse valley，250 對 248 ms）。
- 畫面差異：界線以下所驗 15 個畫面，每個 byte 均相同；界線以外 36 個畫面，差異全部在頁面自身 one-ulp 捨入誤差之內。

### 深度階梯（「再深入啲」）

每件「一條規則」展品有兩級：**有多少？**（每步的件數及大小）及 **有多粗糙？**（即場以 box-counting 量度 dimension）。

Mandelbrot 探索器有 39 級：

| 級 | 主題 |
|---|---|
| 1–4 | 跟隨 z 跳動、平方為何會旋轉、數一數跳了多少下、集合內部的循環 |
| 5–7 | 每個 bulb 的觸鬚、兩個 bulb 之間最大的 bulb、bulb 上的 bulb |
| 8–12 | 每個 bulb 的 Julia 集合、external ray、Mandelbrot 集合上的 ray、ray 落在何處、哪條 ray 是其拍檔 |
| 13–16 | 微型 Mandelbrot 集合，及其尖端、分叉與分支 |
| 17–19 | 集合與其 Julia 集合、兩者之間的旋轉與拉伸、拉伸中的重複 |
| 20–23 | 擺動消失得多快、其 log、起點及二階 |
| 24–31 | 級數可到多遠、三階、邊緣以外、完整方程、更精細的尺、級數在何處及向何方偏離、切點自身的 curvature |
| 32–36 | 更精細的解出 ray、補回被捨去的項及其下一階、完整的 η 側及 ε 側 |
| 37–39 | 檢驗尺本身、尺的極限、兩把尺的極限 |

### 其後各步

- 第 44–82 步：把階梯的計算移到 Web Worker，縮短首個畫面的 layout 及字型工作，並減少記憶體用量及選取時的主線程工作。
- 第 83–100 步：以 drawing worker 及 WebAssembly SIMD 繪圖，並量度最合適的 worker 數目。有足夠核心的裝置用四個。
- 第 101–112 步：量度 cubic series approximation，即上文等待決定的一項。

各步的實際數字及未採用的嘗試見 [README.en.md](README.en.md)。

## 如何執行

網站為靜態頁面，無須 build。頁面會載入 Web Worker，故請經本機伺服器打開：

```sh
python3 -m http.server 8000   # 然後打開 http://localhost:8000/
node test.js                  # 全部測試；部署前必須通過，CI 於每次 push 執行
```

URL 即狀態：`?x=&y=&z=` 記錄位置及放大倍數，Julia 另加 `?j=1&cx=&cy=`，「一條規則」展品用 `?f=k&n=5` 一類參數。無效數值會回到預設畫面。

## 檔案

- `index.html`：頁面本身（EN / 繁中），STATUS 亦在此。
- `explorer.js`：Mandelbrot / Julia 探索器的頁面接線：按鈕、面板及階梯第 1–39 級。
- `mandel.js`：探索器核心：z → z² + c、視圖數學、URL 狀態、canvas renderer 及階梯的計算。
- `rule.js`：「一條規則，不斷重複」：Sierpinski、Koch、分叉樹及 Barnsley 蕨。
- `both-worker.js`：階梯的 Web Worker。
- `draw-worker.js`：探索器的繪圖 worker。
- `scripts/`：量度及比較工具（headless Chrome 或 Node），每件的用法見 [README.en.md](README.en.md)。
- `measure/`：第 102 步起各次量度的原始資料。
- `test.js`：測試。

## 如何貢獻

更正錯誤或改善說明，歡迎開 issue 或 pull request。提交前請執行 `node test.js`。測試所守的主要規則：

- 整個集合在任何闊度打開時均完整可見，不拉伸變形。
- 縮放時，手指或游標下的一點保持不動。
- 數學須與 brute force 一致：escape test、Julia escape、階梯每一級的數字，均由測試獨立重算。
- 圖形的數量須準確，例如 Sierpinski 第 n 步為 3ⁿ 個三角形，Koch 第 n 步為 3·4ⁿ 條邊。
- 各展品共用一條 URL，只可改寫自己的 key。
- STATUS（EN 及繁中）只寫已上線的事。

推進 STATUS 一步，使用 `node scripts/status-step.mjs <step> <new en.txt> <new zh.txt>`；此工具會同時更新 `index.html` 及 README.en.md 的 Status 一行。

來源：Dawn 記錄中的創立構想文件（2026-11-21）。
