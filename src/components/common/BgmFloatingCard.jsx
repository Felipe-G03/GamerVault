import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Disc3,
  Play,
  Pause,
  SkipForward,
  Shuffle,
  Search,
  Music2,
  RefreshCw,
  Folder
} from 'lucide-react';

export default function BgmFloatingCard({
  isOpen,
  onClose,
  collections = ['All'],
  selectedCollection = 'All',
  onSelectCollection,
  tracks = [],
  currentTrack,
  isPlaying,
  isShuffle,
  onToggleShuffle,
  onPlayTrack,
  onTogglePlay,
  onNextTrack,
  onSyncGithub,
  isSyncing
}) {
  const [searchFilter, setSearchFilter] = useState('');

  if (!isOpen || typeof document === 'undefined') return null;

  const filteredTracks = tracks.filter((t) => {
    if (!searchFilter.trim()) return true;
    const term = searchFilter.toLowerCase();
    return (
      t.title?.toLowerCase().includes(term) ||
      t.artist?.toLowerCase().includes(term) ||
      t.collection?.toLowerCase().includes(term)
    );
  });

  return createPortal(
    <div
      className="fixed inset-0 z-[9990]"
      onClick={onClose}
    >
      <div
        className="fixed top-[98px] right-5 sm:right-8 z-[9995] w-[360px] sm:w-[400px] max-h-[calc(100vh-140px)] flex flex-col rounded-2xl bg-surface-container/98 shadow-[0_24px_60px_rgba(0,0,0,0.85)] backdrop-blur-xl text-white select-none animate-in fade-in slide-in-from-top-2 duration-150 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Limpo */}
        <div className="px-4 py-3.5 bg-surface-low flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-xl bg-accent-subtle text-accent-bright shrink-0">
              <Music2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-gamer font-bold text-sm text-white leading-tight truncate">
                Trilhas Sonoras
              </h3>
              <p className="text-[11px] text-zinc-400 font-mono">
                {tracks.length} {tracks.length === 1 ? 'faixa' : 'faixas'} • {selectedCollection === 'All' ? 'Todos os álbuns' : selectedCollection}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onToggleShuffle}
              className={`p-2 rounded-lg transition-colors cursor-pointer ${
                isShuffle
                  ? 'bg-accent-subtle text-accent-bright'
                  : 'text-zinc-400 hover:text-white hover:bg-white/[0.06]'
              }`}
              title={isShuffle ? 'Aleatório ativado' : 'Ativar aleatório'}
            >
              <Shuffle className="w-3.5 h-3.5" />
            </button>

            {onSyncGithub && (
              <button
                type="button"
                onClick={onSyncGithub}
                disabled={isSyncing}
                className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors disabled:opacity-40 cursor-pointer"
                title="Sincronizar biblioteca de músicas"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-accent-bright' : ''}`} />
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
              title="Fechar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Faixa Atual (Now Playing) */}
        {currentTrack && (
          <div className="px-4 py-3 bg-white/[0.03] flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onTogglePlay}
                className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                  isPlaying
                    ? 'bg-accent text-black hover:bg-accent-bright'
                    : 'bg-white/[0.08] text-white hover:bg-white/[0.14]'
                }`}
                title={isPlaying ? 'Pausar' : 'Tocar'}
              >
                {isPlaying ? (
                  <Pause className="w-4 h-4 fill-current" />
                ) : (
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                )}
              </button>
              {onNextTrack && (
                <button
                  type="button"
                  onClick={onNextTrack}
                  className="w-8 h-8 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] text-zinc-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                  title="Passar para a próxima música"
                >
                  <SkipForward className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono uppercase tracking-wider text-accent-bright font-bold">
                  {isPlaying ? 'Tocando agora' : 'Pausado'}
                </span>
                {currentTrack.collection && (
                  <span className="text-[10px] font-mono text-zinc-500 truncate">
                    • {currentTrack.collection}
                  </span>
                )}
              </div>
              <div className="text-sm font-gamer font-bold text-white truncate">
                {currentTrack.title}
              </div>
              <div className="text-xs text-zinc-400 truncate">
                {currentTrack.artist}
              </div>
            </div>

            {isPlaying && (
              <div className="flex items-end gap-0.5 h-4 shrink-0 pr-1">
                <span className="w-1 bg-accent-bright rounded-full animate-eq-1" />
                <span className="w-1 bg-accent-bright rounded-full animate-eq-2" />
                <span className="w-1 bg-accent-bright rounded-full animate-eq-3" />
                <span className="w-1 bg-accent-bright rounded-full animate-eq-4" />
              </div>
            )}
          </div>
        )}

        {/* Seletor de Álbuns / Coleções */}
        {collections.length > 1 && (
          <div className="px-4 pt-3 pb-2 shrink-0 space-y-2">
            <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-zinc-500">
              <Folder className="w-3 h-3" />
              <span>Álbuns</span>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
              {collections.map((col) => {
                const active = selectedCollection === col;
                return (
                  <button
                    key={col}
                    type="button"
                    onClick={() => onSelectCollection?.(col)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'bg-accent text-black font-bold'
                        : 'bg-white/[0.05] hover:bg-white/[0.1] text-zinc-300 hover:text-white'
                    }`}
                  >
                    {col === 'All' ? 'Todos' : col}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Busca de Faixas */}
        <div className="px-4 py-2 shrink-0">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              placeholder="Buscar música ou artista..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-surface-low text-xs text-white placeholder-zinc-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-bright/50"
            />
          </div>
        </div>

        {/* Lista de Músicas */}
        <div className="flex-1 overflow-y-auto px-2 pb-3 space-y-0.5">
          {filteredTracks.length === 0 ? (
            <div className="py-10 text-center text-xs text-zinc-500">
              Nenhuma música encontrada.
            </div>
          ) : (
            filteredTracks.map((track, idx) => {
              const isCurrent = Boolean(
                currentTrack &&
                ((currentTrack.id && track.id && currentTrack.id === track.id) ||
                  (currentTrack.title && track.title && currentTrack.title === track.title && currentTrack.collection === track.collection))
              );
              return (
                <button
                  key={`${track.url || track.title}_${idx}`}
                  type="button"
                  onClick={() => (isCurrent ? onTogglePlay?.() : onPlayTrack?.(track))}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-left transition-colors cursor-pointer group ${
                    isCurrent
                      ? 'bg-accent-subtle text-accent-bright'
                      : 'hover:bg-white/[0.05] text-zinc-200'
                  }`}
                >
                  <div className="w-6 flex items-center justify-center shrink-0 text-[11px] font-mono">
                    {isCurrent && isPlaying ? (
                      <Disc3 className="w-4 h-4 text-accent-bright animate-spin" style={{ animationDuration: '3s' }} />
                    ) : (
                      <span className={isCurrent ? 'text-accent-bright font-bold' : 'text-zinc-500 group-hover:text-white'}>
                        {idx + 1}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className={`text-xs font-semibold truncate ${isCurrent ? 'text-accent-bright' : 'text-white'}`}>
                      {track.title}
                    </div>
                    <div className="text-[11px] text-zinc-400 truncate">
                      {track.artist || 'Desconhecido'}
                    </div>
                  </div>

                  {selectedCollection === 'All' && track.collection && (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-white/[0.05] text-zinc-400 shrink-0 max-w-[90px] truncate">
                      {track.collection}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}