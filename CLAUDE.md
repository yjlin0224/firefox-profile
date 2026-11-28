# firefox-profile

Customization for Firefox Developer Edition: `profile/chrome/userChrome.css` (with `selected-tab-border.css`, imported at its top), `profile/chrome/userContent.css`, `profile/user.js` and the autoconfig in `install/`. Read `README.en.md` and `scripts/README.md` first. Reply to the user in 繁體中文.

## Conventions

This project follows the writing and Markdown rules of [yjlin0224/project-conventions](https://github.com/yjlin0224/project-conventions): code comments, documents and commit messages are in plain written American English, and documents don't hard-wrap their paragraphs. The README exists in English (`README.en.md`, the original) and Traditional Chinese (`README.md`, its translation): change the English first, run it through [declauding](https://github.com/yjlin0224/declauding), then update the Chinese to match. The rules below are specific to this project.

## Project rules

### Workflow

- **This repo is the source of truth.** Edit files here, never in the profile folder; `task deploy` (or a running `task watch`) copies them to the profile named in `.env`. `profile/` mirrors the Firefox profile folder: deploy copies its files (`user.js`) and mirrors its folders (`chrome/`, where files missing from the repo are deleted from the profile), and touches nothing else in the profile folder. Only `user.js` and `chrome/` may be in `profile/`: deploy refuses anything else, and `.gitignore` ignores anything else there. Never copy profile data in.
- `install/` mirrors the Firefox install folder and holds the autoconfig (`defaults/pref/autoconfig.js`, `firefox.cfg`). Deploy never touches it; `task autoconfig:install` copies it, and the user runs that task because it shows a UAC prompt. It installs the last commit only, so the change has to be committed first, with the user's go-ahead as for any commit. The .cfg runs with full privileges at every startup: keep it self-contained, and never make it read or load a file from the profile or the repo, since anything running as the user can write those.
- Run everything through `Taskfile.yaml` (`task --list`). Add reusable scripts under `scripts/` and a task for them; keep one-off experiments out of the repo.
- Keep one `task watch` running in the background while editing CSS. It detects the Browser Toolbox's port again on every save, so it keeps working when the toolbox is reopened.
- Before reporting work as done, run `task check` (Prettier on the scripts, `install/firefox.cfg`, JSON and YAML, the `user.js` checks and the autoconfig check) and `task diff`. Don't reorder `user.js`, because it's grouped by hand.
- The Firefox version that everything is tuned and checked against is stated in the README (Tested version, 適用版本), on the second line of `profile/user.js` and in the TUNED FOR of `userChrome.css` and `userContent.css`. When it changes, follow the README's upgrade steps and update all of them together.
- `task prefs:dump` generates `reference/` (the settings of about:preferences and their prefs); don't edit it by hand. Use it to find which pref a control on the settings pages writes. `reference/about-preferences.current.js` holds personal values and is ignored by git.
- Don't commit or push unless asked.
- Keep private data out of git and out of output. Measurement output, screenshots and backups go to `scripts/out/`, which git ignores (as it ignores images anywhere), and scripts' messages don't print tab URLs or other personal values. When the user is done with screenshots, move them to the Recycle Bin rather than deleting them.

### Verifying changes

- Measure instead of guessing. `task eval -- <script.js or expression>` runs code in the parent process, `--pid <os pid>` runs it in a content process with chrome privileges (for example the new tab page, whose pid is `browser.browsingContext.currentWindowGlobal.domProcess.osPid`), and `--tab <url>` runs it in a page. Report numbers (positions, gaps, radii, colors) against the design specs at the top of each CSS file.
- For screenshots, `task capture` grabs the real screen, but it also captures other windows on top, and it can't see covered areas. `drawSnapshot` (from a script) sees through other windows but misses popups, Mica and `backdrop-filter`. Say which one an image is.
- Before claiming that a change is invisible but correct, diff the pixels and show where they differ.
- When refactoring CSS or comments, prove that the rules didn't change: compare the rules without comments before and after (the same set, in the same order where specificity ties).

### Touching the user's live Firefox

- Prefer temporary tabs for experiments: mark them (`tab.setAttribute("claude-temp", …)`), give them unique URLs, and close them and restore the selected tab in a `finally`. Never interact with the user's own tabs; an earlier run found the user's about:config tab by its URL and put it into edit mode.
- Always undo pseudo-class locks (`InspectorUtils.addPseudoClassLock`), temporary user sheets (`nsIStyleSheetService`), opened sidebars, split views and tab-modal dialogs (`Services.prompt.asyncAlert(bc, Ci.nsIPrompt.MODAL_TYPE_TAB, …)`), and say so. Don't trigger window-modal or content `alert()` dialogs.
- **Never build a document by hand**, for example a windowless browser with `createAboutBlankDocumentViewer`: it crashed the whole browser (MOZ_RELEASE_ASSERT VerifyPartitionedPrincipalMatchesDocumentPrincipal).
- Don't change preferences, `profiles.ini` or `prefs.js` without asking. Edit `profiles.ini` and `prefs.js` only while Firefox is fully closed, and check that no firefox.exe is left.
- The user turns `devtools.debugger.prompt-connection` off by hand for this workflow; remind them to turn it back on when a session is over. `user.js` pins it to true, so a restart turns it back on, and after a restart in the middle of a session the user has to turn it off again.

### CSS conventions

- Each CSS file starts with TUNED FOR, DESIGN SPEC and WHEN A FIREFOX UPDATE BREAKS SOMETHING. Keep them current when the spec changes.
- Comment every rule with why it's there, in plain, complete sentences as the conventions' writing rules require: a `Firefox:` note naming the Firefox file and rule that it overrides, and `FRAGILE:` on anything that relies on measured values or on values that Firefox hard-codes.
- Override Firefox's variables (for example `--border-radius-large` or `--newtab-background-card`) rather than hard-coding values; spacing is on a 4px grid.
- Read Firefox's sources from the Browser Toolbox with `fetch("chrome://…")` or `fetch("resource://…")`. To search all of them, unzip `omni.ja` and `browser/omni.ja` from the install folder into a temporary folder, and delete it afterwards.

### Known limits

The headers of the CSS files give the details.

- From a user sheet, plain selectors reach into shadow DOM, but `::part()` and `:host()` don't, and selectors can't cross a shadow boundary. Custom properties and color-scheme are inherited inside, so set variables on the host.
- `light-dark()` resolves where it's used, and nova (Firefox's new design) switches some elements to the light scheme. Use `--custom-card-color`, which is registered with `@property`, to resolve a color on the host.
- A `backdrop-filter` nested inside a frosted element sees only that element.
- Composite variables resolved at `:root` (for example moz-button's `--button-border`) must be overridden whole.
- `@property` can't be inside `@-moz-document`.
