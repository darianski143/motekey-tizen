<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/motekey-tizen-logo-dark.svg">
    <img src="assets/motekey-tizen-logo.svg" alt="motekey for Tizen" width="420">
  </picture>
</p>

<p align="center"><b>Hotkeys for your Samsung TV remote</b><br>Tired of a button you never use? Make it open the app you want.</p>

<p align="center">
  <a href="#install"><b>Install</b></a> ·
  <a href="#works-with">Works with</a> ·
  <a href="#good-to-know">Good to know</a> ·
  <a href="#privacy">Privacy</a>
</p>

<p align="center"><img src="assets/screens/home.png" alt="motekey on a Samsung TV: four app buttons, laid out as on the remote. The Netflix button opens Stremio" width="800"></p>

Your Samsung remote has buttons for Netflix, Prime Video, Disney+ and SWEET.TV. motekey changes what they open. Press Disney+, get Stremio. Press SWEET.TV, get Spotify. No root needed.

This is the Samsung version of [motekey](https://github.com/razandtim/motekey), made and maintained by Darian ([@darianski143](https://github.com/darianski143)). Have a TCL or another Android TV? Use the [original motekey](https://github.com/razandtim/motekey).

> [!WARNING]
> **Experimental**, and tested on one TV only, a 2024 Q60D. You have to sign it for your own TV, which takes a computer and a free Samsung account. There is no ready-to-install download.

## What it does

- **Four buttons, your apps.** Choose any app installed on the TV for each app button, or leave the button as it was.
- **Works while other apps are open**, and after normal standby.
- **Shows your own remote.** It lights up as you press.
- **Easy to undo.** Choose "TV default" and the button does what it always did.

| | |
|:---:|:---:|
| <img src="assets/screens/choose-app.png" alt="The list of installed apps for the Netflix button"><br>**Choose any app on your TV** | <img src="assets/screens/zoom.png" alt="The Zoom design: the four app buttons, up close on the drawn remote"><br>**Zoom: your buttons, up close** |

<sub>Sample apps. On your TV you see the apps you have.</sub>

## Good to know

- **You see the old app for a moment**, usually 0.4 to 2 seconds. Once in our tests it took 5. Tizen does not let an app catch these buttons, so motekey notices that the button's app has opened and opens yours over it.
- **It also happens from Samsung's menu.** motekey cannot tell the button from the menu, so use it for apps you do not watch.
- **The button's own app must be installed.** Without it, the button only opens the store. You do not have to sign in to it.
- **After you unplug the TV, open motekey once.** With a free Samsung certificate, the TV does not start the service by itself.
- **Not every button lights up on the drawn remote.** The TV does not tell apps about 123, Home, power or the app buttons.

## Works with

| TV | Status |
|---|---|
| **Q60D** (QE50Q60DAUXXH, 2024, Tizen 9) | The only tested TV. Disney+ and SWEET.TV work with this version. Netflix worked with an earlier test version. Prime Video not tried yet |
| **QN90D** (QE55QN90DATXXH, 2024) | Not installed yet. It reports Netflix correctly, which motekey depends on |
| Others | Unknown. It needs Tizen 7.0 or newer, because of the screen's code |

<details>
<summary><b>My remote has other app buttons</b></summary>
<br><dl><dd>

Add them to `BUTTONS` in [`app/native.js`](app/native.js), and the remote to `REMOTES` in [`app/screen.js`](app/screen.js).

</dd></dl>
</details>

## Install

You need a Windows PC on the same network as the TV, and a free Samsung account. Allow 30 to 45 minutes the first time.

1. Install Samsung's Tizen tools on the PC.
2. Turn on Developer Mode on the TV and connect to it.
3. Make a free certificate for your TV.
4. Run [`install.ps1`](install.ps1). motekey opens on the TV with a short tutorial.

**[Follow the full guide](docs/install.md)**, with every step explained.

### Update

There is no update check, because a package is signed for one TV. Download the new source and run `install.ps1` again, with the same certificate. Your choices stay.

### Remove

Uninstall it like any other app. Your buttons go back to what they did before.

## If something does not work

| You see | What to do |
|---|---|
| **The TV does not connect** | Check the PC's address in Developer Mode. It must be changed when the PC gets a new one. A VPN or firewall can also block it. |
| **Install error 1010** | The certificate does not list this TV. Make it again with the TV connected. |
| **Not installed**, under a button | Install that button's app from Apps. |
| **The buttons stopped working** | Open motekey once. This is needed after the TV was unplugged. |
| **motekey is gone after a TV update** | Turn on Developer Mode and install it again. |

## Privacy

- motekey never goes online. Its service only talks to the TV itself.
- It asks the TV which apps are installed, and whether the app of a button is on screen.
- While motekey is open, it sees the remote keys you press and when the volume changes, to light up the drawn remote. It does not save them.
- Your choices are saved on the TV.

## How it works

- [`app/service/buttons.js`](app/service/buttons.js) runs in the background. About three times a second it asks the TV's own API, on port 8001, whether a button's app is on screen. If it just appeared, it opens your app, and tries again up to three times if the old one stays.
- [`app/screen.js`](app/screen.js) is motekey's screen, with the Samsung remote added.
- [`app/native.js`](app/native.js) connects the screen to the TV: it lists the apps, keeps your choices and gives them to the service. On Android this part is Java.

<details>
<summary><b>For developers</b></summary>
<br><dl><dd>

Apps have two ids. On a Q60D, asking about Disney+ by its Tizen id always says "not visible", so motekey asks by store number first.

To see the screen with sample apps, open `app/index.html` in a browser. To test the service with a pretend TV, use Node.js 18 or newer:

```
node tests/service.test.js
```

The screen is a copy of version `8791c67` of [motekey's `screen/`](https://github.com/razandtim/motekey/tree/8791c67/screen), changed for Tizen since December 2026. Changes made there do not arrive here by themselves. Before you change how anything looks, read the [style rules](docs/style.md).

</dd></dl>
</details>

## License

- motekey, its name and its screen: Copyright (C) 2026 [Razvan Andrei Timofte](https://github.com/razandtim)
- The Tizen version: Copyright (C) 2026 Darian ([@darianski143](https://github.com/darianski143))

motekey for Tizen is free software under the [GNU General Public License v3.0](LICENSE). You may use, change and share it. If you share a changed version, share its code under the same license. It comes with no warranty.

The [Outfit](https://github.com/Outfitio/Outfit-Fonts) font has its own license, the [SIL Open Font License](app/Outfit-OFL.txt).

## Credits

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/dev-interactive.svg">
    <img src="assets/dev-interactive-light.svg" alt="dev / interactive" width="340" align="middle">
  </picture>
  &nbsp;&nbsp;&nbsp;&nbsp;
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/darian.svg">
    <img src="assets/darian-light.svg" alt="Darian's logo" width="76" align="middle">
  </picture>
</p>

<p align="center">Original motekey by <a href="https://github.com/razandtim">Razvan Andrei Timofte</a><br>Tizen version by <a href="https://github.com/darianski143">Darian</a></p>

<p align="center"><sub><i>motekey is an independent project, not affiliated with Samsung or any other brand mentioned here. App names and icons belong to their owners.</i></sub></p>
