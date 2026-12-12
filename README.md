# firefox-profile

[English](README.en.md)

Firefox Developer Edition 的自訂設定：瀏覽器介面、Firefox 自己的頁面、偏好設定和一個 autoconfig 腳本，全部從這個 repo 部署。

## 功能

- `userChrome.css` 安排瀏覽器介面：以 32px 網格排列的垂直分頁、圓形的釘選分頁、透出系統壓克力效果的選單和面板，以及透出 Mica 的歷史視窗和頁面資訊視窗。
- `userContent.css` 設定 Firefox 自己頁面的樣式：Firefox nova 設計的新分頁（`browser.newtabpage.activity-stream.nova.enabled`）、about: 頁面的字型、about:config、DevTools 和檢視原始碼，並讓視窗的 Mica 從 about: 頁面透出來。
- `user.js` 設定 Firefox 每次啟動都會套用的偏好設定。
- `install/` 裡的 autoconfig 加上 CSS 需要、卻無法自己加上的屬性，也替 Firefox 加上幾項功能（見 [Autoconfig](#autoconfig)）。

**這個 repo 是唯一的來源。** 只在這裡修改檔案，再用 `task` 部署到 `.env` 指定的 profile。不要直接修改 profile 資料夾裡的檔案，因為下次部署會覆蓋它們。

`profile/` 對應 Firefox 的 profile 資料夾。部署會複製其中的檔案（`user.js`），並讓其中的資料夾（`chrome/`）完全同步；profile 資料夾裡 Firefox 自己的其他檔案，例如 `prefs.js`，不會被動到。`profile/` 只能放 `user.js` 和 `chrome/`。放了其他東西時，部署會拒絕執行，`.gitignore` 也會忽略它，所以不小心放進來的 `prefs.js`、`logins.json`、`key4.db` 或其他含有個人資料的檔案，不會覆蓋 profile 裡的檔案，也不會被 commit。

## 需求

- Windows 11 和 Firefox Developer Edition。所有設定都以 [適用版本](#適用版本) 寫的版本調校。
- [Task](https://taskfile.dev)（`winget install Task.Task`）和 Node.js。
- Python 3，只有點擊測試（`task click-test`）需要。

## 安裝

1. 把 `.env.template` 複製成 `.env`，在 `FIREFOX_PROFILE` 填入 profile 資料夾的名稱，例如 `profiles.dev-edition-default`。名稱是 about:support 裡「設定檔資料夾」路徑的最後一段。
2. 執行 `task deploy`，然後重新啟動 Firefox，讓 `user.js` 生效。它設定的偏好設定中包括 `toolkit.legacyUserProfileCustomizations.stylesheets`，這個設定讓 Firefox 載入 CSS 檔。
3. 執行 `task autoconfig:install`，它會要求系統管理員權限，再重新啟動一次 Firefox。Firefox 不是裝在預設的 `%ProgramFiles%\Firefox Developer Edition` 時，在 `.env` 設定 `FIREFOX_INSTALL_DIR`。

## 使用

1. 在 Firefox 開啟 Browser Toolbox（Ctrl+Shift+Alt+I）。即時重新載入和量測都使用它的 RDP 連線，腳本會自動偵測它的 port。
2. 執行 `task watch`。每次儲存 `profile/` 裡的檔案，它都會立刻部署並套用，不必重新啟動 Firefox。`user.js` 例外，要重新啟動。
3. 改完後，用 `task diff` 確認 profile 和 repo 一致、`task check` 通過，再 commit。

任何會連線到 Firefox 的指令都可以加上 `PORT=1234` 指定 port，例如 `task watch PORT=1234`。

### 指令

| 指令 | 用途 |
| --- | --- |
| `task deploy` | 部署 `profile/`，並在 Firefox 重新載入有變動的樣式 |
| `task watch` | 每次存檔時部署並重新載入 |
| `task diff` | 列出部署會改動什麼，不修改任何東西 |
| `task reload` | 重新載入 profile 裡已經部署的樣式 |
| `task port` | 顯示 Browser Toolbox 的 RDP port |
| `task eval -- <腳本或運算式>` | 在 Firefox 裡執行 JavaScript，例如 `task eval -- toolbar-ruler.js` |
| `task capture -- …` | 擷取真實螢幕畫面（參數見 `scripts/README.md`） |
| `task click-test` | 用真實的滑鼠點擊測試分頁的點擊範圍 |
| `task wallpaper:position` | 列出新分頁的桌布庫 |
| `task wallpaper:position -- <位置> [編號]` | 設定桌布的位置 |
| `task wallpaper:open -- [編號]` | 用看圖程式開啟一張桌布，或整個桌布庫 |
| `task prefs:dump` | 把設定頁面和對應的 pref 寫進 `reference/` |
| `task mods:check` | 檢查第三方模組在上游有沒有更新 |
| `task mods:update` | 下載第三方模組的最新版本 |
| `task ring:generate -- [顏色數]` | 產生 `selected-tab-border.css` 裡選取中分頁動態框線的公式 |
| `task fmt`、`task fmt:check` | 用 Prettier 格式化或檢查腳本、JSON 和 YAML |
| `task userjs:check` | 檢查 `user.js` |
| `task autoconfig:install` | 把 autoconfig 安裝到 Firefox 安裝資料夾 |
| `task autoconfig:check` | 比對已安裝的 autoconfig 和 `install/` |
| `task autoconfig:remove` | 從 Firefox 安裝資料夾移除 autoconfig |
| `task check` | commit 前執行 `fmt:check`、`userjs:check` 和 `autoconfig:check` |

桌布相關的指令處理的是新分頁上傳的桌布：

- `task wallpaper:position` 列出桌布庫：每張桌布的編號、位置，以及套用中的是哪一張。
- `task wallpaper:position -- <位置> [編號]` 設定桌布的位置，共有 `left`、`topright` 等 9 種；不寫編號時，設定的是套用中那張桌布。位置是桌布檔名的一部分，Firefox 每次套用桌布和每次啟動時，都會依檔名重設偏好設定 `browser.newtabpage.activity-stream.newtabWallpapers.customWallpaper.position`，所以這個指令改的是檔名。執行前先關閉 Firefox。
- `task wallpaper:open -- [編號]` 用預設的看圖程式開啟那張桌布。不寫編號時，它把整個桌布庫複製到 `scripts/out/wallpapers/` 並開啟資料夾，讓縮圖顯示每個編號是哪一張。桌布檔案沒有副檔名，所以指令會複製一份加上副檔名再開啟，不修改原本的檔案。

`task prefs:dump` 在背景的暫時分頁裡讀取 about:preferences，用完就關掉，並依側邊欄的順序列出每個頁面、標題和項目的 pref。按鈕開啟、而且含有 pref 的對話框（字型、色彩、Proxy、清除資料、同步項目、網站權限的預設值）列在按鈕底下；指令會在暫時分頁裡開啟每個對話框，讀完就取消，所以不會儲存任何東西。它在 `reference/` 寫入兩個檔案，分別是預設值和目前的值，兩份行數相同，可以直接比對。目前的值有修改過、在 `user.js` 設定過或被鎖定時，會加上標記。Firefox 更新後再執行一次，`git diff reference/` 就會顯示設定頁面改了什麼。

`task mods:check` 檢查第三方模組（其他作者的樣式，放在 `profile/chrome/UserChromes/`）有沒有更新，不修改任何檔案。它列出上游在這裡的版本之後改到每個檔案的 commit，附上日期和說明，並標出在這裡修改過的檔案。它透過 GitHub API 查詢，未登入時每小時只能查 60 次；要提高上限，可以在 `.env` 設定 `GITHUB_TOKEN`，或用 `gh auth login` 登入 GitHub CLI。`task mods:update` 下載每個模組在上游的最新版本，並把對應的 commit 記錄到 `scripts/mods.json`。在這裡修改過的檔案會略過，除非加上 `-- --force`。部署前先用 `git diff` 檢查變動。

`task ring:generate -- [顏色數]` 寫入 `selected-tab-border.css` 裡標記為 generated 的部分：選取中分頁框線的漸層色標（這條漸層會繞著分頁旋轉），以及讓色標沿框線移動的公式，每個色標一組。顏色數是混色區的顏色數，預設為 9。只有要改這個數量，或改了產生器之後，才需要這個指令。

`task fmt` 和 `task fmt:check` 用 Prettier 格式化或檢查腳本（包括 `install/firefox.cfg`）、JSON 和 YAML；Prettier 的版本固定在 Taskfile，選項寫在 `.prettierrc.yaml`。CSS、`user.js` 和 Markdown 不在範圍內。

`task userjs:check` 檢查 `user.js` 的語法、重複的設定和空白（加上 `-- --fix` 修正空白），Firefox 開著時還會和實際的設定比對（加上 `-- --offline` 略過）。它不檢查順序，因為 `user.js` 是手動分組的。

### Autoconfig

`install/defaults/pref/autoconfig.js` 讓 Firefox 每次啟動都執行 `install/firefox.cfg`。`task deploy` 不會部署這兩個檔案，要用 `task autoconfig:install` 安裝。這個腳本做了以下幾件事：

- 替歷史視窗和頁面資訊視窗加上 `windowsmica`，除非 `firefox-profile.transparent-about-pages` 為 `false`，也替顯示 about: 頁面的分頁加上 `transparent`，讓依賴這兩個屬性的 CSS 規則生效。
- 把「頁面資訊」加回網頁的右鍵選單。Firefox 從那裡拿掉了它，Ctrl+I 和「工具」選單還能開啟。
- 在分頁的右鍵選單加上「開啟開發者工具」、「檢視原始碼」和「頁面資訊」，作用在按右鍵的那個分頁。
- 讓隱私視窗的新分頁使用一般新分頁上傳的桌布。它從新分頁的偏好設定讀出檔名，偏好設定改變時也會跟著換。
- 讓設定頁「備份」的自動備份，每隔 `browser.backup.scheduled.minimum-time-between-backups-seconds`（預設一天）最多做一次。否則 Firefox 在每次刪除資料，例如清除 cookie、刪除歷史紀錄或書籤後，都會在 10 秒後做一份新的備份（見 [Mozilla bug 2084241](https://bugzilla.mozilla.org/show_bug.cgi?id=2084241)）。

`task autoconfig:install` 把 `install/` 複製到 Firefox 安裝資料夾的相同路徑。這個資料夾在 `Program Files` 底下，所以 UAC 視窗會要求系統管理員權限；autoconfig 在 Firefox 重新啟動後生效。

- 指令安裝的是最新的 commit，不是工作目錄；`install/` 或 `scripts/host/autoconfig.ps1` 有未 commit 的修改時，它會拒絕執行。
- 跳出 UAC 視窗前，它會印出 commit 和每個檔案的 SHA-256，並等待按鍵（Ctrl+C 取消）。UAC 視窗只顯示「Windows PowerShell」，看不出要安裝什麼，所以要先確認印出的值。
- 等待按鍵需要終端機。在指令結束後才顯示輸出的工具裡，例如 Claude Code 的 `!` 前綴，指令會直接停下；請在終端機執行，或加上 `-- --yes` 略過按鍵。
- 以系統管理員權限執行的腳本直接從 commit 傳入，要安裝的檔案也會比對雜湊，所以檢查之後才改動的內容裝不進去。錯誤會印在終端機上。
- Firefox 更新不會刪除這兩個檔案，因為更新只會刪除自己清單（`precomplete`）上的檔案。重新安裝 Firefox 或改變安裝位置後，要再安裝一次 autoconfig。

`task autoconfig:check` 比對安裝資料夾裡的 autoconfig 和 `install/`，不修改任何檔案；autoconfig 沒有安裝或內容不同時，只會發出警告。`task autoconfig:remove` 從安裝資料夾刪除 `install/` 裡有的檔案，一樣需要系統管理員權限，也一樣只使用最新的 commit；重新啟動 Firefox 後就會恢復原狀。

### 安全提醒

- 即時重新載入需要 `devtools.debugger.prompt-connection = false`，否則 Firefox 每次連線都會要求你允許。關閉它、而且 Browser Toolbox 開著時，任何本機程式都能控制瀏覽器，所以用完要把它改回 `true` 並關閉 Browser Toolbox。`user.js` 把它固定為 `true`，所以忘了改回來時，重新啟動 Firefox 就會恢復；工作途中重新啟動之後，要在 about:config 再關閉一次。
- `install/firefox.cfg` 每次啟動都以 Firefox 的最高權限在沙盒外執行，所以能做任何事：讀取 cookie、已儲存的密碼和所有分頁。因此它只寫在這個檔案裡，不讀取也不執行任何其他檔案。任何程式都能用一般使用者權限寫入 profile 和這個 repo。如果腳本載入那裡的檔案，任何程式都能接管整個瀏覽器。腳本本身放在安裝資料夾裡，要系統管理員權限才能修改。修改時要維持這個原則，內容也要保持短到能逐行看懂。要關閉 about: 頁面的透明效果，在 about:config 把 `firefox-profile.transparent-about-pages` 設成 `false`；要關閉全部功能，執行 `task autoconfig:remove`。

## 設定

`.env` 存放本機的設定，`.env.template` 說明每一項。

| 變數 | 用途 |
| --- | --- |
| `FIREFOX_PROFILE` | 要部署到的 profile 資料夾名稱 |
| `FIREFOX_PROFILES_DIR` | 存放 profile 的資料夾，不是預設位置時才需要 |
| `FIREFOX_INSTALL_DIR` | Firefox 的安裝資料夾，不是預設位置時才需要 |
| `GITHUB_TOKEN` | 給 `mods:check` 和 `mods:update` 使用的 GitHub token |
| `FIREFOX_RDP_PORT` | 固定使用的 Browser Toolbox RDP port，不自動偵測 |

## 開發

### 目錄

| 路徑 | 內容 |
| --- | --- |
| `profile/chrome/userChrome.css` | 瀏覽器介面；開頭有 TUNED FOR、DESIGN SPEC 和 WHEN A FIREFOX UPDATE BREAKS SOMETHING |
| `profile/chrome/selected-tab-border.css` | 選取中分頁，以及 Firefox View 開啟時其按鈕會旋轉的漸層框線，由 `userChrome.css` 開頭匯入 |
| `profile/chrome/userContent.css` | 網頁內容：新分頁（nova）、about: 頁面的字型、about:config、DevTools 和檢視原始碼；開頭同樣有這三段 |
| `profile/chrome/UserChromes/` | 由 `userChrome.css` 匯入的第三方模組；`scripts/mods.json` 列出它們的來源和上游 commit |
| `profile/user.js` | 每次啟動都會套用的偏好設定 |
| `install/` | Firefox 安裝資料夾的 autoconfig（見 [Autoconfig](#autoconfig)） |
| `reference/` | `task prefs:dump` 寫出的設定頁面和對應的 pref |
| `scripts/` | 部署、即時重新載入和量測工具；見 [`scripts/README.md`](scripts/README.md) |
| `Taskfile.yaml` | 所有指令的入口 |

`selected-tab-border.css` 沒有自己的開頭說明，它的適用環境和設計規格寫在 `userChrome.css` 開頭。`reference/about-preferences.defaults.js` 列出 about:preferences 每個項目對應的 pref 和預設值，`reference/about-preferences.current.js` 是同樣的行換成目前的值；目前值的檔案含有個人設定，所以不會 commit，已列在 `.gitignore`。這兩個檔案都不會部署。

### 適用版本

所有設定都以 Windows 11 上的 Firefox Developer Edition 159 調校。調校時的完整環境（縮放比例、佈景主題、側邊欄設定等）寫在 `userChrome.css` 和 `userContent.css` 開頭的 TUNED FOR；`reference/about-preferences.defaults.js` 開頭記錄了產生它時的確切版本和建置編號。

Firefox 更新到新的主要版本後：

1. 開啟 Browser Toolbox，用 `scripts/` 的量測工具把瀏覽器和兩個 CSS 檔開頭的設計規格對照，修正跑掉的地方，做法見各檔開頭的「WHEN A FIREFOX UPDATE BREAKS SOMETHING」。
2. 執行 `task userjs:check`，找出型別不符、已經不存在，或現在已經等於預設值的設定。
3. 執行 `task prefs:dump`，再用 `git diff reference/` 查看設定頁面新增、移除或改變了哪些項目。
4. 確認 autoconfig 仍然有效：Firefox 啟動時沒有出現「無法讀取設定檔」的訊息，歷史視窗和 about:preferences 等頁面也透出 Mica。失效時，對照 `install/firefox.cfg` 註解裡寫的 Firefox 檔案修正。
5. 執行 `task mods:check`。第三方模組常會配合新版 Firefox 修正；有更新時，用 `task mods:update` 下載並檢查變動。
6. 把這一節、`user.js` 第二行和兩個 CSS 檔 TUNED FOR 裡的版本改成新版本。
