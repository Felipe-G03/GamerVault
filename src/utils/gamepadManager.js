import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * Mapeamento padrão XInput / Xbox 360 & One para navegadores
 */
export const XBOX_BUTTONS = {
  0: { id: 'A', name: 'Botão A', color: '#10b981', label: 'A' },
  1: { id: 'B', name: 'Botão B', color: '#ef4444', label: 'B' },
  2: { id: 'X', name: 'Botão X', color: '#3b82f6', label: 'X' },
  3: { id: 'Y', name: 'Botão Y', color: '#f59e0b', label: 'Y' },
  4: { id: 'LB', name: 'Bumper Esquerdo (LB)', color: '#94a3b8', label: 'LB' },
  5: { id: 'RB', name: 'Bumper Direito (RB)', color: '#94a3b8', label: 'RB' },
  6: { id: 'LT', name: 'Gatilho Esquerdo (LT)', color: '#06b6d4', label: 'LT', isTrigger: true },
  7: { id: 'RT', name: 'Gatilho Direito (RT)', color: '#06b6d4', label: 'RT', isTrigger: true },
  8: { id: 'BACK', name: 'Back / View', color: '#64748b', label: '⧉' },
  9: { id: 'START', name: 'Start / Menu', color: '#64748b', label: '☰' },
  10: { id: 'LS', name: 'Clique Analógico Esq (L3)', color: '#3dd69b', label: 'L3' },
  11: { id: 'RS', name: 'Clique Analógico Dir (R3)', color: '#3dd69b', label: 'R3' },
  12: { id: 'UP', name: 'D-Pad Cima', color: '#a855f7', label: '▲' },
  13: { id: 'DOWN', name: 'D-Pad Baixo', color: '#a855f7', label: '▼' },
  14: { id: 'LEFT', name: 'D-Pad Esquerda', color: '#a855f7', label: '◄' },
  15: { id: 'RIGHT', name: 'D-Pad Direita', color: '#a855f7', label: '►' },
  16: { id: 'GUIDE', name: 'Botão Xbox / Guia', color: '#22c55e', label: '✇' },
};

/**
 * Normaliza o valor de um analógico aplicando deadzone
 */
export function applyDeadzone(value, deadzone = 0.08) {
  if (Math.abs(value) < deadzone) return 0;
  // Re-escala para curva suave após o deadzone
  const sign = Math.sign(value);
  return sign * ((Math.abs(value) - deadzone) / (1 - deadzone));
}

/**
 * Dispara vibração haptic se suportado pelo controle
 */
export async function triggerGamepadRumble(gamepadIndex = 0, { duration = 200, strong = 0.6, weak = 0.4 } = {}) {
  try {
    const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = gamepads[gamepadIndex];
    if (pad && pad.vibrationActuator && typeof pad.vibrationActuator.playEffect === 'function') {
      await pad.vibrationActuator.playEffect('dual-rumble', {
        startDelay: 0,
        duration,
        weakMagnitude: weak,
        strongMagnitude: strong,
      });
      return true;
    }
  } catch (err) {
    console.debug('Vibração não suportada ou bloqueada no controle:', err);
  }
  return false;
}

/**
 * Hook do React para leitura e pooling em tempo real de gamepads
 */
export function useGamepadState(options = {}) {
  const { deadzone = 0.08, pollInterval = 16 } = options;
  const [connectedPads, setConnectedPads] = useState([]);
  const [activePadIndex, setActivePadIndex] = useState(0);
  const [padState, setPadState] = useState({
    buttons: Array(17).fill(false),
    triggerValues: { lt: 0, rt: 0 },
    axes: { lx: 0, ly: 0, rx: 0, ry: 0 },
    timestamp: 0,
  });

  const requestRef = useRef(null);

  // Monitora conexões e desconexões físicas
  useEffect(() => {
    const updateGamepadsList = () => {
      const raw = navigator.getGamepads ? navigator.getGamepads() : [];
      const list = [];
      for (let i = 0; i < raw.length; i++) {
        const p = raw[i];
        if (p && p.connected) {
          list.push({
            index: p.index,
            id: p.id,
            mapping: p.mapping,
            buttonsCount: p.buttons.length,
            axesCount: p.axes.length,
          });
        }
      }
      setConnectedPads(list);
      if (list.length > 0 && !list.some(p => p.index === activePadIndex)) {
        setActivePadIndex(list[0].index);
      }
    };

    window.addEventListener('gamepadconnected', updateGamepadsList);
    window.addEventListener('gamepaddisconnected', updateGamepadsList);
    updateGamepadsList();

    return () => {
      window.removeEventListener('gamepadconnected', updateGamepadsList);
      window.removeEventListener('gamepaddisconnected', updateGamepadsList);
    };
  }, [activePadIndex]);

  // Loop de leitura de alta taxa (requestAnimationFrame com fallback)
  useEffect(() => {
    let isRunning = true;

    const poll = () => {
      if (!isRunning) return;

      const raw = navigator.getGamepads ? navigator.getGamepads() : [];
      const current = raw[activePadIndex];

      if (current && current.connected) {
        const buttons = [];
        for (let i = 0; i < 17; i++) {
          const btn = current.buttons[i];
          buttons[i] = btn ? (btn.pressed || btn.value > 0.5) : false;
        }

        const ltVal = current.buttons[6] ? current.buttons[6].value : 0;
        const rtVal = current.buttons[7] ? current.buttons[7].value : 0;

        const lx = applyDeadzone(current.axes[0] || 0, deadzone);
        const ly = applyDeadzone(current.axes[1] || 0, deadzone);
        const rx = applyDeadzone(current.axes[2] || 0, deadzone);
        const ry = applyDeadzone(current.axes[3] || 0, deadzone);

        setPadState({
          buttons,
          triggerValues: { lt: ltVal, rt: rtVal },
          axes: { lx, ly, rx, ry },
          timestamp: performance.now(),
        });
      }

      requestRef.current = requestAnimationFrame(poll);
    };

    requestRef.current = requestAnimationFrame(poll);

    return () => {
      isRunning = false;
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
    };
  }, [activePadIndex, deadzone]);

  const rumble = useCallback((params) => {
    return triggerGamepadRumble(activePadIndex, params);
  }, [activePadIndex]);

  return {
    connectedPads,
    activePadIndex,
    setActivePadIndex,
    activePad: connectedPads.find(p => p.index === activePadIndex) || null,
    padState,
    rumble,
  };
}
