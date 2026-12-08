# Daifuku diy 展示網站

此副本延續 Daifuku DIY 網站，提供作品展示、zFrontier 誌記、工作室介紹及各地經銷商聯絡資訊。前台不提供團購、結帳、付款、訂單查詢或買家帳號功能。後台仍使用管理員登入保護。

## 保留的內容資料

- `.data/zf-layout.json`：39 篇 zFrontier 誌記的原始圖文版型，文章 HTML 會經過清理後顯示；圖片與原文連結仍使用來源網址。
- `.data/zfrontier.json`、`data/seed.json`：已保存的誌記快照與備援內容。
- `.data/work-settings.json`：手動作品設定，包括作品詳情、首頁精選、圖片及相關 zFrontier 貼文連結。
- `.data/dealers.json`：經銷商資料（首次啟動或尚未設定時為空）。
- `.data/admin-auth.json`：保留的管理員帳號；此展示副本的登入 sessions 已清空。
- `.data/trash.json`：內容回收桶，支援作品、誌記、經銷商與後台帳號。

不要把 `.data`、`.env.local` 或正式環境憑證提交到公開儲存庫。本副本沒有買家、訂單、金流、寄信或 Google 買家登入憑證。

## 網站頁面

| 路徑 | 用途 |
| --- | --- |
| / | 品牌首頁、精選作品與最新誌記 |
| /products | 作品列表 |
| /products/[slug] | 作品詳情及相關 zFrontier 連結 |
| /journal | 可搜尋、分頁的 zFrontier 誌記 |
| /journal/[id] | 誌記圖文與原文連結 |
| /dealers | 各地經銷商聯絡方式 |
| /about | 工作室介紹 |
| /login | 管理員登入與首次密碼設定 |
| /admin | 作品管理 |
| /admin/journal | 誌記管理 |
| /admin/dealers | 經銷商管理 |
| /admin/settings | 網站設定 |
| /admin/users | 管理員帳號與角色管理 |
| /admin/trash | 內容回收桶 |

訪客無法使用 `/admin/*`、管理 API 或內容修改功能。管理員帳號可管理作品、誌記、經銷商、網站設定、其他管理員帳號及回收桶。

## 本機執行

需求：Node.js 22 以上與 npm。

~~~powershell
npm ci
npm run typecheck
npm test
npm run build
./Start-Website.ps1 -Port 3006
~~~

預覽入口為 http://127.0.0.1:3006。啟動腳本會在缺少正式建置時執行建置；修改程式後，先重新執行 `npm run build`。不用建立 `.env.local` 即可瀏覽已保存內容。

## zFrontier 同步

同步架構仍保留。伺服器設定範本在 `.env.example`；同步預設關閉。若要啟用，需自行設定合法來源 adapter、簽名與持久化儲存。同步失敗時，網站保留上一次成功的內容快照。買家登入、訂單、支付寶、寄信與 Google 帳號整合不屬於此副本；管理員登入仍受保護。

`npm run seed:import` 可匯入來源 response JSON；匯入前請將原始回應放在專案外，避免把非公開欄位帶入網站內容。


## GitHub Pages 展示版

本機後台仍由 Node.js 執行。用 `Start-Website.ps1` 開啟 3006，登入後編輯作品和經銷商。
儲存後，到「系統設定 → 網站設定 → GitHub Pages 公開版」按「匯出公開內容」。
命令列也能在本機用 `npm run pages:export` 匯出。

首次發布時，將這份展示版及 `pages-content/` 放入自己的 GitHub 儲存庫，在 Settings → Pages 將 Source 選為 GitHub Actions。
發布流程會自動辨識 GitHub Pages 的專案路徑。只有 `out/` 的公開頁面會發布。
本機資料目錄 `.data/`、`.env` 設定與帳號檔都留在本機。請從本副本建立儲存庫，並在推送前確認暫存內容。

日常更新作品、首頁精選或經銷商時，從後台重新匯出，將 `pages-content/content.json` 與 `pages-content/site-media/` 的變更推送到預設分支。
重新匯出前，先拉取最新版本，讓本機誌記管理也看到 GitHub 同步後的貼文。`pages-content/journal.json` 由 GitHub Actions 維護。

排程每天台北時間 08:17 讀取誌記來源。也可在 Actions 手動執行 Publish Daifuku DIY，勾選 sync_journal。
可先在本機執行 `npm run pages:sync -- --dry-run` 測試資料來源，只顯示新增或變更筆數。
未設定其他來源時，會試讀 zFrontier 的公開作者貼文。

如果取得獲授權的 HTTPS JSON 來源，在 GitHub Actions 的 Variables 設定 `ZF_PAGES_FEED_URL`；如果該來源支援 Bearer 驗證，在 Secrets 設定 `ZF_PAGES_FEED_TOKEN`。
資料格式為 `{"version":1,"authorId":"3436535","posts":[...]}`。每筆需要 zFrontier 貼文 `id`、`title`、`text` 和帶時區的 ISO `createdAt`，可另外提供 `images`、`tags` 和 `html`。
可用 `npm run pages:sync -- --dry-run 範例資料.json` 先檢查資料格式。這個來源需由你或 zFrontier 授權提供。
來源拒絕存取或排版變更時，流程會保留已儲存的誌記，並在執行記錄留下警告。網站仍可照常發布作品與經銷商。
本機測試可執行 `npm run pages:build`，結果在 `out/`，由靜態檔案伺服器預覽即可。
