# Starle Web

個人作品集網站，以 Vue 3 + TypeScript 建構的單頁應用

**網站連結**：[jialachang.github.io](https://jialachang.github.io/)

<p align="center">
  <img src="./docs/main.webp" width="48%" alt="主頁">
  <img src="./docs/threebody.webp" width="48%" alt="三體">
</p>
<p align="center">
  <img src="./docs/poem.webp" width="48%" alt="詩詞推薦頁">
  <img src="./docs/resistance.webp" width="48%" alt="抗戰到底・一九三七">
</p>

## 本地開發

需要 Node.js 26（目前的 LTS）或以上；CI 使用 Node.js 26。

```bash
npm ci
npm run dev
```

| 指令 | 用途 |
|------|------|
| `npm run dev` | 啟動開發伺服器 |
| `npm run build` | 型別檢查並建置到 `dist/` |
| `npm run preview` | 預覽建置結果 |
| `npm run lint` / `npm run lint:fix` | ESLint 檢查／自動修正 |
| `npm run format` / `npm run format:check` | Prettier 排版／檢查 |
| `npm run type-check` | 僅做型別檢查 |
| `npm test` | 執行 Vitest 單元測試 |

## 部署

推送到 `main` 後，GitHub Actions（`.github/workflows/deploy.yml`）會執行檢查、建置並部署到 GitHub Pages。Pull request 只執行檢查與建置。

儲存庫的 **Settings → Pages → Source** 需設為 **GitHub Actions**。

## 專案結構

```
.
├── index.html              ← 唯一入口
├── build/                  ← 為每個路由產生 HTML 的 Vite plugin
├── public/                 ← 原樣複製的靜態檔案
├── docs/                   ← README 截圖與改繪地圖
├── tools/play/             ← 以指令逐月手動遊玩抗戰頁（供人或 AI 試玩、評估難度）
└── src/
    ├── main.ts
    ├── App.vue
    ├── router/             ← 路由、舊網址對照與頁面切換遮罩
    ├── components/         ← 跨頁共用元件
    ├── composables/        ← 跨頁共用邏輯
    ├── math/               ← 跨頁共用運算（亂數、雜訊與鏡頭）
    ├── styles/             ← 主題色與共用樣式
    └── features/           ← 每頁一個資料夾，含頁面元件與專用程式
        ├── home/           ← 主頁
        │   ├── system/     ← 星系資料與幾何運算
        │   └── rendering/  ← Canvas 與 WebGL 繪製
        ├── poem/           ← 詩詞推薦頁
        │   ├── data/       ← 詩作與篆印字形
        │   └── sheet/      ← 版面運算
        ├── threebody/      ← 三體
        │   ├── simulation/ ← 物理與氣候運算
        │   ├── story/      ← 文明輪迴規則、旁白與彩蛋
        │   └── rendering/  ← three.js 渲染
        └── resistance/     ← 抗戰到底・一九三七
            ├── model/      ← 遊戲規則
            ├── data/       ← 地圖與開局資料
            └── assets/     ← 背景史料照片
```

| 頁面 | 網址 |
|------|------|
| 主頁 | `/` |
| 詩詞推薦 | `/poem` |
| 三體：三體星在三顆太陽間漂流，文明經歷恆紀元與亂紀元一輪輪重生；可點星體或星名讓鏡頭跟隨，空白鍵暫停，文明檔案記錄每一輪，文明成功後開放觀測站（參數調整、特殊解、數據監測） | `/threebody` |
| 抗戰到底：扮演國民政府撐到一九四五年；各軍兵力獨立、地方部隊逐步加入統一戰線、中共在敵後游擊、日軍與偽政權由電腦控制，一回合一個月，戰鬥看戰力、地形、補給與運氣，歷史事件以號外呈現、重大戰役以史料照片與當時文告呈現，花園口決堤由玩家決定，總覽面板可查勢力、省份、外交、補給（日軍循鐵路與航道延伸）與戰局走勢 | `/resistance` |

## 主要依賴

| 依賴 | 用途 |
|------|------|
| Vue 3、Vue Router | 介面與路由 |
| Vite、TypeScript | 建置與型別檢查 |
| Three.js r160 | 三體頁 3D 渲染 |
| Google Fonts — Cormorant Garamond、IBM Plex Mono | 主頁標題與數據字型 |
| Google Fonts — Noto Serif TC | 主頁、抗戰頁中文字型 |
| Google Fonts — LXGW WenKai TC（霞鶩文楷） | 詩詞頁字型 |
| Google Fonts — WDXL Lubrifont TC、Oxanium、Noto Sans TC、Share Tech Mono | 三體頁標題、內文與數據字型 |

## 授權與來源

抗戰頁地圖改繪自 [《空白中華民國全圖》](https://commons.wikimedia.org/wiki/File:%E7%A9%BA%E7%99%BD%E4%B8%AD%E8%8F%AF%E6%B0%91%E5%9C%8B%E5%85%A8%E5%9C%96.svg)（Lilauid，CC BY-SA 4.0）：東北九省併回三省、海南併入廣東、院轄市獨立成圖形、修正察哈爾誤標並簡化座標。

改繪後的地圖同樣採用 CC BY-SA 4.0，可由 [docs/china-map.svg](./docs/china-map.svg) 下載。

地形圖的地勢以 NOAA NGDC 的 [ETOPO1](https://www.ncei.noaa.gov/products/etopo-global-relief-model) 高程資料（經 [ERDDAP](https://coastwatch.pfeg.noaa.gov/erddap/griddap/etopo180.html) 取得）分層設色、加上暈渲，再以蘭伯特正形圓錐投影套合本地圖；僅供示意。河流取自 [Natural Earth](https://www.naturalearthdata.com/)（公有領域），以同一投影套合；鐵路為依 1937 年路網與戰時新線概略繪製的示意線。

抗戰頁部分事件照片取自 Wikimedia Commons（標示為公有領域），縮小並轉為灰階 WebP：[盧溝橋守軍](https://commons.wikimedia.org/wiki/File:Army_29_Fighting_1937.jpg)、[武漢會戰前的德械師](https://commons.wikimedia.org/wiki/File:Wuhan_german_divs.jpg)、[長沙會戰的學生軍](https://commons.wikimedia.org/wiki/File:Chinese_Student%27s_Corps_members_starting_for_the_front,_Battle_of_Changsha,_1941-1942_(24516426076).jpg)（美國海軍國家博物館）、[南京受降典禮](https://commons.wikimedia.org/wiki/File:Surrender_of_Japan_in_Nanjing.jpg)、[重慶勝利遊行](https://commons.wikimedia.org/wiki/File:3_September_1945_-_Chungking_Victory_Parade.jpg)、[臺北公會堂臺灣光復牌樓](https://commons.wikimedia.org/wiki/File:1945-10-25_after_Surrender_Ceremony_of_Japan_in_Taiwan_Province,_China_Theater_(cropped).jpg)、[開場的蔣中正演說](https://commons.wikimedia.org/wiki/File:%E5%BB%AC%E5%B1%B1%E8%81%B2%E6%98%8E.jpg)。
