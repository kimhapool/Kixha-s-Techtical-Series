# Kixha's Techtical Series · Keyboard

The first module in Kixha's Windows hardware suite. Version 1.8.0 opens a desktop with Keyboard, [Mouse](../Mouse/), [Graphics](../Graphics/) and [Audio](../Audio/) launchers.

- [Kixha-Techtical-Series-1.8.0.msi](./Kixha-Techtical-Series-1.8.0.msi) installs the 64-bit app for the current Windows user. Requires Windows 10/11 and Microsoft Edge WebView2 Runtime.
- [source/](./source/) includes C# and local UI sources, a Korean guide and the WiX build script.
- [update.json](./update.json) contains the signed release manifest. The application checks at launch and every four hours, verifies the ECDSA signature and SHA-256 digest, and starts the staged Windows Installer update on exit. The MSI does not carry an Authenticode publisher signature.

## New in 1.8.0

**홈** samples CPU, physical RAM and the busiest available GPU engine once per second. Sampling stops when the window is minimized or you leave Home. A dash marks missing data.

**기록** lists desktop programs from the machine and current user's uninstall registrations, plus current-user Windows packages with app entries. Search by name or publisher, sort by name and refresh before exporting. **전체 TXT 저장** writes all listed entries, versions, publishers, types and the scan time to a local UTF-8 text file. Portable tools and another user's private installations can be absent. The app list stays local.

## New in 1.7.0

The Graphics module adds display controls, diagnostics and Prism Stack. Management screens explain each setting on hover and keyboard focus. The double-click hint explains the maximum interval and the default of 500 ms. Build from the entire repository so the shared host can load all three sibling modules.

## Keyboard game

**Keyboard → 미니게임 → 한강 스프린트** opens a boat race. Each keyboard stands on two deck supports and leans against the inner wall, driving the oars from inside the boat. Alternate F and J, steer with A/D or the left and right arrows, and cross the gold gates for a speed boost. Choose 300 m at sunset, 600 m in daylight or 1 km at night. The course is a fictional gorge with stone arches, steep banks and trees.

The new WebGL2 renderer combines Gerstner displacement with two scrolling normal samples, procedural noise and foam. It reflects the scene across the river plane, shades the wave crests with a forward scattering approximation, and uses filtered shadows, spray particles and volumetric light. Depth-based motion blur and three color grades run before the HUD. Reduced motion disables the waves, particles and blur. On machines without WebGL2 the previous 2D course runs with the same controls. The [resource notes](./source/README.md) include the HDR panoramas and rock textures.

Alternating keystrokes drive both oars. The stroke rate and water resistance determine the speed, with no fixed speed cap. Steering and held-key repeats do not add strokes.

The game runs a fixed-step hull model at 120 Hz. Four buoyancy samples, blade immersion, water resistance, steering and contact impulses drive motion. Times and speeds are game values. Run `node checks/hull.cjs` and `node checks/swell.cjs` from `source` to test the physics.

![Han River Sprint](./source/docs/river.jpg)

[Through the arch](./source/docs/race-bridge.jpg) · [Daylight](./source/docs/river-600.jpg) · [Moonlight](./source/docs/river-1km.jpg)

Click anywhere on the keyboard in 관리 to open 전체 키 입력. Input tests keep running when the window loses focus. On return, previous results remain and no resume action is required. Input from other apps is not collected.

## Desktop and keyboard

The new desktop places the PC above a floating dock of original device illustrations. The management view now shows the detected keyboard's name and two-language key legends. Search the 28 tests by name or open the live layout preview to start a full keyboard check.

![Desktop](./source/docs/home.jpg)

The launch logo and title settle into the desktop. The dock, tab indicator, keycaps, panels and results now respond to navigation and input. Replay the opening in Settings or turn off motion there. The Windows reduced-motion preference is respected.

An attached external keyboard takes priority. Disconnect it to return to the built-in laptop layout. Choose among multiple external keyboards under **관리**. If detection is inaccurate, select a layout once for that device. This affects the visual keyboard only.

![Launch](./source/docs/splash.jpg)

## Install and try it

1. Download and run the MSI. Launch **Kixha's Techtical Series** from Start and open **Keyboard**.
2. Open **관리** for keyboard settings and local profiles. Changes to Windows affect the active user across apps. Review the changes before applying them. The three lock keys switch immediately.
3. In **테스트**, choose a diagnostic or practice mode. Use the reset button to start over. Timed tests continue to count elapsed time when switching windows. Results are available from the history button. Turn off local result storage in settings if preferred.

![Keyboard management](./source/docs/manage.jpg)

![Keyboard tests](./source/docs/tests.jpg)

## Checks and limits

The app has 29 Windows settings and 28 test modes. Automated input exercises cover the test screens, profile validation and a repeat-speed change and restore. Keyboard firmware, input methods and OS shortcuts can intercept events. Timings represent events delivered to the app. They cannot establish switch latency or USB polling rate. The 13 visual layouts are estimates based on device metadata and model names. Receiver sharing and nonstandard keyboards can affect detection. External connect and disconnect scenarios were simulated. The built-in OMEN 16-ap1 keyboard was checked on hardware.

PC model and vendor come from Windows. Desktop art uses representative CPU and discrete GPU photos. Laptop support includes the HyperX OMEN 16-ap1 family. When no bundled or custom laptop photo is available, the model name is used to request an exact title match on Wikimedia Commons. Availability varies. Use settings to set a custom photo. See the [Korean guide](./source/README.md) for limitations, attribution and build details.
