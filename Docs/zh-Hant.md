# Footpath Link

這是社群開發的非官方整合工具，**與 Stryd 無隸屬或合作關係，亦未獲 Stryd 認可或支援**。

**僅適用於單顆感測器，尚未測試 Stryd Duo。**

[English](../README.md) · [日本語](ja.md) · [한국어](ko.md) · [Español](es.md) · [Français](fr.md) · [繁體中文](zh-Hant.md) · [简体中文](zh-Hans.md)

[下載 macOS 版](https://github.com/FrogHarkness/Footpath-Link/releases/latest/download/Footpath-Link-macOS-universal.zip) · [SHA-256](https://github.com/FrogHarkness/Footpath-Link/releases/latest/download/SHA256SUMS) · [從原始碼建置](../README.md#build-from-source)

Footpath Link 是獨立開發的 Mac 工具，讓你在跑後以 3D 回看腳部運動軌跡。在本機分析不需要帳號。

**1.2** · [接地、疲勞分析與鞋款預設](contact.md) · [14 款跑鞋、19 個預設](shoes.md)

1.1 版加入匿名菁英跑者的 9 個實測週期，並另列 4 位具名選手的比賽數據。粉色虛線是參考，彩色實線是目前週期。[來源與方法](comparison.md)。

## 開始使用

1. 支援 macOS 13 以上的 Apple 晶片與 Intel Mac。解壓縮 ZIP，將 **Footpath Link.app** 拖到「應用程式」。此版本僅採用 ad hoc 簽署，未經 Apple 公證。若 macOS 阻擋開啟，可檢查原始碼並自行建置。
2. 在右上角選擇「繁體中文」，按 **試用範例資料** 即可離線體驗。範例使用模擬資料。
3. 跑完後，先中斷感測器與其他裝置的藍牙連線，在 Mac 附近輕晃自己的感測器喚醒它。輸入 ANT+ 編號，按 **讀取歷史記錄** 並允許藍牙權限。編號用於辨識裝置，傳輸使用低功耗藍牙。程式只讀取感測器內仍保留的記錄，不會送出清除指令。
4. 按 **開啟 .footdata** 可讀取既有檔案。按 **封存資料夾** 可查看原始檔案。傳輸中斷時留下的 `.partial` 檔案無法當成完整記錄開啟。
5. 選擇時段，拖曳旋轉軌跡，或按功率圖上的點查看對應的步態週期。可匯出 CSV，也能按 **儲存報告** 產生離線互動式 HTML。報告包含選取的樣本、時間和已產生的建議，分享前請先檢查。

**比對 CSV** 需要單次跑步逐秒記錄的 `UTC`（含時區的 ISO 8601 格式）和 `power_W` 欄位。若最後一列有累積距離 `distance_m`，須達 1 公里。程式會在前後 5 分鐘內尋找功率最相符的時間偏移。單顆感測器的軌跡是估算結果，無法用來判斷左右腳差異。

## 跑姿建議

當跑步前後段有足夠的相近速度樣本時，就能選擇以下服務。按 **預覽統計** 查看要送出的內容，再按 **產生建議** 並確認傳送。範例模式不會啟用此功能。

- **[Codex CLI](https://developers.openai.com/codex/noninteractive/)** 沿用這台 Mac 的 ChatGPT 登入狀態，可用 `codex login status` 確認。
- **[OpenAI API](https://developers.openai.com/api/docs/quickstart)** 可選擇帳號能使用的模型，每次請求都要在 Mac 的安全欄位輸入自己的 API 金鑰。程式不會儲存金鑰。

所選服務只會收到固定提示詞與數值摘要，不含原始軌跡、日期或裝置編號。可能產生費用或占用使用額度。建議僅供跑後回顧。

![Footpath Link · Demo](preview.png)
