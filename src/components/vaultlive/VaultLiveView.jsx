import React, { useState, useEffect } from 'react';
import {
  Radio,
  Tv,
  Gamepad2,
  Users,
  Sliders,
  Zap,
  LogIn,
  Play,
  Eye,
  ShieldCheck,
  Sparkles,
  Info,
  Layers,
  ArrowRight,
  MonitorPlay
} from 'lucide-react';

import VaultPlayHostPanel from '../vaultplay/VaultPlayHostPanel';
import VaultPlayGuestPanel from '../vaultplay/VaultPlayGuestPanel';
import GamepadVisualizerHUD from '../vaultplay/GamepadVisualizerHUD';
import ViGEmBusModal from '../vaultplay/ViGEmBusModal';
import { listenToActiveCasts } from '../../services/vaultCastService';
import { useGamepadState } from '../../utils/gamepadManager';

export default function VaultLiveView({
  user,
  profile,
  games = [],
  initialRoomCode = '',
  onOpenVaultCast
}) {
  // Sub-abas: 'home' (transmissões + entrada rápida), 'host' (hospedar co-op), 'tester' (testar controle)
  const [activeSubTab, setActiveSubTab] = useState(initialRoomCode ? 'guest' : 'home');
  const [isViGEmModalOpen, setIsViGEmModalOpen] = useState(false);
  const [activeSession, setActiveSession] = useState(null);
  const [activeCasts, setActiveCasts] = useState([]);
  const [guestRoomCode, setGuestRoomCode] = useState(initialRoomCode || '');

  const { connectedPads, activePad } = useGamepadState();

  useEffect(() => {
    if (initialRoomCode) {
      setGuestRoomCode(initialRoomCode);
      setActiveSubTab('guest');
    }
  }, [initialRoomCode]);

  // Escuta transmissões ativas da guilda em tempo real
  useEffect(() => {
    const unsub = listenToActiveCasts((casts) => {
      setActiveCasts(casts || []);
    });
    return () => unsub();
  }, []);

  const handleJoinCoop = (e) => {
    e?.preventDefault();
    if (!guestRoomCode.trim()) return;
    setActiveSubTab('guest');
  };

  const subTabs = [
    { id: 'home', label: 'Central de Transmissões', icon: Tv, desc: 'Lives da guilda e acesso rápido' },
    { id: 'host', label: 'Hospedar VaultPlay Together', icon: Gamepad2, desc: 'Transmita seu jogo com controles virtuais para amigos' },
    { id: 'tester', label: 'Testar Controle', icon: Sliders, desc: 'HUD interativo e calibração' },
  ];

  return (
    <div className="w-full flex flex-col gap-6 animate-page-enter">
      {/* Hero Header Estilo Gamer HUD */}
      <div className="relative p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-surface-low via-surface-default to-surface-low border border-border shadow-[0_16px_50px_rgba(0,0,0,0.6)] overflow-hidden">
        {/* Glows Decorativos de Fundo */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-accent-bright/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
        <div className="absolute bottom-0 left-1/3 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-2xl bg-gradient-to-br from-accent-primary to-accent-bright text-black shadow-[0_0_24px_var(--accent-glow)]">
                <Radio className="w-7 h-7" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-gamer font-extrabold text-white tracking-wider flex items-center gap-3">
                  VaultLive
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-accent-bright text-black tracking-normal">
                    LIVES & CO-OP
                  </span>
                </h1>
                <p className="text-xs sm:text-sm text-zinc-300 font-sans mt-0.5">
                  Assista a transmissões ao vivo da guilda em tempo real ou jogue qualquer game local com amigos via VaultPlay Together (estilo Parsec).
                </p>
              </div>
            </div>
          </div>

          {/* Botões de Ação do Header */}
          <div className="flex items-center gap-2.5 flex-wrap self-stretch md:self-auto">
            <button
              type="button"
              onClick={() => onOpenVaultCast?.()}
              className="flex-1 md:flex-initial flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-black font-gamer font-extrabold text-xs tracking-wider transition-all shadow-[0_0_20px_rgba(16,185,129,0.3)] active-press cursor-pointer whitespace-nowrap"
            >
              <Radio className="w-4 h-4 animate-pulse" />
              <span>Iniciar Transmissão</span>
            </button>

            <button
              type="button"
              onClick={() => setIsViGEmModalOpen(true)}
              className="flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-surface-high hover:bg-surface-higher border border-border text-xs font-gamer font-bold text-zinc-200 transition-all active-press cursor-pointer whitespace-nowrap justify-center"
              title="Informações sobre o driver de controle virtual"
            >
              <ShieldCheck className="w-4 h-4 text-accent-bright" />
              <span>Driver ViGEm</span>
            </button>
          </div>
        </div>

        {/* Sub-Tabs Navigation (Segmented Switcher) */}
        <div className="relative z-10 flex items-center gap-2 mt-6 pt-5 border-t border-border/80 overflow-x-auto scrollbar-none">
          {subTabs.map(tab => {
            const Icon = tab.icon;
            const isActive = activeSubTab === tab.id || (tab.id === 'home' && activeSubTab === 'guest');
            return (
              <button
                key={tab.id}
                onClick={() => {
                  if (tab.id === 'home' && activeSubTab === 'guest') {
                    // Mantém na sub-aba guest ou volta para a home se clicar
                    setActiveSubTab('home');
                  } else {
                    setActiveSubTab(tab.id);
                  }
                }}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-gamer font-bold tracking-wide transition-all whitespace-nowrap active-press cursor-pointer ${
                  isActive
                    ? 'bg-accent-bright text-black shadow-[0_0_16px_var(--accent-glow)]'
                    : 'bg-surface/80 hover:bg-surface-high text-zinc-300 border border-border/60 hover:border-white/10'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-black' : 'text-zinc-400'}`} />
                <span>{tab.label}</span>
                {tab.id === 'home' && activeCasts.length > 0 && (
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse ml-1" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Conteúdo da Sub-Aba Ativa */}
      <div className="w-full">
        {activeSubTab === 'home' && (
          <div className="w-full space-y-6">
            {/* Bloco de Entrada Rápida no VaultPlay Together via Código */}
            <div className="p-6 rounded-3xl bg-gradient-to-r from-surface-default via-surface-high to-surface-default border border-border shadow-xl flex flex-col lg:flex-row items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className="p-3.5 rounded-2xl bg-cyan-500/20 border border-cyan-500/40 text-cyan-400 shrink-0">
                  <Gamepad2 className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-gamer font-bold text-white">
                      Jogar com Amigo (VaultPlay Together)
                    </h3>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 uppercase">
                      Co-op P2P
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 font-sans mt-0.5">
                    Recebeu um código de convite de um amigo? Cole abaixo para entrar na sessão e jogar usando seu próprio controle.
                  </p>
                </div>
              </div>

              {/* Form de Conexão Rápida */}
              <form onSubmit={handleJoinCoop} className="flex items-center gap-2 w-full lg:w-auto">
                <input
                  type="text"
                  maxLength={7}
                  placeholder="VP-XXXX"
                  value={guestRoomCode}
                  onChange={(e) => setGuestRoomCode(e.target.value.toUpperCase())}
                  className="w-36 text-center py-2.5 px-3 rounded-xl bg-surface-low border border-border focus:border-cyan-400 text-sm font-gamer font-extrabold tracking-widest text-white uppercase transition-all"
                />
                <button
                  type="submit"
                  disabled={!guestRoomCode.trim()}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-gamer font-extrabold text-xs tracking-wider transition-all shadow-[0_0_15px_rgba(6,182,212,0.3)] active-press cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>Conectar e Jogar</span>
                </button>
              </form>
            </div>

            {/* SEÇÃO PRINCIPAL: Transmissões ao Vivo na Guilda */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
                  <h3 className="font-gamer font-bold text-lg text-white">
                    Transmissões ao Vivo na Guilda
                  </h3>
                  <span className="text-xs font-mono text-zinc-400">
                    ({activeCasts.length} ativa{activeCasts.length !== 1 ? 's' : ''})
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenVaultCast?.()}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface hover:bg-surface-high border border-border text-xs font-mono text-accent-bright transition-all active-press cursor-pointer"
                >
                  <MonitorPlay className="w-3.5 h-3.5" />
                  <span>Abrir Minha Live</span>
                </button>
              </div>

              {activeCasts.length > 0 ? (
                /* Grade de Transmissões Ativas */
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {activeCasts.map((cast) => (
                    <div
                      key={cast.id}
                      className="group relative p-4 rounded-3xl bg-surface-default/80 hover:bg-surface-default border border-border hover:border-emerald-500/40 transition-all shadow-lg flex flex-col justify-between gap-4"
                    >
                      {/* Miniatura do Jogo / Preview */}
                      <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-black border border-white/5 flex items-center justify-center">
                        {cast.gameImage ? (
                          <img
                            src={cast.gameImage}
                            alt={cast.gameTitle}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-surface-low to-surface-high text-zinc-500">
                            <Gamepad2 className="w-8 h-8 text-accent-bright/50" />
                            <span className="text-xs font-gamer font-bold text-zinc-400">
                              {cast.gameTitle || 'Gameplay'}
                            </span>
                          </div>
                        )}

                        {/* Badge de AO VIVO */}
                        <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-rose-500/90 text-white text-[10px] font-mono font-extrabold flex items-center gap-1.5 shadow-md">
                          <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                          <span>AO VIVO</span>
                        </div>

                        {/* Badge de Resolução */}
                        <div className="absolute top-3 right-3 px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-md border border-white/10 text-[10px] font-mono text-zinc-300">
                          {cast.resolution || '720p'} @ {cast.fps || 60}fps
                        </div>
                      </div>

                      {/* Informações da Live */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <h4 className="font-gamer font-bold text-base text-white line-clamp-1 group-hover:text-accent-bright transition-colors">
                            {cast.gameTitle || 'Transmissão ao Vivo'}
                          </h4>
                        </div>

                        <div className="flex items-center justify-between text-xs font-mono text-zinc-400">
                          <span>Piloto: <strong className="text-zinc-200">{cast.pilotName || 'Membro'}</strong></span>
                          <span className="flex items-center gap-1 text-emerald-400">
                            <Eye className="w-3.5 h-3.5" />
                            <span>{cast.viewerCount || 0} assistindo</span>
                          </span>
                        </div>
                      </div>

                      {/* Botão Assistir */}
                      <button
                        type="button"
                        onClick={() => onOpenVaultCast?.(cast.id)}
                        className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-500/20 hover:bg-emerald-500 text-emerald-300 hover:text-black font-gamer font-extrabold text-xs tracking-wider transition-all border border-emerald-500/30 active-press cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Assistir ao Vivo</span>
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                /* Estado Vazio: Nenhuma Live Ativa */
                <div className="p-8 sm:p-12 rounded-3xl bg-surface-default/40 border border-border/80 flex flex-col items-center justify-center text-center gap-4">
                  <div className="w-16 h-16 rounded-3xl bg-surface-high border border-border flex items-center justify-center text-zinc-500">
                    <Tv className="w-8 h-8" />
                  </div>
                  <div className="space-y-1 max-w-sm">
                    <h4 className="font-gamer font-bold text-base text-white">
                      Nenhuma transmissão ativa no momento
                    </h4>
                    <p className="text-xs text-zinc-400 font-sans">
                      Seja o primeiro a transmitir para os membros da guilda ou inicie uma sala de VaultPlay Together para jogar junto com amigos!
                    </p>
                  </div>

                  <div className="flex items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => onOpenVaultCast?.()}
                      className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent-bright hover:bg-accent-bright/90 text-black font-gamer font-extrabold text-xs tracking-wider transition-all shadow-[0_0_15px_var(--accent-glow)] active-press cursor-pointer"
                    >
                      <Radio className="w-4 h-4" />
                      <span>Transmitir Agora</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveSubTab('host')}
                      className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface hover:bg-surface-high border border-border text-xs font-gamer font-bold text-zinc-300 transition-all active-press cursor-pointer"
                    >
                      <Gamepad2 className="w-4 h-4 text-cyan-400" />
                      <span>Hospedar VaultPlay Together</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Sub-Aba: Painel do Convidado Conectado via Código */}
        {activeSubTab === 'guest' && (
          <VaultPlayGuestPanel
            user={user}
            profile={profile}
            initialRoomCode={guestRoomCode}
            onGoToTester={() => setActiveSubTab('tester')}
          />
        )}

        {/* Sub-Aba: Hospedar VaultPlay Together */}
        {activeSubTab === 'host' && (
          <VaultPlayHostPanel
            user={user}
            profile={profile}
            games={games}
            onOpenViGEmGuide={() => setIsViGEmModalOpen(true)}
            activeSession={activeSession}
            setActiveSession={setActiveSession}
          />
        )}

        {/* Sub-Aba: Testar Controle */}
        {activeSubTab === 'tester' && (
          <GamepadVisualizerHUD />
        )}
      </div>

      {/* Modal Explicativo ViGEmBus */}
      {isViGEmModalOpen && (
        <ViGEmBusModal onClose={() => setIsViGEmModalOpen(false)} />
      )}
    </div>
  );
}
