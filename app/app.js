(function () {
  'use strict';

  var rawLang = (navigator.language || navigator.userLanguage || 'en').toLowerCase();
  var langCode = rawLang.indexOf('pt') === 0 ? 'pt' : (rawLang.indexOf('es') === 0 ? 'es' : 'en');

  var STR_MAP = {
    pt: {
      scanning: 'Buscando controle...',
      ready: 'Pronto. Coloque o controle em modo de pareamento e clique em Buscar e Parear Controle.',
      noPaired: 'Nenhum controle pareado encontrado.',
      connect: 'Conectar',
      disconnect: 'Desconectar',
      unpair: 'Remover',
      connected: 'Conectado',
      disconnected: 'Desconectado',
      btOn: 'Bluetooth: ATIVO',
      btOff: 'Bluetooth: OFF',
      rcuActive: 'RCU: ATIVO',
      rcuPaused: 'RCU: PAUSADO',
      rcuNotInstalled: 'RCU: OFF',
      testerIdle: 'Pressione qualquer botão no controle conectado para testar a entrada.',
      testerNone: 'Desconectado',
      testerConnected: 'Conectado',
      noBridge: 'webOSServiceBridge não encontrado.',
      scanningMsg: 'Buscando controles Bluetooth por 15 segundos...',
      scanDone: 'Busca finalizada. Nenhum novo controle encontrado.',
      pairingMsg: 'Pareando automaticamente com ',
      connectingMsg: 'Conectando HID em ',
      rebootMsg: 'Reiniciando a TV em {s}s...'
    },
    es: {
      scanning: 'Buscando mando...',
      ready: 'Listo. Ponga el mando en modo de emparejamiento y pulse Buscar y Emparejar Mando.',
      noPaired: 'No se encontraron mandos emparejados.',
      connect: 'Conectar',
      disconnect: 'Desconectar',
      unpair: 'Eliminar',
      connected: 'Conectado',
      disconnected: 'Desconectado',
      btOn: 'Bluetooth: ACTIVO',
      btOff: 'Bluetooth: OFF',
      rcuActive: 'RCU: ACTIVO',
      rcuPaused: 'RCU: PAUSADO',
      rcuNotInstalled: 'RCU: OFF',
      testerIdle: 'Pulse cualquier botón del mando conectado para probar la entrada.',
      testerNone: 'Sin mando',
      testerConnected: 'Conectado',
      noBridge: 'webOSServiceBridge no encontrado.',
      scanningMsg: 'Buscando mandos Bluetooth durante 15 segundos...',
      scanDone: 'Búsqueda finalizada. No se encontró ningún mando nuevo.',
      pairingMsg: 'Emparejando automáticamente con ',
      connectingMsg: 'Conectando HID a ',
      rebootMsg: 'Reiniciando la TV en {s}s...'
    },
    en: {
      scanning: 'Scanning...',
      ready: 'Ready. Put your controller in pairing mode and press Scan & Pair Controller.',
      noPaired: 'No paired controllers found.',
      connect: 'Connect',
      disconnect: 'Disconnect',
      unpair: 'Remove',
      connected: 'Connected',
      disconnected: 'Disconnected',
      btOn: 'Bluetooth: ON',
      btOff: 'Bluetooth: OFF',
      rcuActive: 'RCU: ACTIVE',
      rcuPaused: 'RCU: PAUSED',
      rcuNotInstalled: 'RCU: OFF',
      testerIdle: 'Press any button on your connected gamepad to test input.',
      testerNone: 'No pad',
      testerConnected: 'Connected',
      noBridge: 'webOSServiceBridge not found.',
      scanningMsg: 'Scanning for Bluetooth controllers for 15 seconds...',
      scanDone: 'Scan finished. No new controller found.',
      pairingMsg: 'Auto-pairing with ',
      connectingMsg: 'Connecting HID to ',
      rebootMsg: 'Rebooting TV in {s}s...'
    }
  };
  var STR = STR_MAP[langCode] || STR_MAP.en;

  var APP_DIR = '/media/developer/apps/usr/palm/applications/org.webos.gamepadmanager';
  var isScanning = false;
  var scanTimer = null;
  var connectedBtGamepadName = '';
  var lastKeyTesterAt = 0;
  var rebootScheduled = false;

  function $(id) {
    return document.getElementById(id);
  }

  function setStatus(msg) {
    $('status-banner').textContent = msg;
  }

  function applyLocalization() {
    document.body.classList.remove('lang-pt', 'lang-es', 'lang-en');
    document.body.classList.add('lang-' + langCode);
    $('tester-name').textContent = STR.testerNone;
    $('tester-buttons').textContent = STR.testerIdle;
    setStatus(STR.ready);
  }

  function lunaCall(uri, params, onResult, subscribe) {
    var Bridge = window.webOSServiceBridge || window.PalmServiceBridge;
    if (typeof Bridge === 'undefined') {
      setStatus(STR.noBridge);
      return null;
    }
    var bridge = new Bridge();
    bridge.onservicecallback = function (raw) {
      var res = {};
      try {
        res = JSON.parse(raw);
      } catch (e) {
        res = { returnValue: false, errorText: 'Invalid JSON response' };
      }
      if (onResult) {
        onResult(res, bridge);
      }
      if (!subscribe) {
        try { bridge.cancel(); } catch (err) {}
      }
    };
    bridge.call(uri, JSON.stringify(params || {}));
    return bridge;
  }

  function rootExec(cmd, onResult) {
    lunaCall('luna://org.webosbrew.hbchannel.service/exec', { command: cmd }, onResult, false);
  }

  function isMagicRemote(dev) {
    var name = (dev && dev.name ? dev.name : '').toUpperCase();
    return name.indexOf('LGE MR') !== -1 || name.indexOf('MAGIC REMOTE') !== -1;
  }

  function isGamepadDevice(dev) {
    if (!dev) return false;
    var name = (dev.name || '').toLowerCase();
    if (/xbox|gamepad|controller|joystick|8bitdo|dualsense|dualshock|pro controller|joy-con|ipega|gamesir|logitech|stadia|luna|steelseries|razer|hori|powera|flydigi|wireless controller|nintendo|ps4|ps5|dual sense|mocute|terios|gulikit|easysmx/i.test(name)) {
      return true;
    }
    var cod = dev.classOfDevice || 0;
    if ((cod & 0x1F00) === 0x0500 && ((cod & 0x0C) === 0x08 || (cod & 0x0C) === 0x04)) {
      return true;
    }
    return false;
  }

  function checkAdapter() {
    lunaCall('luna://com.webos.service.bluetooth2/adapter/getStatus', {}, function (res) {
      var pill = $('bt-status-pill');
      var powered = !!(res && res.adapters && res.adapters[0] && res.adapters[0].powered);
      pill.textContent = powered ? STR.btOn : STR.btOff;
      pill.className = 'pill ' + (powered ? 'pill-ok' : 'pill-warn');
    }, false);
  }

  function checkRcuStatus() {
    var cmd = 'if [ ! -x /var/lib/webosbrew/bin/gamepad_rcu_bridge ]; then echo NOT_INSTALLED; ' +
      'elif [ -f /tmp/gamepad_rcu_disabled ]; then echo PAUSED; ' +
      'elif pidof gamepad_rcu_bridge >/dev/null 2>&1; then echo ACTIVE; ' +
      'else echo PAUSED; fi';
    rootExec(cmd, function (res) {
      var out = (res && res.stdoutString ? res.stdoutString : '').trim();
      var pill = $('rcu-status-pill');
      if (out === 'ACTIVE') {
        pill.textContent = STR.rcuActive;
        pill.className = 'pill pill-ok';
      } else if (out === 'PAUSED') {
        pill.textContent = STR.rcuPaused;
        pill.className = 'pill pill-warn';
      } else {
        pill.textContent = STR.rcuNotInstalled;
        pill.className = 'pill pill-muted';
      }
    });
  }

  function ensureBackgroundServices() {
    var cmd =
      'mkdir -p /var/lib/webosbrew/bin /var/lib/webosbrew/init.d && ' +
      'if [ ! -x /var/lib/webosbrew/bin/gamepad_rcu_bridge ] && [ -f ' + APP_DIR + '/bin/gamepad_rcu_bridge ]; then ' +
      '  cp ' + APP_DIR + '/bin/gamepad_rcu_bridge /var/lib/webosbrew/bin/gamepad_rcu_bridge && chmod +x /var/lib/webosbrew/bin/gamepad_rcu_bridge; ' +
      'fi && ' +
      'if [ ! -x /var/lib/webosbrew/init.d/04-gamepad-rcu-bridge ]; then ' +
      '  printf "#!/bin/sh\\nkillall gamepad_rcu_bridge 2>/dev/null\\n/var/lib/webosbrew/bin/gamepad_rcu_bridge >/tmp/gamepad_rcu_bridge.log 2>&1 &\\n" > /var/lib/webosbrew/init.d/04-gamepad-rcu-bridge && chmod +x /var/lib/webosbrew/init.d/04-gamepad-rcu-bridge; ' +
      'fi && ' +
      'pidof gamepad_rcu_bridge >/dev/null 2>&1 || /var/lib/webosbrew/init.d/04-gamepad-rcu-bridge; ' +
      'if [ ! -x /var/lib/webosbrew/init.d/03-gamepad-autoconnect ]; then ' +
      '  cat << "EOF" > /var/lib/webosbrew/init.d/03-gamepad-autoconnect\n' +
      '#!/bin/sh\n' +
      'PIDFILE=/tmp/gamepad_autoconnect.pid\n' +
      'if [ -f "$PIDFILE" ]; then OLD=$(cat "$PIDFILE" 2>/dev/null); [ -n "$OLD" ] && kill "$OLD" 2>/dev/null; fi\n' +
      '(\n' +
      '  echo $$ > "$PIDFILE"\n' +
      '  while true; do\n' +
      '    if [ -f /tmp/gamepad_idle_disconnected ]; then sleep 3; continue; fi\n' +
      '    if grep -qiE "xbox|gamepad|controller|8bitdo|dualsense|dualshock|pro controller" /sys/class/input/js*/device/name 2>/dev/null; then sleep 10; continue; fi\n' +
      '    ADAPTER=$(luna-send -n 1 luna://com.webos.service.bluetooth2/adapter/getStatus "{}" 2>/dev/null)\n' +
      '    if echo "$ADAPTER" | grep -qE \'"discovering":true|"pairing":true\'; then sleep 3; continue; fi\n' +
      '    DEVS=$(luna-send -n 1 luna://com.webos.service.bluetooth2/device/getStatus "{}" 2>/dev/null)\n' +
      '    ADDRS=$(echo "$DEVS" | tr "{" "\\n" | grep \'"paired":true\' | grep -iE "xbox|gamepad|controller|8bitdo|dualsense|dualshock|pro controller" | grep -v \'"connectedProfiles":\\["\' | sed -n \'s/.*"address":"\\([^"]*\\)".*/\\1/p\')\n' +
      '    for A in $ADDRS; do\n' +
      '      luna-send -n 1 luna://com.webos.service.bluetooth2/hid/connect "{\\"address\\":\\"$A\\"}" >/dev/null 2>&1 &\n' +
      '      LPID=$!; sleep 3; kill "$LPID" 2>/dev/null\n' +
      '    done\n' +
      '    sleep 3\n' +
      '  done\n' +
      ') >/tmp/gamepad_autoconnect.log 2>&1 &\n' +
      'EOF\n' +
      '  chmod +x /var/lib/webosbrew/init.d/03-gamepad-autoconnect && /var/lib/webosbrew/init.d/03-gamepad-autoconnect; ' +
      'fi';
    rootExec(cmd, function () {
      setTimeout(checkRcuStatus, 600);
    });
  }

  function connectHid(address, name) {
    setStatus(STR.connectingMsg + (name || address) + '...');
    lunaCall('luna://com.webos.service.bluetooth2/hid/connect', { address: address }, function (res) {
      if (res && res.returnValue) {
        setStatus((name || address) + ' - ' + STR.connected);
      } else {
        setStatus('HID Connect: ' + ((res && res.errorText) || 'failed'));
      }
      setTimeout(loadPairedDevices, 1200);
    }, false);
  }

  function disconnectHid(address, name) {
    lunaCall('luna://com.webos.service.bluetooth2/hid/disconnect', { address: address }, function () {
      setStatus((name || address) + ' - ' + STR.disconnected);
      setTimeout(loadPairedDevices, 1000);
    }, false);
  }

  function unpairDevice(address, name) {
    setStatus(STR.unpair + ': ' + (name || address) + '...');
    rootExec("pkill -f 'bluetooth2/hid/connect' 2>/dev/null; true", function () {});
    lunaCall('luna://com.webos.service.bluetooth2/hid/disconnect', { address: address }, function () {
      lunaCall('luna://com.webos.service.bluetooth2/adapter/unpair', { address: address }, function () {
        setStatus(STR.unpair + ': ' + (name || address));
        loadPairedDevices();
        setTimeout(loadPairedDevices, 800);
      }, false);
    }, false);
  }

  function showRebootPopupAndReboot() {
    if (rebootScheduled) return;
    rebootScheduled = true;
    /* Freeze RCU bridge immediately so it never interrupts the mandatory reboot */
    rootExec('touch /tmp/gamepad_rcu_disabled', function () {});

    var overlay = document.createElement('div');
    overlay.id = 'reboot-popup-overlay';
    overlay.style.cssText =
      'position:fixed;top:0;left:0;width:1920px;height:1080px;background:rgba(4,6,12,0.88);' +
      'display:flex;align-items:center;justify-content:center;z-index:99999;';

    var popupImg = 'reboot_popup_' + langCode + '.jpg?v=8';
    var pillTopMap = { pt: '72.5%', en: '71.8%', es: '72.6%' };
    var pillTop = pillTopMap[langCode] || '72.3%';

    var box = document.createElement('div');
    box.style.cssText =
      'position:relative;width:1360px;height:765px;border-radius:22px;overflow:hidden;' +
      'background:#0d1018 url("' + popupImg + '") center/100% 100% no-repeat;' +
      'border:3px solid #f59e0b;box-shadow:0 0 55px rgba(245,158,11,0.45),0 0 28px rgba(200,16,46,0.55);';

    var countEl = document.createElement('div');
    countEl.style.cssText =
      'position:absolute;left:50%;top:' + pillTop + ';transform:translate(-50%,-50%);' +
      'font-size:32px;font-weight:900;color:#fbbf24;letter-spacing:1px;' +
      'text-shadow:0 0 18px rgba(245,158,11,0.75),0 2px 6px rgba(0,0,0,0.95);' +
      'white-space:nowrap;';

    box.appendChild(countEl);
    overlay.appendChild(box);
    document.body.appendChild(overlay);

    var secs = 12;
    function updateText() {
      countEl.textContent = STR.rebootMsg.replace('{s}', String(secs));
    }
    updateText();

    var iv = setInterval(function () {
      secs--;
      if (secs > 0) {
        updateText();
      } else {
        clearInterval(iv);
        countEl.textContent = STR.rebootMsg.replace('{s}', '0');
        rootExec('sync; reboot', function () {});
      }
    }, 1000);
  }

  function pairAndConnect(address, name) {
    setStatus(STR.pairingMsg + (name || address) + '...');
    lunaCall('luna://com.webos.service.bluetooth2/adapter/cancelDiscovery', {}, function () {
      var done = false;
      function onPairedSuccess() {
        if (done) return;
        done = true;
        loadPairedDevices();
        showRebootPopupAndReboot();
      }
      lunaCall('luna://com.webos.service.bluetooth2/adapter/pair', { address: address, subscribe: true }, function (res, bridge) {
        if (res && (res.request === 'endPairing' || res.paired === true || res.state === 'paired')) {
          try { bridge.cancel(); } catch (e) {}
          if (res.returnValue === false) {
            setStatus('Pair error: ' + (res.errorText || 'failed'));
          } else {
            onPairedSuccess();
          }
        } else if (res && res.returnValue === false) {
          try { bridge.cancel(); } catch (e) {}
          if (res.errorText && res.errorText.toLowerCase().indexOf('already') !== -1) {
            onPairedSuccess();
          } else {
            setStatus('Pair error: ' + (res.errorText || 'unknown'));
          }
        }
      }, true);
    }, false);
  }

  function renderPaired(devices) {
    devices = (devices || []).filter(function (d) { return !isMagicRemote(d) && isGamepadDevice(d); });
    connectedBtGamepadName = '';
    for (var c = 0; c < devices.length; c++) {
      var cd = devices[c];
      if (cd.connected || (cd.connectedProfiles && cd.connectedProfiles.length > 0)) {
        connectedBtGamepadName = cd.name || cd.address || 'Gamepad';
        break;
      }
    }
    var container = $('paired-list');
    container.innerHTML = '';
    $('paired-count').textContent = String(devices.length);

    if (!devices.length) {
      container.innerHTML = '<div class="empty-state">' + STR.noPaired + '</div>';
      return;
    }

    for (var i = 0; i < devices.length; i++) {
      (function (dev) {
        var card = document.createElement('div');
        card.className = 'device-card';

        var info = document.createElement('div');
        info.className = 'device-info';

        var nameEl = document.createElement('div');
        nameEl.className = 'device-name';
        nameEl.textContent = dev.name || dev.address;

        var isConnected = !!(dev.connected || (dev.connectedProfiles && dev.connectedProfiles.length > 0));
        var metaEl = document.createElement('div');
        metaEl.className = 'device-meta' + (isConnected ? ' is-connected' : '');
        metaEl.textContent = dev.address + '  •  ' + (isConnected ? STR.connected : STR.disconnected);

        info.appendChild(nameEl);
        info.appendChild(metaEl);

        var actions = document.createElement('div');
        actions.className = 'device-actions';

        var btnConn = document.createElement('button');
        btnConn.className = 'btn ' + (isConnected ? '' : 'btn-primary') + ' focusable';
        btnConn.textContent = isConnected ? STR.disconnect : STR.connect;
        btnConn.onclick = function () {
          if (isConnected) {
            disconnectHid(dev.address, dev.name);
          } else {
            connectHid(dev.address, dev.name);
          }
        };

        var btnUnpair = document.createElement('button');
        btnUnpair.className = 'btn btn-danger focusable';
        btnUnpair.textContent = STR.unpair;
        btnUnpair.onclick = function () {
          unpairDevice(dev.address, dev.name);
        };

        actions.appendChild(btnConn);
        actions.appendChild(btnUnpair);

        card.appendChild(info);
        card.appendChild(actions);
        container.appendChild(card);
      })(devices[i]);
    }
  }

  function loadPairedDevices() {
    lunaCall('luna://com.webos.service.bluetooth2/device/getStatus', {}, function (res) {
      var list = (res && res.devices) ? res.devices : [];
      var paired = [];
      for (var i = 0; i < list.length; i++) {
        if (list[i] && list[i].paired !== false) {
          paired.push(list[i]);
        }
      }
      renderPaired(paired);
    }, false);
  }

  function startScan() {
    if (isScanning) {
      return;
    }
    isScanning = true;
    var btn = $('btn-scan');
    btn.classList.add('scanning');
    btn.textContent = STR.scanning;
    setStatus(STR.scanningMsg);

    lunaCall('luna://com.webos.service.bluetooth2/adapter/startDiscovery', {}, function () {}, false);

    var autoPaired = false;
    var poll = setInterval(function () {
      lunaCall('luna://com.webos.service.bluetooth2/device/getStatus', {}, function (res) {
        var list = (res && res.devices) ? res.devices : [];
        var foundGamepad = null;
        for (var i = 0; i < list.length; i++) {
          var d = list[i];
          if (!d.paired && !isMagicRemote(d) && d.address && isGamepadDevice(d)) {
            foundGamepad = d;
            break;
          }
        }
        if (foundGamepad && !autoPaired) {
          autoPaired = true;
          clearInterval(poll);
          clearTimeout(scanTimer);
          isScanning = false;
          btn.classList.remove('scanning');
          btn.textContent = '';
          pairAndConnect(foundGamepad.address, foundGamepad.name);
        }
      }, false);
    }, 1500);

    scanTimer = setTimeout(function () {
      clearInterval(poll);
      lunaCall('luna://com.webos.service.bluetooth2/adapter/cancelDiscovery', {}, function () {}, false);
      isScanning = false;
      btn.classList.remove('scanning');
      btn.textContent = '';
      setStatus(STR.scanDone);
    }, 15000);
  }

  function pollGamepadTester() {
    if (navigator.getGamepads) {
      var pads = navigator.getGamepads();
      var active = null;
      for (var i = 0; i < pads.length; i++) {
        if (pads[i]) {
          active = pads[i];
          break;
        }
      }
      if (active) {
        $('tester-name').textContent = STR.testerConnected;
        $('tester-name').style.color = '#4ade80';
        var pressed = [];
        for (var b = 0; b < active.buttons.length; b++) {
          if (active.buttons[b] && active.buttons[b].pressed) {
            pressed.push('B' + b);
          }
        }
        var axes = [];
        for (var a = 0; a < active.axes.length; a++) {
          if (Math.abs(active.axes[a]) > 0.25) {
            axes.push('A' + a + ':' + active.axes[a].toFixed(2));
          }
        }
        if (pressed.length || axes.length) {
          $('tester-buttons').textContent = 'Buttons: ' + (pressed.join(', ') || '-') + '   |   Axes: ' + (axes.join(', ') || '-');
        } else if (Date.now() - lastKeyTesterAt > 1500) {
          $('tester-buttons').textContent = STR.testerIdle;
        }
      } else if (connectedBtGamepadName) {
        $('tester-name').textContent = STR.testerConnected;
        $('tester-name').style.color = '#4ade80';
        if (Date.now() - lastKeyTesterAt > 1500) {
          $('tester-buttons').textContent = STR.testerIdle;
        }
      } else {
        $('tester-name').textContent = STR.testerNone;
        $('tester-name').style.color = '#fb7185';
      }
    }
    window.requestAnimationFrame(pollGamepadTester);
  }

  function returnToEmuStation() {
    try {
      if (window.PalmServiceBridge) {
        var b = new window.PalmServiceBridge();
        b.call('luna://com.webos.applicationManager/launch', JSON.stringify({ id: 'org.webos.emustation' }));
        return;
      }
    } catch (e) {}
    try {
      var x = new XMLHttpRequest();
      x.open('POST', 'http://127.0.0.1:18420/api/launch-app', true);
      x.setRequestHeader('Content-Type', 'application/json');
      x.send(JSON.stringify({ id: 'org.webos.emustation' }));
    } catch (e) {}
  }

  function setupKeyboardNav() {
    document.addEventListener('keydown', function (e) {
      if (connectedBtGamepadName) {
        lastKeyTesterAt = Date.now();
        var keyLabel = e.key && e.key !== 'Unidentified' ? e.key : ('KeyCode ' + e.keyCode);
        $('tester-buttons').textContent = (langCode === 'pt' ? 'Entrada recebida: ' : (langCode === 'es' ? 'Entrada recibida: ' : 'Input received: ')) + '[' + keyLabel + '] (code ' + e.keyCode + ')';
      }
      if (e.keyCode === 461 || e.keyCode === 27 || e.keyCode === 8) {
        e.preventDefault();
        returnToEmuStation();
        return;
      }
      var focusables = Array.prototype.slice.call(document.querySelectorAll('.focusable'));
      if (!focusables.length) {
        return;
      }
      var idx = focusables.indexOf(document.activeElement);
      if (e.keyCode === 39 || e.keyCode === 40) {
        e.preventDefault();
        focusables[(idx + 1) % focusables.length].focus();
      } else if (e.keyCode === 37 || e.keyCode === 38) {
        e.preventDefault();
        focusables[(idx - 1 + focusables.length) % focusables.length].focus();
      }
    });
  }

  window.addEventListener('load', function () {
    applyLocalization();
    setupKeyboardNav();
    $('btn-scan').onclick = startScan;

    checkAdapter();
    checkRcuStatus();
    ensureBackgroundServices();
    loadPairedDevices();
    pollGamepadTester();
    $('btn-scan').focus();
  });
})();
