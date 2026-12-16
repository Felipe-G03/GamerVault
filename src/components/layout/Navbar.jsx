import React from 'react';
import { Gamepad2, Layers, Dices, BadgePercent, PlusCircle, Users, BarChart3, User, LogOut, Radio, Trophy } from 'lucide-react';
import BgmPlayer from '../common/BgmPlayer';

export default function Navbar({ activeTab, setActiveTab, profile, onLogout, challengePot = null }) {
  const tabs = [
    { id: 'vault', label: 'Vault', icon: Gamepad2 },
    { id: 'adicionar', label: 'Adicionar', icon: PlusCircle },
    { id: 'hub', label: 'HUB', icon: Layers },
    { id: 'vaultlive', label: 'VaultLive', icon: Radio, tag: 'LIVE' },
    { id: 'guilda', label: 'Guilda', icon: Users },
    { id: 'desafio2027', label: 'Desafio 2027', icon: Trophy, tag: challengePot !== null ? ('R$ ' + challengePot) : '2027' },
    { id: 'estatisticas', label: 'Estatísticas', icon: BarChart3 },
    { id: 'perfil', label: 'Perfil', icon: User },
    { id: 'roleta', label: 'Roleta', icon: Dices },
    { id: 'ofertas', label: 'Ofertas', icon: BadgePercent, tag: 'PROMO' },
  ];

  return (
    <header className="w-full bg-surface-low/90 backdrop-blur-xl border-b border-white/[0.04] select-none transition-colors duration-300 sticky top-0 z-30">
      <div className="max-w-[1560px] mx-auto px-5 sm:px-8 lg:px-10 py-2 flex items-center justify-between gap-4">
        {/* Abas de Navegação */}
        <nav className="flex items-center gap-1 overflow-x-auto scrollbar-none">
          {tabs.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`group relative flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-white/[0.08] text-white'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04]'
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 transition-colors ${
                    isActive ? 'text-accent-bright' : 'text-zinc-500 group-hover:text-zinc-300'
                  }`}
                />

                <span>{tab.label}</span>

                {tab.tag && (
                  <span
                    className={`text-[9px] font-mono px-1.5 py-0.5 rounded font-bold tracking-wider ${
                      tab.id === 'vaultlive' ? 'bg-rose-500 text-white' : 'bg-accent text-black'
                    }`}
                  >
                    {tab.tag}
                  </span>
                )}

                {isActive && (
                  <span className="absolute bottom-0 left-2.5 right-2.5 h-0.5 rounded-full bg-accent-bright" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Direita: BGM Player + Usuário + Sair */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="hidden lg:flex items-center">
            <BgmPlayer />
          </div>

          <div className="hidden md:flex items-center gap-2 pl-2.5 border-l border-white/[0.06]">
            <button
              type="button"
              onClick={() => setActiveTab('perfil')}
              className="text-xs font-medium text-zinc-300 hover:text-white transition-colors cursor-pointer max-w-[110px] truncate"
              title="Ir para meu Perfil"
            >
              {profile?.nickname || 'Gamer'}
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-300 hover:bg-rose-500/15 transition-colors cursor-pointer"
              title="Sair da conta"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}