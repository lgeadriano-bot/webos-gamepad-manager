(function () {
  'use strict';

  var isPt = (navigator.language || '').toLowerCase().indexOf('pt') === 0;

  var STR = isPt ? {
    title: 'Gerenciador de Controles Bluetooth',
    subtitle: 'Pareie controles BLE/Classic e use-os como controle remoto na TV webOS (root)',
    scan: 'Buscar Controles',
    scanning: 'Buscando...',
    refresh: 'Atualizar Lista',
    rcuToggle: 'Instalar / Alternar Modo Controle Remoto',
    autoconnect: 'Instalar Auto-Conexao no Boot',
    pairedTitle: 'Dispositivos Pareados',
    foundTitle: 'Dispositivos Encontrados',
    testerTitle: 'Testador de Gamepad & Mapeamento Remoto',
    ready: 'Pronto. Coloque o controle em modo de pareamento e clique em Buscar Controles.',
    noPaired: 'Nenhum dispositivo pareado encontrado.',
    noFound: 'Clique em "Buscar Controles" para procurar controles Bluetooth.',
    connect: 'Conectar',
    disconnect: 'Desconectar',
    unpair: 'Remover',
    pair: 'Parear & Conectar',
    connected: 'Conectado',
    disconnected: 'Desconectado',
    protectedMr: 'Magic Remote (Protegido)',
    btOn: 'Bluetooth: Ligado',
    btOff: 'Bluetooth: Desligado',
    rcuActive: 'Modo Remoto: Ativo',
    rcuPaused: 'Modo Remoto: Pausado',
    rcuNotInstalled: 'Modo Remoto: Nao Instalado',
    testerIdle: 'Pressione qualquer botao no controle conectado para testar.',
    testerNone: 'Nenhum gamepad detectado',
    mapping: 'Atalhos: D-Pad/Analógico = Navegar | A = OK | B = Voltar | LB/RB = Vol -/+ | LT/RT = Canal -/+ | Menu/Select = Configurações | L3 = RetroArch | Guide = Home | Segurar Guide (3s) = Desligar TV | Inatividade: 2 min',
    noBridge: 'webOSServiceBridge nao encontrado. Execute este app em uma TV LG webOS.',
    scanningMsg: 'Buscando controles Bluetooth por 15 segundos...',
    scanDone: 'Busca finalizada.',
    pairingMsg: 'Pareando com ',
    connectingMsg: 'Conectando HID em ',
    rcuInstalled: 'Modo Controle Remoto instalado e ativado!',
    rcuToggledOn: 'Modo Controle Remoto ativado.',
    rcuToggledOff: 'Modo Controle Remoto pausado.',
    autoInstalled: 'Servico de auto-conexao no boot instalado em /var/lib/webosbrew/init.d/03-gamepad-autoconnect!'
  } : {
    title: 'Bluetooth Gamepad Manager',
    subtitle: 'Pair BLE/Classic gamepads & use them as a TV remote on rooted webOS',
    scan: 'Scan for Gamepads',
    scanning: 'Scanning...',
    refresh: 'Refresh List',
    rcuToggle: 'Install / Toggle Remote Mode',
    autoconnect: 'Install Auto-Connect Daemon',
    pairedTitle: 'Paired Devices',
    foundTitle: 'Discovered Devices',
    testerTitle: 'Live Gamepad Tester & Remote Mapping',
    ready: 'Ready. Put your controller in pairing mode and press Scan for Gamepads.',
    noPaired: 'No paired devices found.',
    noFound: 'Press "Scan for Gamepads" to search for nearby Bluetooth controllers.',
    connect: 'Connect',
    disconnect: 'Disconnect',
    unpair: 'Unpair',
    pair: 'Pair & Connect',
    connected: 'Connected',
    disconnected: 'Disconnected',
    protectedMr: 'Magic Remote (Protected)',
    btOn: 'Bluetooth: ON',
    btOff: 'Bluetooth: OFF',
    rcuActive: 'Remote Mode: Active',
    rcuPaused: 'Remote Mode: Paused',
    rcuNotInstalled: 'Remote Mode: Not Installed',
    testerIdle: 'Press any button on your connected gamepad to test input.',
    testerNone: 'No gamepad detected',
    mapping: 'Shortcuts: D-Pad/Stick = Navigate | A = OK | B = Back | LB/RB = Vol -/+ | LT/RT = Ch -/+ | Menu/Select = Settings | L3 = RetroArch | Guide = Home | Hold Guide (3s) = Power Off TV | Idle disconnect: 2 min',
    noBridge: 'webOSServiceBridge not found. Run this app on an LG webOS TV.',
    scanningMsg: 'Scanning for Bluetooth gamepads for 15 seconds...',
    scanDone: 'Scan finished.',
    pairingMsg: 'Pairing with ',
    connectingMsg: 'Connecting HID to ',
    rcuInstalled: 'Remote Mode bridge installed and enabled!',
    rcuToggledOn: 'Remote Mode enabled.',
    rcuToggledOff: 'Remote Mode paused.',
    autoInstalled: 'Boot auto-connect daemon installed at /var/lib/webosbrew/init.d/03-gamepad-autoconnect!'
  };

  var APP_DIR = '/media/developer/apps/usr/palm/applications/org.webos.gamepadmanager';
  var isScanning = false;
  var scanTimer = null;
  var foundMap = {};
  var rcuState = 'unknown';

  function $(id) {
    return document.getElementById(id);
  }

  function setStatus(msg) {
    $('status-banner').textContent = msg;
  }

  function applyLocalization() {
    $('t-title').textContent = STR.title;
    $('t-subtitle').textContent = STR.subtitle;
    $('btn-scan').textContent = STR.scan;
    $('btn-refresh').textContent = STR.refresh;
    $('btn-rcu-toggle').textContent = STR.rcuToggle;
    $('btn-autoconnect').textContent = STR.autoconnect;
    $('t-paired-title').textContent = STR.pairedTitle;
    $('t-found-title').textContent = STR.foundTitle;
    $('t-tester-title').textContent = STR.testerTitle;
    $('tester-name').textContent = STR.testerNone;
    $('tester-buttons').textContent = STR.testerIdle;
    $('t-mapping').textContent = STR.mapping;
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
        rcuState = 'active';
        pill.textContent = STR.rcuActive;
        pill.className = 'pill pill-ok';
      } else if (out === 'PAUSED') {
        rcuState = 'paused';
        pill.textContent = STR.rcuPaused;
        pill.className = 'pill pill-warn';
      } else {
        rcuState = 'not_installed';
        pill.textContent = STR.rcuNotInstalled;
        pill.className = 'pill pill-muted';
      }
    });
  }

  function toggleOrInstallRcu() {
    if (rcuState === 'not_installed' || rcuState === 'unknown') {
      var installCmd =
        'mkdir -p /var/lib/webosbrew/bin /var/lib/webosbrew/init.d && ' +
        'cp ' + APP_DIR + '/bin/gamepad_rcu_bridge /var/lib/webosbrew/bin/gamepad_rcu_bridge && ' +
        'chmod +x /var/lib/webosbrew/bin/gamepad_rcu_bridge && ' +
        'rm -f /tmp/gamepad_rcu_disabled && ' +
        'cat << "EOF" > /var/lib/webosbrew/init.d/04-gamepad-rcu-bridge\n' +
        '#!/bin/sh\n' +
        'killall gamepad_rcu_bridge 2>/dev/null\n' +
        '/var/lib/webosbrew/bin/gamepad_rcu_bridge >/tmp/gamepad_rcu_bridge.log 2>&1 &\n' +
        'EOF\n' +
        'chmod +x /var/lib/webosbrew/init.d/04-gamepad-rcu-bridge && ' +
        '/var/lib/webosbrew/init.d/04-gamepad-rcu-bridge';
      setStatus('Installing gamepad_rcu_bridge...');
      rootExec(installCmd, function (res) {
        if (res && res.returnValue) {
          setStatus(STR.rcuInstalled);
        } else {
          setStatus('Error: ' + ((res && (res.stderrString || res.errorText)) || 'root exec failed'));
        }
        setTimeout(checkRcuStatus, 600);
      });
    } else if (rcuState === 'active') {
      rootExec('touch /tmp/gamepad_rcu_disabled', function () {
        setStatus(STR.rcuToggledOff);
        setTimeout(checkRcuStatus, 400);
      });
    } else {
      rootExec('rm -f /tmp/gamepad_rcu_disabled; pidof gamepad_rcu_bridge >/dev/null 2>&1 || /var/lib/webosbrew/bin/gamepad_rcu_bridge >/tmp/gamepad_rcu_bridge.log 2>&1 &', function () {
        setStatus(STR.rcuToggledOn);
        setTimeout(checkRcuStatus, 400);
      });
    }
  }

  function installAutoConnectDaemon() {
    var cmd =
      'mkdir -p /var/lib/webosbrew/init.d && ' +
      'cat << "EOF" > /var/lib/webosbrew/init.d/03-gamepad-autoconnect\n' +
      '#!/bin/sh\n' +
      '(\n' +
      '  sleep 10\n' +
      '  while true; do\n' +
      '    DEVS=$(luna-send -n 1 luna://com.webos.service.bluetooth2/device/getStatus "{}" 2>/dev/null)\n' +
      '    ADDRS=$(echo "$DEVS" | tr "{" "\\n" | grep "\\"paired\\":true" | grep -v "LGE MR" | grep -v "\\"connected\\":true" | sed -n "s/.*\\"address\\":\\"\\([^\\"]*\\)\\".*/\\1/p")\n' +
      '    for A in $ADDRS; do\n' +
      '      luna-send -n 1 luna://com.webos.service.bluetooth2/hid/connect "{\\"address\\":\\"$A\\"}" >/dev/null 2>&1\n' +
      '    done\n' +
      '    sleep 8\n' +
      '  done\n' +
      ') >/tmp/gamepad_autoconnect.log 2>&1 &\n' +
      'EOF\n' +
      'chmod +x /var/lib/webosbrew/init.d/03-gamepad-autoconnect && ' +
      '/var/lib/webosbrew/init.d/03-gamepad-autoconnect';
    rootExec(cmd, function (res) {
      if (res && res.returnValue) {
        setStatus(STR.autoInstalled);
      } else {
        setStatus('Error: ' + ((res && (res.stderrString || res.errorText)) || 'root exec failed'));
      }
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
    lunaCall('luna://com.webos.service.bluetooth2/adapter/unpair', { address: address }, function () {
      setStatus(STR.unpair + ': ' + (name || address));
      setTimeout(loadPairedDevices, 1000);
    }, false);
  }

  function pairAndConnect(address, name) {
    setStatus(STR.pairingMsg + (name || address) + '...');
    lunaCall('luna://com.webos.service.bluetooth2/adapter/pair', { address: address, subscribe: true }, function (res, bridge) {
      if (res && (res.paired === true || (res.returnValue && res.state === 'paired'))) {
        try { bridge.cancel(); } catch (e) {}
        setTimeout(function () {
          connectHid(address, name);
        }, 600);
      } else if (res && res.returnValue === false) {
        try { bridge.cancel(); } catch (e) {}
        setStatus('Pair error: ' + (res.errorText || 'unknown'));
      }
    }, true);
  }

  function renderPaired(devices) {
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

        var metaEl = document.createElement('div');
        metaEl.className = 'device-meta';
        var isConnected = !!(dev.connected || (dev.connectedProfiles && dev.connectedProfiles.length > 0));
        metaEl.textContent = dev.address + '  •  ' + (isConnected ? STR.connected : STR.disconnected);

        info.appendChild(nameEl);
        info.appendChild(metaEl);

        var actions = document.createElement('div');
        actions.className = 'device-actions';

        if (isMagicRemote(dev)) {
          var badge = document.createElement('span');
          badge.className = 'badge';
          badge.textContent = STR.protectedMr;
          actions.appendChild(badge);
        } else {
          var btnConn = document.createElement('button');
          btnConn.className = 'btn btn-sm ' + (isConnected ? '' : 'btn-primary') + ' focusable';
          btnConn.textContent = isConnected ? STR.disconnect : STR.connect;
          btnConn.onclick = function () {
            if (isConnected) {
              disconnectHid(dev.address, dev.name);
            } else {
              connectHid(dev.address, dev.name);
            }
          };

          var btnUnpair = document.createElement('button');
          btnUnpair.className = 'btn btn-sm btn-danger focusable';
          btnUnpair.textContent = STR.unpair;
          btnUnpair.onclick = function () {
            unpairDevice(dev.address, dev.name);
          };

          actions.appendChild(btnConn);
          actions.appendChild(btnUnpair);
        }

        card.appendChild(info);
        card.appendChild(actions);
        container.appendChild(card);
      })(devices[i]);
    }
  }

  function renderFound() {
    var keys = Object.keys(foundMap);
    var container = $('found-list');
    container.innerHTML = '';
    $('found-count').textContent = String(keys.length);

    if (!keys.length) {
      container.innerHTML = '<div class="empty-state">' + STR.noFound + '</div>';
      return;
    }

    for (var i = 0; i < keys.length; i++) {
      (function (dev) {
        var card = document.createElement('div');
        card.className = 'device-card';

        var info = document.createElement('div');
        info.className = 'device-info';

        var nameEl = document.createElement('div');
        nameEl.className = 'device-name';
        nameEl.textContent = dev.name || dev.address;

        var metaEl = document.createElement('div');
        metaEl.className = 'device-meta';
        metaEl.textContent = dev.address + (dev.rssi ? '  •  RSSI ' + dev.rssi : '');

        info.appendChild(nameEl);
        info.appendChild(metaEl);

        var actions = document.createElement('div');
        actions.className = 'device-actions';

        var btnPair = document.createElement('button');
        btnPair.className = 'btn btn-sm btn-primary focusable';
        btnPair.textContent = STR.pair;
        btnPair.onclick = function () {
          pairAndConnect(dev.address, dev.name);
        };

        actions.appendChild(btnPair);
        card.appendChild(info);
        card.appendChild(actions);
        container.appendChild(card);
      })(foundMap[keys[i]]);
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
    foundMap = {};
    renderFound();
    $('btn-scan').textContent = STR.scanning;
    setStatus(STR.scanningMsg);

    lunaCall('luna://com.webos.service.bluetooth2/adapter/startDiscovery', {}, function () {}, false);

    var poll = setInterval(function () {
      lunaCall('luna://com.webos.service.bluetooth2/device/getStatus', {}, function (res) {
        var list = (res && res.devices) ? res.devices : [];
        for (var i = 0; i < list.length; i++) {
          var d = list[i];
          if (!d.paired && !isMagicRemote(d) && d.address) {
            foundMap[d.address] = d;
          }
        }
        renderFound();
      }, false);
    }, 2500);

    scanTimer = setTimeout(function () {
      clearInterval(poll);
      lunaCall('luna://com.webos.service.bluetooth2/adapter/cancelDiscovery', {}, function () {}, false);
      isScanning = false;
      $('btn-scan').textContent = STR.scan;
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
        $('tester-name').textContent = active.id;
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
        } else {
          $('tester-buttons').textContent = STR.testerIdle;
        }
      } else {
        $('tester-name').textContent = STR.testerNone;
      }
    }
    window.requestAnimationFrame(pollGamepadTester);
  }

  function setupKeyboardNav() {
    document.addEventListener('keydown', function (e) {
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
      } else if (e.keyCode === 461) {
        if (window.webOSSystem && window.webOSSystem.platformBack) {
          window.webOSSystem.platformBack();
        }
      }
    });
  }

  window.addEventListener('load', function () {
    applyLocalization();
    setupKeyboardNav();
    $('btn-scan').onclick = startScan;
    $('btn-refresh').onclick = function () {
      checkAdapter();
      checkRcuStatus();
      loadPairedDevices();
    };
    $('btn-rcu-toggle').onclick = toggleOrInstallRcu;
    $('btn-autoconnect').onclick = installAutoConnectDaemon;

    checkAdapter();
    checkRcuStatus();
    loadPairedDevices();
    renderFound();
    pollGamepadTester();
    $('btn-scan').focus();
  });
})();
