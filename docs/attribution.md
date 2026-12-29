# 來源、致謝與授權說明

## 上游作品

- **《借殼逃生》**
  - 原作者：**fuzeliang1**
  - 上游倉庫：<https://github.com/fuzeliang1/->
  - 上游 Git 位址：`https://github.com/fuzeliang1/-.git`
- **上游 fork（本番外的直接開發基底）**
  - 倉庫：[hhxpoint/-](https://github.com/hhxpoint/-)
  - 本倉庫 [hhxpoint/xiexieni](https://github.com/hhxpoint/xiexieni) 由該 fork 的 `main`（commit `61c7d39`）獨立而來，保留完整 git 歷史，並以 `fork`（`https://github.com/hhxpoint/-.git`）與 `upstream`（`https://github.com/fuzeliang1/-.git`）兩個 remote 名稱對應來源。

## 授權狀態（重要）

- 上游《借殼逃生》倉庫（`fuzeliang1/-`）與 fork（`hhxpoint/-`）**均未包含 `LICENSE` 檔**。
- 因此，本番外**沒有也不應聲稱**上游程式碼採用 MIT、Apache-2.0 或其他開源授權。本倉庫不新增涵蓋上游程式碼的開源 LICENSE，也不主張對上游程式碼的所有權。
- 「蟹蟹你」是基於對原作的喜愛與感謝而製作的同人／番外延伸，所有番外新增的內容（`js/xiexie.js`、`js/xiexie-main.js`、`xiexie.css`、`tests/e2e.mjs` 與 `docs/`）均明確標示其衍生自原作，並公開來源連結。
- 若您想轉載、商用或以其他方式再利用原作《借殼逃生》的本體程式碼、模型或美術設計，請逕自聯繫原作者 `fuzeliang1` 取得授權。
- 本番外與原作者沒有隸屬關係，原作作者不對番外負責；任何來自《借殼逃生》的原創巧思歸功於 `fuzeliang1`。

## 字型授權

- `fonts/game-900.woff2` 與 `fonts/game-600.woff2` 是 **Chiron GoRound TC** 的子集（由 `tools/fonts.py` 產生）。
- Chiron GoRound TC 採用 **SIL Open Font License 1.1** 授權，完整授權文本保留於 [`fonts/OFL.txt`](../fonts/OFL.txt)。
- 上游專案說明字型來自 GitHub `chiron-fonts/chiron-go-round-tc` 的 `STATIC_TTF`（900H 與 600SB）。

## Three.js

- 使用 Three.js r160（`lib/three.min.js`，MIT License，版權聲明保留於庫檔案內），由原專案提供，未修改。
