import React, { useState, useEffect } from 'react';
import { useGamepadState, XBOX_BUTTONS } from '../../utils/gamepadManager';
import { Gamepad2, Activity, Zap, CheckCircle2, AlertCircle, Sliders, Volume2, ShieldCheck } from 'lucide-react';

export default function GamepadVisualizerHUD({ onInputCaptured }) {
  const [deadzone, setDeadzone] = useState(0.08);
  const [isSimulatedActive, setIsSimulatedActive] = useState(false);
  const [simulatedButtons, setSimulatedButtons] = useState(Array(17).fill(false));
  const [simulatedAxes, setSimulatedAxes] = useState({ lx: 0, ly: 0, rx: 0, ry: 0 });
  const [rumbleSuccess, setRumbleSuccess] = useState(null);

  const {
    connectedPads,
    activePadIndex,
    setActivePadIndex,
    activePad,
    padState,
    rumble,
  } = useGamepadState({ deadzone });

  // Se não houver controle físico conectado e o usuário quiser testar com teclado
  useEffect(() => {
    if (connectedPads.length > 0) {
      setIsSimulatedActive(false);
      return;
    }

    const handleKeyDown = (e) => {
      if (['input', 'textarea'].includes(document.activeElement?.tagName?.toLowerCase())) return;
      setIsSimulatedActive(true);

      const k = e.key.toLowerCase();
      setSimulatedButtons(prev => {
        const next = [...prev];
        if (k === 'k' || k === 'enter') next[0] = true; // A
        if (k === 'l' || k === 'backspace') next[1] = true; // B
        if (k === 'j') next[2] = true; // X
        if (k === 'i') next[3] = true; // Y
        if (k === 'q') next[4] = true; // LB
        if (k === 'e') next[5] = true; // RB
        if (k === 'arrowup') next[12] = true; // Dpad Up
        if (k === 'arrowdown') next[13] = true; // Dpad Down
        if (k === 'arrowleft') next[14] = true; // Dpad Left
        if (k === 'arrowright') next[15] = true; // Dpad Right
        if (k === 'escape') next[8] = true; // Back
        if (k === 'tab') next[9] = true; // Start
        return next;
      });

      setSimulatedAxes(prev => {
        let { lx, ly } = prev;
        if (k === 'w') ly = -1;
        if (k === 's') ly = 1;
        if (k === 'a') lx = -1;
        if (k === 'd') lx = 1;
        return { ...prev, lx, ly };
      });
    };

    const handleKeyUp = (e) => {
      const k = e.key.toLowerCase();
      setSimulatedButtons(prev => {
        const next = [...prev];
        if (k === 'k' || k === 'enter') next[0] = false;
        if (k === 'l' || k === 'backspace') next[1] = false;
        if (k === 'j') next[2] = false;
        if (k === 'i') next[3] = false;
        if (k === 'q') next[4] = false;
        if (k === 'e') next[5] = false;
        if (k === 'arrowup') next[12] = false;
        if (k === 'arrowdown') next[13] = false;
        if (k === 'arrowleft') next[14] = false;
        if (k === 'arrowright') next[15] = false;
        if (k === 'escape') next[8] = false;
        if (k === 'tab') next[9] = false;
        return next;
      });

      setSimulatedAxes(prev => {
        let { lx, ly } = prev;
        if (k === 'w' || k === 's') ly = 0;
        if (k === 'a' || k === 'd') lx = 0;
        return { ...prev, lx, ly };
      });
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [connectedPads.length]);

  const currentButtons = connectedPads.length > 0 ? padState.buttons : simulatedButtons;
  const currentAxes = connectedPads.length > 0 ? padState.axes : simulatedAxes;
  const currentTriggers = connectedPads.length > 0 
    ? padState.triggerValues 
    : { lt: currentButtons[4] ? 1 : 0, rt: currentButtons[5] ? 1 : 0 };

  const handleTestRumble = async () => {
    const ok = await rumble({ duration: 300, strong: 0.8, weak: 0.5 });
    setRumbleSuccess(ok);
    setTimeout(() => setRumbleSuccess(null), 2500);
  };

  return (
    <div className="w-full flex flex-col gap-6">
      {/* Barra de Status do Dispositivo */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-2xl bg-surface-default/90 border border-border/80 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-accent-subtle/60 border border-accent/40 text-accent-bright">
            <Gamepad2 className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-gamer font-bold text-base text-white tracking-wide">
                {connectedPads.length > 0 ? activePad?.id || 'Controle XInput Conectado' : 'Simulador de Teclado Ativo'}
              </h3>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider ${
                connectedPads.length > 0 ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
              }`}>
                {connectedPads.length > 0 ? 'Físico Detectado' : 'Emulação Teclado'}
              </span>
            </div>
            <p className="text-xs text-zinc-400 mt-0.5 font-sans">
              {connectedPads.length > 0
                ? `Dispositivo #${activePadIndex + 1} padrão XInput • Calibração em tempo real a 60-120Hz`
                : 'Plugue um controle USB/Bluetooth (Xbox, PS4, PS5, genérico) ou aperte W-A-S-D + J-K-I-L'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-end sm:self-auto">
          {connectedPads.length > 1 && (
            <select
              value={activePadIndex}
              onChange={(e) => setActivePadIndex(Number(e.target.value))}
              aria-label="Selecionar Controle Ativo"
              className="px-3 py-1.5 rounded-lg bg-surface-high border border-border text-xs font-mono text-zinc-200 focus:outline-none focus:border-accent-bright"
            >
              {connectedPads.map((p) => (
                <option key={p.index} value={p.index}>
                  Controle #{p.index + 1}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={handleTestRumble}
            disabled={connectedPads.length === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-high hover:bg-surface-higher border border-border hover:border-accent-bright/50 text-zinc-200 text-xs font-mono transition-all active-press disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            title="Testar os motores de vibração do controle"
          >
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span>Testar Vibração</span>
          </button>
        </div>
      </div>

      {rumbleSuccess !== null && (
        <div className={`text-xs font-mono px-3 py-2 rounded-xl border flex items-center gap-2 ${
          rumbleSuccess ? 'bg-emerald-950/40 text-emerald-300 border-emerald-500/30' : 'bg-amber-950/40 text-amber-300 border-amber-500/30'
        }`}>
          {rumbleSuccess ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <AlertCircle className="w-4 h-4 text-amber-400" />}
          <span>{rumbleSuccess ? 'Motores de vibração acionados com sucesso no controle!' : 'Seu controle ou driver não possui motores de vibração.'}</span>
        </div>
      )}

      {/* Chassi do Controle Gamer Estilizado em SVG & CSS */}
      <div className="relative w-full max-w-3xl mx-auto p-6 sm:p-10 rounded-3xl bg-surface-low/95 border border-border/80 shadow-[0_12px_40px_rgba(0,0,0,0.6)] backdrop-blur-xl overflow-hidden">
        {/* Glow de fundo */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-accent-bright/5 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col items-center">
          {/* Gatilhos e Bumpers Superiores (LT, LB, RB, RT) */}
          <div className="w-full max-w-md flex items-center justify-between gap-4 mb-6">
            {/* Esquerda: LT & LB */}
            <div className="flex flex-col gap-2 flex-1">
              {/* LT */}
              <div className="flex items-center justify-between text-xs font-mono text-zinc-400">
                <span className={currentTriggers.lt > 0.05 ? 'text-cyan-400 font-bold' : ''}>LT (Gatilho)</span>
                <span className="text-[11px]">{Math.round(currentTriggers.lt * 100)}%</span>
              </div>
              <div className="h-2.5 w-full bg-surface-container rounded-full overflow-hidden border border-border">
                <div
                  className="h-full bg-gradient-to-r from-cyan-600 to-cyan-400 transition-all duration-75"
                  style={{ width: `${Math.min(100, currentTriggers.lt * 100)}%` }}
                />
              </div>

              {/* LB */}
              <div className={`py-1.5 px-3 rounded-lg border text-center text-xs font-mono font-bold transition-all ${
                currentButtons[4]
                  ? 'bg-zinc-200 text-black border-white shadow-[0_0_12px_rgba(255,255,255,0.6)] scale-95'
                  : 'bg-surface-default text-zinc-400 border-border'
              }`}>
                LB
              </div>
            </div>

            {/* Centro: Logo / LED Central de Alimentação */}
            <div className="flex flex-col items-center gap-1 px-4">
              <div className={`w-9 h-9 rounded-full border-2 flex items-center justify-center transition-all ${
                currentButtons[16]
                  ? 'bg-emerald-400 text-black border-white shadow-[0_0_16px_rgba(52,211,153,0.9)] scale-110'
                  : 'bg-surface-default border-zinc-700 text-emerald-400'
              }`}>
                <span className="text-sm font-gamer font-extrabold">GV</span>
              </div>
              <span className="text-[9px] font-mono text-zinc-500 uppercase tracking-widest">XInput</span>
            </div>

            {/* Direita: RB & RT */}
            <div className="flex flex-col gap-2 flex-1">
              {/* RT */}
              <div className="flex items-center justify-between text-xs font-mono text-zinc-400">
                <span className="text-[11px]">{Math.round(currentTriggers.rt * 100)}%</span>
                <span className={currentTriggers.rt > 0.05 ? 'text-cyan-400 font-bold' : ''}>RT (Gatilho)</span>
              </div>
              <div className="h-2.5 w-full bg-surface-container rounded-full overflow-hidden border border-border">
                <div
                  className="h-full bg-gradient-to-l from-cyan-600 to-cyan-400 transition-all duration-75 ml-auto"
                  style={{ width: `${Math.min(100, currentTriggers.rt * 100)}%` }}
                />
              </div>

              {/* RB */}
              <div className={`py-1.5 px-3 rounded-lg border text-center text-xs font-mono font-bold transition-all ${
                currentButtons[5]
                  ? 'bg-zinc-200 text-black border-white shadow-[0_0_12px_rgba(255,255,255,0.6)] scale-95'
                  : 'bg-surface-default text-zinc-400 border-border'
              }`}>
                RB
              </div>
            </div>
          </div>

          {/* Corpo Principal do Gamepad */}
          <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
            {/* Lado Esquerdo: Analógico Esquerdo (LS) + D-Pad */}
            <div className="flex flex-col items-center gap-6">
              {/* Analógico Esquerdo */}
              <div className="flex flex-col items-center">
                <div className="relative w-28 h-28 rounded-full bg-surface-default border-2 border-border shadow-inner flex items-center justify-center">
                  {/* Círculo de Deadzone */}
                  <div
                    className="absolute rounded-full border border-zinc-700/60 pointer-events-none"
                    style={{ width: `${deadzone * 100}%`, height: `${deadzone * 100}%` }}
                  />
                  {/* Crosshair */}
                  <div className="absolute w-full h-[1px] bg-zinc-800/80 pointer-events-none" />
                  <div className="absolute h-full w-[1px] bg-zinc-800/80 pointer-events-none" />

                  {/* Puck / Manche do Analógico */}
                  <div
                    className={`w-12 h-12 rounded-full border-2 flex items-center justify-center transition-transform duration-75 shadow-lg ${
                      currentButtons[10]
                        ? 'bg-accent-bright text-black border-white shadow-[0_0_15px_var(--accent-glow)]'
                        : 'bg-surface-high border-zinc-500 text-zinc-300'
                    }`}
                    style={{
                      transform: `translate(${currentAxes.lx * 34}px, ${currentAxes.ly * 34}px)`,
                    }}
                  >
                    <span className="text-[10px] font-mono font-bold">L3</span>
                  </div>
                </div>
                <span className="text-[11px] font-mono text-zinc-400 mt-2">
                  Esq: X: {currentAxes.lx.toFixed(2)} | Y: {currentAxes.ly.toFixed(2)}
                </span>
              </div>

              {/* D-Pad Direcional */}
              <div className="relative w-24 h-24">
                {/* UP */}
                <button
                  type="button"
                  tabIndex={-1}
                  className={`absolute top-0 left-8 w-8 h-8 rounded-t-md border flex items-center justify-center text-xs font-bold transition-all ${
                    currentButtons[12] ? 'bg-purple-500 text-white border-purple-300 shadow-[0_0_10px_rgba(168,85,247,0.8)]' : 'bg-surface-default border-border text-zinc-400'
                  }`}
                >
                  ▲
                </button>
                {/* DOWN */}
                <button
                  type="button"
                  tabIndex={-1}
                  className={`absolute bottom-0 left-8 w-8 h-8 rounded-b-md border flex items-center justify-center text-xs font-bold transition-all ${
                    currentButtons[13] ? 'bg-purple-500 text-white border-purple-300 shadow-[0_0_10px_rgba(168,85,247,0.8)]' : 'bg-surface-default border-border text-zinc-400'
                  }`}
                >
                  ▼
                </button>
                {/* LEFT */}
                <button
                  type="button"
                  tabIndex={-1}
                  className={`absolute top-8 left-0 w-8 h-8 rounded-l-md border flex items-center justify-center text-xs font-bold transition-all ${
                    currentButtons[14] ? 'bg-purple-500 text-white border-purple-300 shadow-[0_0_10px_rgba(168,85,247,0.8)]' : 'bg-surface-default border-border text-zinc-400'
                  }`}
                >
                  ◄
                </button>
                {/* RIGHT */}
                <button
                  type="button"
                  tabIndex={-1}
                  className={`absolute top-8 right-0 w-8 h-8 rounded-r-md border flex items-center justify-center text-xs font-bold transition-all ${
                    currentButtons[15] ? 'bg-purple-500 text-white border-purple-300 shadow-[0_0_10px_rgba(168,85,247,0.8)]' : 'bg-surface-default border-border text-zinc-400'
                  }`}
                >
                  ►
                </button>
                {/* Center Core */}
                <div className="absolute top-8 left-8 w-8 h-8 bg-surface-container border-y border-border" />
              </div>
            </div>

            {/* Centro: Back, Start e Informações de Calibração */}
            <div className="flex flex-col items-center justify-center gap-6 py-4">
              <div className="flex items-center gap-6">
                {/* Back / View */}
                <div className="flex flex-col items-center gap-1">
                  <div className={`w-8 h-8 rounded-full border flex items-center justify-center text-xs font-mono font-bold transition-all ${
                    currentButtons[8] ? 'bg-white text-black border-white shadow-[0_0_10px_rgba(255,255,255,0.8)] scale-95' : 'bg-surface-default border-border text-zinc-400'
                  }`}>
                    ⧉
                  </div>
                  <span className="text-[10px] font-mono text-zinc-400">Back</span>
                </div>

                {/* Start / Menu */}
                <div className="flex flex-col items-center gap-1">
                  <div className={`w-8 h-8 rounded-full border flex items-center justify-center text-xs font-mono font-bold transition-all ${
                    currentButtons[9] ? 'bg-white text-black border-white shadow-[0_0_10px_rgba(255,255,255,0.8)] scale-95' : 'bg-surface-default border-border text-zinc-400'
                  }`}>
                    ☰
                  </div>
                  <span className="text-[10px] font-mono text-zinc-400">Start</span>
                </div>
              </div>

              {/* Slider de Deadzone Interativo */}
              <div className="w-full max-w-[200px] flex flex-col gap-1.5 p-3 rounded-xl bg-surface-default/70 border border-border">
                <div className="flex items-center justify-between text-[11px] font-mono text-zinc-300">
                  <span className="flex items-center gap-1">
                    <Sliders className="w-3 h-3 text-accent-bright" />
                    <span>Deadzone</span>
                  </span>
                  <span className="font-bold text-accent-bright">{(deadzone * 100).toFixed(0)}%</span>
                </div>
                <input
                  type="range"
                  min="0.01"
                  max="0.25"
                  step="0.01"
                  value={deadzone}
                  onChange={(e) => setDeadzone(Number(e.target.value))}
                  aria-label="Ajustar deadzone dos analógicos"
                  className="w-full accent-emerald-400 cursor-pointer h-1.5 bg-surface-container rounded-lg"
                />
              </div>
            </div>

            {/* Lado Direito: Botões de Ação (A, B, X, Y) + Analógico Direito (RS) */}
            <div className="flex flex-col items-center gap-6">
              {/* Botões ABXY */}
              <div className="relative w-28 h-28">
                {/* Y (Topo - Âmbar) */}
                <div className={`absolute top-0 left-9 w-10 h-10 rounded-full border-2 flex items-center justify-center font-gamer font-extrabold text-sm transition-all ${
                  currentButtons[3]
                    ? 'bg-amber-400 text-black border-white shadow-[0_0_16px_rgba(245,158,11,0.9)] scale-95'
                    : 'bg-surface-default border-amber-500/40 text-amber-400'
                }`}>
                  Y
                </div>

                {/* X (Esquerda - Azul) */}
                <div className={`absolute top-9 left-0 w-10 h-10 rounded-full border-2 flex items-center justify-center font-gamer font-extrabold text-sm transition-all ${
                  currentButtons[2]
                    ? 'bg-blue-500 text-white border-white shadow-[0_0_16px_rgba(59,130,246,0.9)] scale-95'
                    : 'bg-surface-default border-blue-500/40 text-blue-400'
                }`}>
                  X
                </div>

                {/* B (Direita - Vermelho) */}
                <div className={`absolute top-9 right-0 w-10 h-10 rounded-full border-2 flex items-center justify-center font-gamer font-extrabold text-sm transition-all ${
                  currentButtons[1]
                    ? 'bg-rose-500 text-white border-white shadow-[0_0_16px_rgba(244,63,94,0.9)] scale-95'
                    : 'bg-surface-default border-rose-500/40 text-rose-400'
                }`}>
                  B
                </div>

                {/* A (Base - Verde Esmeralda) */}
                <div className={`absolute bottom-0 left-9 w-10 h-10 rounded-full border-2 flex items-center justify-center font-gamer font-extrabold text-sm transition-all ${
                  currentButtons[0]
                    ? 'bg-emerald-400 text-black border-white shadow-[0_0_16px_rgba(52,211,153,0.9)] scale-95'
                    : 'bg-surface-default border-emerald-500/40 text-emerald-400'
                }`}>
                  A
                </div>
              </div>

              {/* Analógico Direito */}
              <div className="flex flex-col items-center">
                <div className="relative w-28 h-28 rounded-full bg-surface-default border-2 border-border shadow-inner flex items-center justify-center">
                  <div
                    className="absolute rounded-full border border-zinc-700/60 pointer-events-none"
                    style={{ width: `${deadzone * 100}%`, height: `${deadzone * 100}%` }}
                  />
                  <div className="absolute w-full h-[1px] bg-zinc-800/80 pointer-events-none" />
                  <div className="absolute h-full w-[1px] bg-zinc-800/80 pointer-events-none" />

                  {/* Puck / Manche do Analógico */}
                  <div
                    className={`w-12 h-12 rounded-full border-2 flex items-center justify-center transition-transform duration-75 shadow-lg ${
                      currentButtons[11]
                        ? 'bg-accent-bright text-black border-white shadow-[0_0_15px_var(--accent-glow)]'
                        : 'bg-surface-high border-zinc-500 text-zinc-300'
                    }`}
                    style={{
                      transform: `translate(${currentAxes.rx * 34}px, ${currentAxes.ry * 34}px)`,
                    }}
                  >
                    <span className="text-[10px] font-mono font-bold">R3</span>
                  </div>
                </div>
                <span className="text-[11px] font-mono text-zinc-400 mt-2">
                  Dir: X: {currentAxes.rx.toFixed(2)} | Y: {currentAxes.ry.toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
