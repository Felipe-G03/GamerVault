import React, { useState } from 'react';
import { Minus, Square, X, Gamepad2, Rocket, Settings, RotateCw, Radio } from 'lucide-react';
import ThemeSelector from './ThemeSelector';

export default function TitleBar({ updateInfo, activeCast, onStopActiveCast, onOpenUpdateModal, onOpenSettings, onCheckUpdate }) {
  const isElectron = typeof window !== 'undefined' && window.electronAPI?.isElectron;
  const [isChecking, setIsChecking] = useState(false);

  const handleManualCheck = async (e) => {
    e.stopPropagation();
    if (isChecking) return;
    setIsChecking(true);
    try {
      await onCheckUpdate?.();
    } finally {
      setTimeout(() => setIsChecking(false), 800);
    }
  };

  const handleMinimize = () => {
    if (window.electronAPI) window.electronAPI.minimizeWindow();
  };

  const handleMaximize = () => {
    if (window.electronAPI) window.electronAPI.maximizeWindow();
  };

  const handleClose = () => {
    if (window.electronAPI) window.electronAPI.closeWindow();
  };

  return (
    <div
      className="w-full h-10 bg-surface-low/95 border-b border-white/[0.04] flex items-center justify-between px-4 select-none z-50 text-xs"
      style={{ WebkitAppRegion: isElectron ? 'drag' : 'default' }}
    >
      {/* Esquerda: Marca única & Versão */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <Gamepad2 className="w-4 h-4 text-accent-bright" />
          <span className="text-sm font-gamer font-bold text-white tracking-tight">
            Gamer's Vault
          </span>
        </div>
        <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-mono text-zinc-500">
          <span>v{typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '3.0.1'}</span>
          <button
            onClick={handleManualCheck}
            disabled={isChecking}
            className="p-1 rounded-md text-zinc-500 hover:text-accent-bright hover:bg-white/[0.05] transition-colors cursor-pointer"
            style={{ WebkitAppRegion: 'no-drag' }}
            title="Verificar atualizações"
          >
            <RotateCw className={`w-3 h-3 ${isChecking ? 'animate-spin text-accent-bright' : ''}`} />
          </button>
        </div>
      </div>

      {/* Centro: Live Ativa ou Aviso de Atualização */}
      <div className="flex items-center gap-2" style={{ WebkitAppRegion: 'no-drag' }}>
        {activeCast && (
          <button
            onClick={onStopActiveCast}
            className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/20 hover:bg-rose-500/35 text-rose-200 hover:text-white font-mono text-[10px] font-bold tracking-wider transition-colors cursor-pointer"
            title="Sua transmissão está ativa. Clique para encerrar imediatamente."
          >
            <Radio className="w-3 h-3 text-rose-400" />
            <span>AO VIVO: {activeCast.gameTitle || 'Gameplay'}</span>
            <span className="underline ml-1">ENCERRAR</span>
          </button>
        )}

        {updateInfo?.hasUpdate && !activeCast && (
          <button
            onClick={onOpenUpdateModal}
            className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-subtle hover:bg-accent/30 text-accent-bright font-mono text-[10px] font-bold tracking-wider transition-colors cursor-pointer"
            title="Nova versão disponível! Clique para atualizar."
          >
            <Rocket className="w-3 h-3" />
            <span>ATUALIZAÇÃO v{updateInfo.latestVersion} DISPONÍVEL</span>
          </button>
        )}
      </div>

      {/* Direita: Tema, Configurações e Controles da Janela */}
      <div className="flex items-center gap-2" style={{ WebkitAppRegion: 'no-drag' }}>
        <ThemeSelector />

        <button
          onClick={onOpenSettings}
          className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
          title="Configurações"
        >
          <Settings className="w-4 h-4" />
        </button>

        {isElectron && (
          <div className="flex items-center gap-0.5 pl-2 ml-1 border-l border-white/[0.06] -mr-1">
            <button
              onClick={handleMinimize}
              className="w-8 h-7 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/[0.06] rounded-md transition-colors cursor-pointer"
              title="Minimizar"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleMaximize}
              className="w-8 h-7 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/[0.06] rounded-md transition-colors cursor-pointer"
              title="Maximizar"
            >
              <Square className="w-3 h-3" />
            </button>
            <button
              onClick={handleClose}
              className="w-8 h-7 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-rose-600 rounded-md transition-colors cursor-pointer"
              title="Fechar"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}