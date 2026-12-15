/**
 * Gamer's Vault - ViGEmBus Virtual Gamepad Feeder
 * Gerencia a injeção de controles virtuais de Xbox 360 no Windows para os slots de amigos no VaultPlay
 */

const readline = require('readline');

let ViGEmClient = null;
let client = null;
const controllers = new Map(); // slotIndex -> controller

try {
  try {
    ViGEmClient = require('vigemclient');
  } catch (err1) {
    const path = require('path');
    const candidates = [
      path.join(__dirname, '..', '..', 'node_modules', 'vigemclient'),
      path.join(process.resourcesPath || '', 'app.asar.unpacked', 'node_modules', 'vigemclient'),
      path.join(process.cwd(), 'node_modules', 'vigemclient')
    ];
    let loaded = false;
    for (const c of candidates) {
      try {
        ViGEmClient = require(c);
        loaded = true;
        break;
      } catch (_) {}
    }
    if (!loaded) throw err1;
  }

  client = new ViGEmClient();
  const err = client.connect();
  if (err !== null) {
    console.error(JSON.stringify({ status: 'error', message: 'Falha ao conectar no driver ViGEmBus: ' + (err.message || err) }));
    process.exit(1);
  }
  console.log(JSON.stringify({ status: 'ready', message: 'ViGEmBus driver conectado com sucesso.' }));
} catch (e) {
  console.error(JSON.stringify({ status: 'error', message: 'Módulo vigemclient indisponível: ' + e.message }));
  process.exit(1);
}

function getOrConnectController(slot) {
  if (controllers.has(slot)) {
    return controllers.get(slot);
  }
  try {
    const pad = client.createX360Controller();
    pad.connect();
    controllers.set(slot, pad);
    console.log(JSON.stringify({ status: 'connected', slot, message: `Controle Virtual Xbox 360 plugado no Slot ${slot}` }));
    return pad;
  } catch (err) {
    console.error(JSON.stringify({ status: 'error', slot, message: `Erro ao conectar controle virtual no Slot ${slot}: ` + err.message }));
    return null;
  }
}

function disconnectController(slot) {
  if (controllers.has(slot)) {
    try {
      const pad = controllers.get(slot);
      pad.disconnect();
      controllers.delete(slot);
      console.log(JSON.stringify({ status: 'disconnected', slot, message: `Controle Virtual do Slot ${slot} desconectado.` }));
    } catch (_) {}
  }
}

function disconnectAll() {
  for (const [slot, pad] of controllers.entries()) {
    try {
      pad.disconnect();
    } catch (_) {}
  }
  controllers.clear();
}

function handleInput(slot, btnMask, axes, lt, rt) {
  const pad = getOrConnectController(slot);
  if (!pad) return;

  try {
    // Botões Principais (bitmask 0b...)
    pad.button.A.setValue(Boolean(btnMask & (1 << 0)));
    pad.button.B.setValue(Boolean(btnMask & (1 << 1)));
    pad.button.X.setValue(Boolean(btnMask & (1 << 2)));
    pad.button.Y.setValue(Boolean(btnMask & (1 << 3)));
    pad.button.LEFT_SHOULDER.setValue(Boolean(btnMask & (1 << 4)));
    pad.button.RIGHT_SHOULDER.setValue(Boolean(btnMask & (1 << 5)));
    pad.button.BACK.setValue(Boolean(btnMask & (1 << 8)));
    pad.button.START.setValue(Boolean(btnMask & (1 << 9)));
    pad.button.LEFT_THUMB.setValue(Boolean(btnMask & (1 << 10)));
    pad.button.RIGHT_THUMB.setValue(Boolean(btnMask & (1 << 11)));
    pad.button.GUIDE.setValue(Boolean(btnMask & (1 << 16)));

    // D-Pad Direcional
    const dpadUp = Boolean(btnMask & (1 << 12));
    const dpadDown = Boolean(btnMask & (1 << 13));
    const dpadLeft = Boolean(btnMask & (1 << 14));
    const dpadRight = Boolean(btnMask & (1 << 15));

    pad.axis.dpadVert.setValue(dpadUp ? 1 : (dpadDown ? -1 : 0));
    pad.axis.dpadHorz.setValue(dpadRight ? 1 : (dpadLeft ? -1 : 0));

    // Analógicos: inverte Y pois Gamepad API tem -1 = cima, enquanto XInput tem 1 = cima
    if (Array.isArray(axes) && axes.length >= 4) {
      pad.axis.leftX.setValue(axes[0] || 0);
      pad.axis.leftY.setValue(-(axes[1] || 0));
      pad.axis.rightX.setValue(axes[2] || 0);
      pad.axis.rightY.setValue(-(axes[3] || 0));
    }

    // Gatilhos Analógicos (0.0 a 1.0)
    pad.axis.leftTrigger.setValue(typeof lt === 'number' ? Math.max(0, Math.min(1, lt)) : 0);
    pad.axis.rightTrigger.setValue(typeof rt === 'number' ? Math.max(0, Math.min(1, rt)) : 0);
  } catch (err) {
    // Ignora jitter de envio rápido
  }
}

// Leitor de comandos via STDIN (linhas JSON)
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: false
});

rl.on('line', (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;

  try {
    const cmd = JSON.parse(trimmed);
    if (cmd.action === 'input') {
      handleInput(cmd.slot || 2, cmd.btn || 0, cmd.axes || [0,0,0,0], cmd.lt || 0, cmd.rt || 0);
    } else if (cmd.action === 'connect') {
      getOrConnectController(cmd.slot || 2);
    } else if (cmd.action === 'disconnect') {
      disconnectController(cmd.slot || 2);
    } else if (cmd.action === 'disconnect_all') {
      disconnectAll();
    }
  } catch (err) {
    // formato inválido ignorado
  }
});

process.on('SIGINT', () => {
  disconnectAll();
  process.exit(0);
});

process.on('SIGTERM', () => {
  disconnectAll();
  process.exit(0);
});

process.on('exit', () => {
  disconnectAll();
});
