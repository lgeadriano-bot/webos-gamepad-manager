# Bluetooth Gamepad Manager for LG webOS (`org.webos.gamepadmanager`)

Pair Bluetooth LE / Classic gamepads (Xbox Series X/S, DualSense, 8BitDo, etc.) on rooted LG webOS TVs, auto-reconnect them on boot, and optionally use your gamepad as a TV remote control (with automatic pause while RetroArch is running).

---

## Features (EN)

- **Native BLE & Classic Pairing:** Uses `luna://com.webos.service.bluetooth2` (`adapter/pair` with subscription + `hid/connect`) so modern BLE controllers like Xbox Series X/S pair reliably.
- **Magic Remote Protection:** Automatically detects and protects `LGE MR` / Magic Remote devices from accidental unpairing or disconnection.
- **Gamepad-as-TV-Remote Mode (`gamepad_rcu_bridge`):** Bundled ARM daemon that injects gamepad inputs into `LGE RCU` so you can navigate webOS menus and launchers:
  - **D-Pad / Left Stick:** Navigate (Up/Down/Left/Right)
  - **A:** OK / Enter
  - **B:** Back
  - **LB / RB:** Volume Down / Volume Up
  - **LT / RT:** Channel Down / Channel Up
  - **Guide / Select:** Home (launches `org.webos.smartlauncher` if installed, otherwise `com.webos.app.home`)
  - **Auto-Pause in RetroArch:** Automatically suspends remote injection whenever `retroarch` is running.
- **Boot Auto-Connect Daemon:** One-click installation of `/var/lib/webosbrew/init.d/03-gamepad-autoconnect`.
- **Live HTML5 Gamepad Tester** & **Automatic EN / PT-BR UI**.

---

## Recursos (PT-BR)

- **Pareamento BLE e Clássico Nativo:** Utiliza `luna://com.webos.service.bluetooth2` para parear controles modernos (Xbox Series X/S, DualSense, 8BitDo, etc.) diretamente na TV LG webOS.
- **Proteção do Magic Remote:** Impede desconexão ou remoção acidental do controle original `LGE MR`.
- **Modo Controle Remoto (`gamepad_rcu_bridge`):** Daemon ARM embutido que permite controlar os menus e launchers da TV usando o gamepad (pausa automaticamente ao abrir o RetroArch).
- **Auto-Conexão no Boot:** Instala o serviço `03-gamepad-autoconnect` com um clique.
- **Testador de Gamepad ao vivo** e interface automática em **Português / Inglês**.

---

## Building from Source

1. **Compile `gamepad_rcu_bridge` (ARM Linux):**
   ```bash
   zig cc -target arm-linux-gnueabi -O2 -s src/gamepad_rcu_bridge.c -o app/bin/gamepad_rcu_bridge
   ```
2. **Package the `.ipk`:**
   ```bash
   ares-package app -o dist/
   ```

---

## Publishing to the Official webOS Homebrew Store

1. Create a public GitHub repository named **`webos-gamepad-manager`** under your GitHub account.
2. Push the contents of this folder (`app/`, `src/`, `LICENSE`, `README.md`) to the `main` branch.
3. Create a GitHub Release tagged **`v1.0.0`** and upload `dist/org.webos.gamepadmanager_1.0.0_all.ipk` as a release asset.
4. Edit `dist/manifest.json` and replace `<YOUR_GITHUB_USER>` with your actual GitHub username.
5. Fork **`webosbrew/webos-homebrew-repo`**, add `apps/org.webos.gamepadmanager.json` with the contents of `dist/manifest.json` (or follow the repo's `apps/` submission template), and open a **Pull Request**.
