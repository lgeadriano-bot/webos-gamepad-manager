(function () {
  'use strict';

  var rawLang = (navigator.language || navigator.userLanguage || 'en').toLowerCase();
  var langCode = rawLang.indexOf('pt') === 0 ? 'pt' : (rawLang.indexOf('es') === 0 ? 'es' : 'en');
  var isPt = langCode === 'pt';

  var STR_MAP = {
    pt: {
      title: 'Gerenciador de Gamepad Bluetooth',
      subtitle: 'Emparelhe gamepads BLE/Clássicos e use como controle remoto de TV no webOS com root',
      scan: 'Buscar Gamepads',
      scanning: 'Buscando...',
      refresh: 'Atualizar Lista',
      rcuToggle: 'Instalar / Alternar Modo Controle',
      autoconnect: 'Instalar Daemon Auto-Conectar',
      pairedTitle: 'Dispositivos Pareados',
      foundTitle: 'Dispositivos Descobertos',
      testerTitle: 'Testador de Gamepad em Tempo Real & Mapeamento',
      ready: 'Pronto. Coloque o controle em modo de pareamento e pressione Buscar.',
      noPaired: 'Nenhum dispositivo pareado encontrado.',
      noFound: 'Pressione "Buscar Gamepads" para procurar controles Bluetooth.',
      connect: 'Conectar',
      disconnect: 'Desconectar',
      unpair: 'Remover',
      pair: 'Parear & Conectar',
      connected: 'Conectado',
      disconnected: 'Desconectado',
      protectedMr: 'Magic Remote (Protegido)',
      btOn: 'Bluetooth: ATIVO',
      btOff: 'Bluetooth: DESLIGADO',
      rcuActive: 'Modo Controle: ATIVO',
      rcuPaused: 'Modo Controle: PAUSADO',
      rcuNotInstalled: 'Modo Controle: OFF',
      testerIdle: 'Pressione qualquer botão no controle conectado para testar a entrada.',
      testerNone: 'Nenhum gamepad detectado',
      mapping: 'ATALHOS: Direcional/Analógico = Navegar | A = OK | B = Voltar | LB/RB = Vol -/+ | LT/RT = Canal -/+ | Menu/Select = Configurações | L3 = RetroArch | Guide = Início | Segurar Guide (3s) = Desligar TV | Desconectar inativo: 2 min',
      noBridge: 'webOSServiceBridge não encontrado. Execute este app em uma TV LG webOS.',
      scanningMsg: 'Buscando controles Bluetooth por 15 segundos...',
      scanDone: 'Busca finalizada.',
      pairingMsg: 'Pareando com ',
      connectingMsg: 'Conectando HID em ',
      autoPairingBadge: 'Pareando automaticamente...',
      rebootTitle: 'Controle Pareado!',
      rebootMsg: 'Reiniciando a TV em {s}s...',
      rcuInstalled: 'Modo Controle Remoto instalado e ativado!',
      rcuToggledOn: 'Modo Controle Remoto ativado.',
      rcuToggledOff: 'Modo Controle Remoto pausado.',
      autoInstalled: 'Serviço de auto-conexão no boot instalado em /var/lib/webosbrew/init.d/03-gamepad-autoconnect!'
    },
    es: {
      title: 'Administrador de Mandos Bluetooth',
      subtitle: 'Empareje mandos BLE/Clásicos y úselos como mando de TV en webOS con root',
      scan: 'Buscar Mandos',
      scanning: 'Buscando...',
      refresh: 'Actualizar Lista',
      rcuToggle: 'Instalar / Alternar Modo Mando',
      autoconnect: 'Instalar Daemon Auto-Conectar',
      pairedTitle: 'Dispositivos Emparejados',
      foundTitle: 'Dispositivos Descubiertos',
      testerTitle: 'Probador de Mandos en Tiempo Real & Asignación',
      ready: 'Listo. Ponga el mando en modo de emparejamiento y pulse Buscar.',
      noPaired: 'No se encontraron dispositivos emparejados.',
      noFound: 'Pulse "Buscar Mandos" para buscar mandos Bluetooth cercanos.',
      connect: 'Conectar',
      disconnect: 'Desconectar',
      unpair: 'Eliminar',
      pair: 'Emparejar',
      connected: 'Conectado',
      disconnected: 'Desconectado',
      protectedMr: 'Magic Remote (Protegido)',
      btOn: 'Bluetooth: ACTIVO',
      btOff: 'Bluetooth: APAGADO',
      rcuActive: 'Modo Mando: ACTIVO',
      rcuPaused: 'Modo Mando: PAUSADO',
      rcuNotInstalled: 'Modo Mando: OFF',
      testerIdle: 'Pulse cualquier botón del mando conectado para probar la entrada.',
      testerNone: 'Ningún mando detectado',
      mapping: 'ATAJOS: Cruceta/Stick = Navegar | A = OK | B = Atrás | LB/RB = Vol -/+ | LT/RT = Canal -/+ | Menú/Select = Ajustes | L3 = RetroArch | Guide = Inicio | Mantener Guide (3s) = Apagar TV | Desconectar inactivo: 2 min',
      noBridge: 'webOSServiceBridge no encontrado. Ejecute esta app en una TV LG webOS.',
      scanningMsg: 'Buscando mandos Bluetooth durante 15 segundos...',
      scanDone: 'Búsqueda finalizada.',
      pairingMsg: 'Emparejando con ',
      connectingMsg: 'Conectando HID a ',
      autoPairingBadge: 'Emparejando automáticamente...',
      rebootTitle: '¡Mando Emparejado!',
      rebootMsg: 'Reiniciando la TV en {s}s...',
      rcuInstalled: '¡Modo Mando instalado y activado!',
      rcuToggledOn: 'Modo Mando activado.',
      rcuToggledOff: 'Modo Mando pausado.',
      autoInstalled: '¡Daemon de auto-conexión instalado en /var/lib/webosbrew/init.d/03-gamepad-autoconnect!'
    },
    en: {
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
      ready: 'Ready. Put your controller in pairing mode and press Scan.',
      noPaired: 'No paired devices found.',
      noFound: 'Press "Scan for Gamepads" to search for nearby Bluetooth controllers.',
      connect: 'Connect',
      disconnect: 'Disconnect',
      unpair: 'Unpair',
      pair: 'Pair & Connect',
      connected: 'Connected',
      disconnected: 'Disconnected',
      protectedMr: 'Magic Remote (Protected)',
      btOn: 'Bluetooth: ACTIVE',
      btOff: 'Bluetooth: OFF',
      rcuActive: 'Remote Mode: ENABLED',
      rcuPaused: 'Remote Mode: PAUSED',
      rcuNotInstalled: 'Remote Mode: OFF',
      testerIdle: 'Press any button on your connected gamepad to test input.',
      testerNone: 'No gamepad detected',
      mapping: 'Shortcuts: D-Pad/Stick = Navigate | A = OK | B = Back | LB/RB = Vol -/+ | LT/RT = Ch -/+ | Menu/Select = Settings | L3 = RetroArch | Guide = Home | Hold Guide (3s) = Power Off TV | Idle disconnect: 2 min',
      noBridge: 'webOSServiceBridge not found. Run this app on an LG webOS TV.',
      scanningMsg: 'Scanning for Bluetooth gamepads for 15 seconds...',
      scanDone: 'Scan finished.',
      pairingMsg: 'Pairing with ',
      connectingMsg: 'Connecting HID to ',
      autoPairingBadge: 'Auto-pairing...',
      rebootTitle: 'Controller Paired!',
      rebootMsg: 'Rebooting TV in {s}s...',
      rcuInstalled: 'Remote Mode bridge installed and enabled!',
      rcuToggledOn: 'Remote Mode enabled.',
      rcuToggledOff: 'Remote Mode paused.',
      autoInstalled: 'Boot auto-connect daemon installed at /var/lib/webosbrew/init.d/03-gamepad-autoconnect!'
    }
  };
  var STR = STR_MAP[langCode] || STR_MAP.en;

  var APP_DIR = '/media/developer/apps/usr/palm/applications/org.webos.gamepadmanager';
  var isScanning = false;
  var scanTimer = null;
  var foundMap = {};
  var rcuState = 'unknown';
  var connectedBtGamepadName = '';
  var lastKeyTesterAt = 0;

  function $(id) {
    return document.getElementById(id);
  }

  function setStatus(msg) {
    $('status-banner').textContent = msg;
  }

  function applyLocalization() {
    document.body.classList.remove('lang-pt', 'lang-es', 'lang-en');
    document.body.classList.add('lang-' + langCode);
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
      'PIDFILE=/tmp/gamepad_autoconnect.pid\n' +
      'if [ -f "$PIDFILE" ]; then\n' +
      '  OLD=$(cat "$PIDFILE" 2>/dev/null)\n' +
      '  [ -n "$OLD" ] && kill "$OLD" 2>/dev/null\n' +
      'fi\n' +
      '(\n' +
      '  echo $$ > "$PIDFILE"\n' +
      '  sleep 2\n' +
      '  while true; do\n' +
      '    if grep -qiE "xbox|gamepad|controller|8bitdo|dualsense|dualshock|pro controller" /sys/class/input/js*/device/name 2>/dev/null; then\n' +
      '      sleep 10\n' +
      '      continue\n' +
      '    fi\n' +
      '    ADAPTER=$(luna-send -n 1 luna://com.webos.service.bluetooth2/adapter/getStatus "{}" 2>/dev/null)\n' +
      '    if echo "$ADAPTER" | grep -qE \'"discovering":true|"pairing":true\'; then\n' +
      '      sleep 5\n' +
      '      continue\n' +
      '    fi\n' +
      '    DEVS=$(luna-send -n 1 luna://com.webos.service.bluetooth2/device/getStatus "{}" 2>/dev/null)\n' +
      '    ADDRS=$(echo "$DEVS" | tr "{" "\\n" | grep \'"paired":true\' | grep -iE "xbox|gamepad|controller|8bitdo|dualsense|dualshock|pro controller" | grep -v \'"connectedProfiles":\\["\' | sed -n \'s/.*"address":"\\([^"]*\\)".*/\\1/p\')\n' +
      '    for A in $ADDRS; do\n' +
      '      luna-send -n 1 luna://com.webos.service.bluetooth2/hid/connect "{\\"address\\":\\"$A\\"}" >/dev/null 2>&1 &\n' +
      '      LPID=$!\n' +
      '      sleep 4\n' +
      '      kill "$LPID" 2>/dev/null\n' +
      '    done\n' +
      '    sleep 5\n' +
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
    setStatus(STR.unpair + ': ' + (name || address) + '...');
    rootExec("pkill -f 'bluetooth2/hid/connect' 2>/dev/null; true", function () {});
    lunaCall('luna://com.webos.service.bluetooth2/hid/disconnect', { address: address }, function () {
      lunaCall('luna://com.webos.service.bluetooth2/adapter/unpair', { address: address }, function () {
        if (foundMap[address]) {
          delete foundMap[address];
          renderFound();
        }
        setStatus(STR.unpair + ': ' + (name || address));
        loadPairedDevices();
        setTimeout(loadPairedDevices, 800);
      }, false);
    }, false);
  }

  function isGamepadDevice(dev) {
    if (!dev) return false;
    var name = (dev.name || '').toLowerCase();
    if (/xbox|gamepad|controller|joystick|8bitdo|dualsense|dualshock|pro controller|joy-con|ipega|gamesir|logitech|stadia|luna|steelseries|razer|hori|powera|flydigi|wireless controller|nintendo|ps4|ps5|dual sense|mocute|terios|gulikit|easySMX/i.test(name)) {
      return true;
    }
    var cod = dev.classOfDevice || 0;
    // Bluetooth HID Major Class 0x0500 (1280) + Gamepad (0x08) or Joystick (0x04)
    if ((cod & 0x1F00) === 0x0500 && ((cod & 0x0C) === 0x08 || (cod & 0x0C) === 0x04)) {
      return true;
    }
    return false;
  }

  var rebootScheduled = false;

  function showRebootPopupAndReboot() {
    if (rebootScheduled) return;
    rebootScheduled = true;

    var overlay = document.createElement('div');
    overlay.id = 'reboot-popup-overlay';
    overlay.style.cssText =
      'position:fixed;top:0;left:0;width:1920px;height:1080px;background:rgba(4,6,12,0.88);' +
      'display:flex;align-items:center;justify-content:center;z-index:99999;';

    var popupImg = 'reboot_popup_' + langCode + '.jpg?v=6';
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
    devices = (devices || []).filter(function (d) { return !isMagicRemote(d); });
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

        var metaEl = document.createElement('div');
        metaEl.className = 'device-meta';
        var isConnected = !!(dev.connected || (dev.connectedProfiles && dev.connectedProfiles.length > 0));
        metaEl.textContent = dev.address + '  •  ' + (isConnected ? STR.connected : STR.disconnected);

        info.appendChild(nameEl);
        info.appendChild(metaEl);

        var actions = document.createElement('div');
        actions.className = 'device-actions';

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

        var badge = document.createElement('span');
        badge.style.cssText = 'font-size:13px;font-weight:700;color:#f59e0b;padding:4px 8px;';
        badge.textContent = STR.autoPairingBadge;

        actions.appendChild(badge);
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

    var autoPaired = false;
    var poll = setInterval(function () {
      lunaCall('luna://com.webos.service.bluetooth2/device/getStatus', {}, function (res) {
        var list = (res && res.devices) ? res.devices : [];
        var foundGamepad = null;
        for (var i = 0; i < list.length; i++) {
          var d = list[i];
          if (!d.paired && !isMagicRemote(d) && d.address && isGamepadDevice(d)) {
            foundMap[d.address] = d;
            if (!foundGamepad) {
              foundGamepad = d;
            }
          }
        }
        renderFound();
        if (foundGamepad && !autoPaired) {
          autoPaired = true;
          clearInterval(poll);
          clearTimeout(scanTimer);
          isScanning = false;
          $('btn-scan').textContent = STR.scan;
          pairAndConnect(foundGamepad.address, foundGamepad.name);
        }
      }, false);
    }, 1500);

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
        $('tester-name').textContent = connectedBtGamepadName;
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
