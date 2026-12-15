import React, { useState } from 'react';
import {
  Gamepad2,
  Users,
  Radio,
  Sliders,
  Sparkles,
  Cpu,
  Trophy,
  ShieldCheck,
  Zap,
  Info,
  Tv
} from 'lucide-react';

import VaultPlayHostPanel from './VaultPlayHostPanel';
import VaultPlayGuestPanel from './VaultPlayGuestPanel';
import GamepadVisualizerHUD from './GamepadVisualizerHUD';
import ViGEmBusModal from './ViGEmBusModal';

export default function VaultPlayView({ user, profile, games = [], initialRoomCode = '' }) {
  const [activeSubTab, setActiveSubTab] = useState(initialRoomCode ? 'guest' : 'host');
  const [isViGEmModalOpen, setIsViGEmModalOpen] = useState(false);
  const [activeSession, setActiveSession] = useState(null);

  React.useEffect(() => {
    if (initialRoomCode) {
      setActiveSubTab('guest');
    }
  }, [initialRoomCode]);

  const subTabs = [
    { id: 'host', label: 'Hospedar Sessão', icon: Radio, desc: 'Transmita seu jogo e receba controles' },
    { id: 'guest', label: 'Entrar em Sala', icon: Users, desc: 'Jogue no PC de um amigo' },
    { id: 'tester', label: 'Testar Controle', icon: Gamepad2, desc: 'HUD interativo e calibração' },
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
                <Gamepad2 className="w-7 h-7" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-gamer font-extrabold text-white tracking-wider flex items-center gap-3">
                  VaultPlay Together
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-accent-bright text-black tracking-normal">
                    CO-OP
                  </span>
                </h1>
                <p className="text-xs sm:text-sm text-zinc-300 font-sans mt-0.5">
                  Jogue qualquer game local com amigos pela internet via transmissão P2P e controles virtuais (estilo Parsec / Steam Remote Play).
                </p>
              </div>
            </div>
          </div>

          {/* Botão de Documentação do Driver */}
          <button
            type="button"
            onClick={() => setIsViGEmModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-surface-high hover:bg-surface-higher border border-border hover:border-accent-bright/50 text-xs font-gamer font-bold text-zinc-200 transition-all active-press cursor-pointer whitespace-nowrap self-stretch md:self-auto justify-center"
          >
            <ShieldCheck className="w-4 h-4 text-accent-bright" />
            <span>Como Funciona o Driver?</span>
          </button>
        </div>

        {/* Sub-Tabs Navigation (Segmented Switcher) */}
        <div className="relative z-10 flex items-center gap-2 mt-6 pt-5 border-t border-border/80 overflow-x-auto scrollbar-none">
          {subTabs.map(tab => {
            const Icon = tab.icon;
            const isActive = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveSubTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-gamer font-bold tracking-wide transition-all whitespace-nowrap active-press cursor-pointer ${
                  isActive
                    ? 'bg-accent-bright text-black shadow-[0_0_16px_var(--accent-glow)]'
                    : 'bg-surface/80 hover:bg-surface-high text-zinc-300 border border-border/60 hover:border-white/10'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-black' : 'text-zinc-400'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Conteúdo da Sub-Aba Ativa */}
      <div className="w-full">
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

        {activeSubTab === 'guest' && (
          <VaultPlayGuestPanel
            user={user}
            profile={profile}
            initialRoomCode={initialRoomCode}
            onGoToTester={() => setActiveSubTab('tester')}
          />
        )}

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
