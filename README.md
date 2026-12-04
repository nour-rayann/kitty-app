<p align="center"><img src="build/icon.png" width="140" alt="Kitty app icon"></p>

<h1 align="center">Kitty</h1>
<p align="center">A tiny fluffy black kitten who lives on your desktop and keeps you company while you study or work.</p>

<p align="center"><img src="docs/screenshot.png" width="760" alt="Kitty reading a book next to her desk card with a running focus timer"></p>

## Why Kitty
- I needed to procrastinate doing my tasks by adding a task of creating a cute pet on my screen that will help me focus (I will not be admitting that sometimes I do play with her and not get anything done).
- She's a cute black kitten (white is too over-used) that I created based on a plush toy I saw a few months ago and couldn't get over it.
- I live with roommates who are anti-cats :(

## What she does

- **Lives on your screen.** Kitty walks around on top of your windows, sits, grooms herself, naps, and plays with a ball of yarn. Clicks pass straight through to your apps unless you click Kitty or her desk card.
- **Focus timer.** Start it and Kitty walks over and studies with you, wearing her glasses and reading a book, or types on a tiny laptop when you pick "Working". Stop & save adds the time to your stats.
- **Pomodoro, optional.** Focus rounds with short and long breaks. You can set every length. At the end of each round she meows, a chime plays, you get a notification, and she plays with her yarn during your break.
- **Study stats.** Today's total, a daily goal bar, your streak, a 7-day chart, and the time spent on each task.
- **To-do list.** On its own tab. Add, edit (double-click), tick off (she dances!), delete with undo, and press ▶ to start the timer on a task.
- **Pet her.** Move your mouse back and forth over her and she meows.
- **Mimics you, and learns (optional).** She types when you're working, reads when you're studying, scrolls a phone when you're browsing, watches videos with you, yawns when you're idle, and has the occasional stressed meltdown. A small on-device ML model (an ensemble with conformal prediction) guesses what you're doing. When it's unsure, she asks you, and she learns from your answers. See [how Mimic me learns](docs/how-mimic-learns.md).

## Download

Go to the [Releases](../../releases) page and download the file for your computer:

| System  | File |
|---------|------|
| Windows | `Kitty-Setup-x.y.z.exe` (installer) or `Kitty-x.y.z-portable.exe` (no install) |
| macOS   | `Kitty-x.y.z.dmg` |
| Linux   | `Kitty-x.y.z.AppImage` |

The builds aren't code-signed, so the first time you open her:
- **Windows:** if SmartScreen says "Windows protected your PC", click **More info → Run anyway**.
- **macOS:** right-click the app and choose **Open**, then **Open** again.

## Using Kitty

- **Click Kitty** to open her desk card, or to get a word of encouragement.
- **Drag Kitty** anywhere. **Drag the card** by its title. Press **–** to shrink the card to a small bar.
- **Right-click Kitty**, or use her icon in the system tray / menu bar, for everything else: start or pause the timer, show or hide the card, Follow me, play, dance, nap, mute sounds, Mimic me, **Teach Kitty**, try a pose, **Start Kitty when I log in**, and **Quit Kitty**.

## Privacy

Everything stays on your computer. Your tasks, timer and stats are saved in a file in the app's data folder (`kitty-data.json`). Nothing is uploaded anywhere.

"Mimic me" runs a small background script, PowerShell on Windows or a shell script on macOS. Once a second it checks how long ago you last pressed a key or moved the mouse, and which app is in front. It never sees what you type. The learning model saves only scrambled numbers made from window titles (never the titles themselves) together with your answers, and nothing is sent anywhere. You can turn it off any time from Kitty's menu (**Mimic me**). On Linux, mimicking isn't available yet.

## Build it yourself

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
npm install
npm start          # run Kitty
npm run dist       # make an installer for your system (output goes to dist/)
```

### Publishing a release on GitHub

The workflow in `.github/workflows/release.yml` builds Windows, macOS and Linux versions for you:

1. Push this project to a GitHub repository.
2. Update `"version"` in `package.json`, for example to `1.0.1`.
3. Create and push a matching tag:
   ```bash
   git tag v1.0.1
   git push origin v1.0.1
   ```
4. Wait for the **Actions** tab to finish (about 10 minutes). A **draft release** with all the installers appears on the Releases page. Check it over, then press **Publish**.

## How it's made

- `main.js`: the Electron main process. It creates a see-through, always-on-top window that covers the screen and lets clicks pass through, and it handles the tray menu, notifications, saving data and the optional activity helper.
- `preload.js` and `renderer/host-shim.js`: the bridge between the window and the main process.
- `renderer/index.html`: Kitty herself (an SVG drawing with CSS animations), the desk card, the timer and the to-do list.
- `activity.js`: the activity-helper scripts used by "Mimic me".

## License

MIT. See [LICENSE](LICENSE). The Nunito font is under the SIL Open Font License (`renderer/fonts/OFL-LICENSE.txt`).
