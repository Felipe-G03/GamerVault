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
    <header className="w-full bg-surface-low/95 backdrop-blur-xl border-b border-white/[0.04] select-none transition-colors duration-300 sticky top-0 z-30">
      {/* Top Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-3 pb-2 flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Sair / Logout */}
        <div className="flex items-center gap-2 self-start md:self-auto order-2 md:order-1">
          <button
            onClick={onLogout}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-rose-500/15 text-zinc-400 hover:text-rose-300 text-xs font-medium tracking-wide transition-colors cursor-pointer"
            title="Encerrar sessão"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sair</span>
          </button>
        </div>

        {/* Central Logo Gamer's Vault */}
        <div className="flex flex-col items-center text-center order-1 md:order-2 cursor-default">
          <div className="flex items-center gap-2">
            <Gamepad2 className="w-5 h-5 text-accent-bright" />
            <h1 className="text-lg sm:text-xl font-gamer font-extrabold tracking-widest text-white">
              Gamer's Vault
            </h1>
          </div>
          <div className="flex items-center gap-2 mt-0.5 text-[11px] font-mono text-zinc-400">
            <span>{profile?.nickname || 'Gamer'}</span>
          </div>
        </div>

        {/* Player de Trilha Sonora de Fundo (EA Trax) */}
        <div className="order-3 flex items-center justify-end">
          <BgmPlayer />
        </div>
      </div>

      {/* Navegação por Abas (Flat, sem caixas/bordas em volta de cada aba) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <nav className="flex items-center justify-center gap-1 pt-1 pb-2 overflow-x-auto scrollbar-none">
          {tabs.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`group relative flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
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

                <span className="tracking-wide">
                  {tab.label}
                </span>

                {tab.tag && (
                  <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded font-bold tracking-wider ${tab.id === "vaultlive" ? "bg-rose-500 text-white" : "bg-accent text-black"}`}>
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
      </div>
    </header>
  );
}