# Kixha's Techtical Series · Mouse

Open **Mouse** on the desktop in version 1.8.0. The same Windows x64 installation includes Keyboard, [Graphics](../Graphics/) and [Audio](../Audio/).

- [Download the Windows MSI](https://github.com/kimhapool/Kixha-s-Techtical-Series/raw/refs/heads/main/Keyboard/Kixha-Techtical-Series-1.8.0.msi) for Windows 10/11 with WebView2 Runtime.
- [Source and Korean guide](./source/) cover the settings, test conditions and build. The [shared host](../Keyboard/source/) loads all four modules.
- [Update manifest](../Keyboard/update.json) includes the ECDSA signature and MSI digest for the app updater. The MSI has no Authenticode publisher signature.

## 관리

Hover over each setting to see what changes. Review 21 Windows settings, save local profiles, and apply changes to the current Windows account. The app looks up a product photo for recognized devices. Click the mouse image to open the continuous button monitor. Settings apply across pointing devices.

![Management](./source/docs/mouse.jpg)

## 테스트

Check buttons, click intervals, wheel events, paths and targeting. The rate estimate uses relative motion reports seen by Windows. DPI depends on the physical distance you measure. Firmware settings remain under device vendor control.

![Tests](./source/docs/mTests.jpg)

## 미니게임

The Three.js renderer uses a perspective camera, real-time lights and shadows, moving debris and dual weapon mounts. Without WebGL 2 the Canvas version remains playable. Defend the station in **오비탈 브레이크**. Aim with the pointer, use the primary button to fire and the secondary button for a shockwave. Survive three 12-second sectors. Press Esc to pause.

![Orbital Break](./source/docs/orbit-ready.jpg)

![In play](./source/docs/orbit-sector3.jpg)
