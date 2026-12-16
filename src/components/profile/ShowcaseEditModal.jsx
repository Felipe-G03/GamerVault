import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Plus,
  Sparkles,
  Gamepad2,
  Search,
  Check,
  Globe,
  Link2,
  Loader2
} from 'lucide-react';
import { searchRawgGames } from '../../config/rawg';

const TITLE_PRESETS = [
  'Top Obras de Arte',
  'Nunca jogue esses',
  'Histórias inesquecíveis',
  'Melhores Soundtracks'
];

export default function ShowcaseEditModal({
  showcase,
  initialData,
  userGames = [],
  completedGames = [],
  onSave,
  onClose
}) {
  const sourceShowcase = showcase || initialData || null;
  const libraryGames = userGames.length > 0 ? userGames : completedGames;

  const [title, setTitle] = useState(sourceShowcase?.title || '');
  const [description, setDescription] = useState(sourceShowcase?.description || '');
  const [games, setGames] = useState(sourceShowcase?.games || []);
  const [sourceMode, setSourceMode] = useState('library'); // 'library' | 'rawg' | 'custom'
  const [searchQuery, setSearchQuery] = useState('');
  const [feedback, setFeedback] = useState('');

  // RAWG
  const [rawgResults, setRawgResults] = useState([]);
  const [isSearchingRawg, setIsSearchingRawg] = useState(false);
  const rawgTimeoutRef = useRef(null);

  // Manual Link
  const [customTitle, setCustomTitle] = useState('');
  const [customCover, setCustomCover] = useState('');

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    if (sourceMode !== 'rawg' || searchQuery.trim().length < 2) {
      setRawgResults([]);
      return;
    }
    if (rawgTimeoutRef.current) clearTimeout(rawgTimeoutRef.current);
    rawgTimeoutRef.current = setTimeout(async () => {
      setIsSearchingRawg(true);
      try {
        const res = await searchRawgGames(searchQuery.trim(), 1);
        const list = Array.isArray(res) ? res : res?.results || [];
        setRawgResults(list.slice(0, 12));
      } catch (err) {
        console.warn('Erro ao pesquisar no RAWG:', err);
      } finally {
        setIsSearchingRawg(false);
      }
    }, 400);
    return () => {
      if (rawgTimeoutRef.current) clearTimeout(rawgTimeoutRef.current);
    };
  }, [searchQuery, sourceMode]);

  const filteredLibrary = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = q
      ? libraryGames.filter((g) => g.title?.toLowerCase().includes(q))
      : libraryGames;
    return [...list].sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0));
  }, [libraryGames, searchQuery]);

  const isSelected = (gameTitle) =>
    games.some((g) => g.title?.toLowerCase() === gameTitle?.toLowerCase());

  const handleToggleGame = (gameData) => {
    setFeedback('');
    const existsIdx = games.findIndex(
      (g) => g.title?.toLowerCase() === gameData.title?.toLowerCase()
    );
    if (existsIdx >= 0) {
      setGames((prev) => prev.filter((_, i) => i !== existsIdx));
      return;
    }
    if (games.length >= 6) {
      setFeedback('Limite de 6 jogos por vitrine atingido.');
      return;
    }
    setGames((prev) => [
      ...prev,
      {
        id: gameData.id || `game_${Date.now()}`,
        title: gameData.title,
        coverUrl: gameData.coverUrl || gameData.imageUrl || gameData.background_image || '',
        rating: gameData.rating || 0,
        note: ''
      }
    ]);
  };

  const handleAddCustom = (e) => {
    e.preventDefault();
    if (!customTitle.trim()) return;
    if (games.length >= 6) {
      setFeedback('Limite de 6 jogos por vitrine atingido.');
      return;
    }
    handleToggleGame({
      id: `custom_${Date.now()}`,
      title: customTitle.trim(),
      coverUrl: customCover.trim()
    });
    setCustomTitle('');
    setCustomCover('');
  };

  const handleSubmit = () => {
    if (!title.trim()) {
      setFeedback('Dê um nome pra sua vitrine.');
      return;
    }
    if (games.length === 0) {
      setFeedback('Escolha pelo menos 1 jogo pra exibir.');
      return;
    }
    onSave({
      id: sourceShowcase?.id || `sc_${Date.now()}`,
      title: title.trim(),
      description: description.trim(),
      games
    });
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[130] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[88vh] rounded-3xl bg-surface-container flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header limpo */}
        <div className="px-6 py-4 flex items-center justify-between bg-black/25 shrink-0">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-accent-bright" />
            <h2 className="text-lg font-gamer font-extrabold text-white tracking-tight">
              {sourceShowcase ? 'Editar Vitrine' : 'Nova Vitrine'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-zinc-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Corpo 2 Colunas */}
        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Esquerda (5 cols): Nome, Descrição e os 6 Slots Visuais */}
          <div className="lg:col-span-5 space-y-5">
            <div className="space-y-2">
              <label className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                Nome da Vitrine
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setFeedback('');
                }}
                maxLength={42}
                placeholder="Ex: Top Obras de Arte"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-low text-sm text-white placeholder-zinc-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-bright/50"
              />
              <div className="flex flex-wrap gap-1.5">
                {TITLE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setTitle(preset)}
                    className="px-2 py-0.5 rounded-md bg-white/[0.05] hover:bg-white/[0.1] text-[10px] text-zinc-400 hover:text-white transition-colors cursor-pointer"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                Descrição curta (opcional)
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={80}
                placeholder="Uma frase sobre essa seleção..."
                className="w-full px-3.5 py-2 rounded-xl bg-surface-low text-xs text-white placeholder-zinc-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-bright/50"
              />
            </div>

            {/* Grid Visual de 6 Slots */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                <span>Jogos na Vitrine</span>
                <span className="text-accent-bright font-bold">{games.length}/6</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {Array.from({ length: 6 }).map((_, idx) => {
                  const g = games[idx];
                  if (!g) {
                    return (
                      <div
                        key={idx}
                        className="aspect-[16/10] rounded-xl bg-surface-low/60 flex items-center justify-center text-[11px] font-mono text-zinc-600"
                      >
                        #{idx + 1}
                      </div>
                    );
                  }
                  return (
                    <div
                      key={g.id || idx}
                      className="group relative aspect-[16/10] rounded-xl overflow-hidden bg-black"
                      title={g.title}
                    >
                      {g.coverUrl ? (
                        <img
                          src={g.coverUrl}
                          alt={g.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-surface-low text-[10px] text-zinc-400 p-1 text-center">
                          {g.title}
                        </div>
                      )}
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent p-1.5">
                        <div className="text-[9px] font-semibold text-white truncate">
                          {g.title}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setGames((prev) => prev.filter((_, i) => i !== idx))}
                        className="absolute top-1 right-1 w-5 h-5 rounded-md bg-black/80 text-zinc-300 hover:text-rose-400 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                        title="Remover"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Direita (7 cols): Seletor Limpo de Jogos */}
          <div className="lg:col-span-7 flex flex-col min-h-[320px] space-y-3">
            {/* Abas de fonte */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex p-1 rounded-xl bg-surface-low gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setSourceMode('library');
                    setSearchQuery('');
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-gamer font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                    sourceMode === 'library'
                      ? 'bg-accent-bright text-black'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Gamepad2 className="w-3.5 h-3.5" />
                  Meu Vault ({libraryGames.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSourceMode('rawg');
                    setSearchQuery('');
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-gamer font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                    sourceMode === 'rawg'
                      ? 'bg-accent-bright text-black'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5" />
                  Buscar Online
                </button>
                <button
                  type="button"
                  onClick={() => setSourceMode('custom')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-gamer font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                    sourceMode === 'custom'
                      ? 'bg-accent-bright text-black'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Link2 className="w-3.5 h-3.5" />
                  Manual
                </button>
              </div>
            </div>

            {/* Busca (para library e rawg) */}
            {sourceMode !== 'custom' && (
              <div className="relative">
                <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    sourceMode === 'library'
                      ? 'Filtrar jogos do seu Vault...'
                      : 'Digite o nome de qualquer jogo...'
                  }
                  className="w-full pl-10 pr-4 py-2 rounded-xl bg-surface-low text-xs text-white placeholder-zinc-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-bright/50"
                />
              </div>
            )}

            {/* Conteúdo do seletor */}
            {sourceMode === 'library' && (
              <div className="flex-1 max-h-[310px] overflow-y-auto pr-1">
                {filteredLibrary.length === 0 ? (
                  <div className="h-44 rounded-2xl bg-surface-low/50 flex items-center justify-center text-xs text-zinc-500 text-center px-4">
                    Nenhum jogo encontrado no seu Vault.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {filteredLibrary.map((g) => {
                      const active = isSelected(g.title);
                      return (
                        <button
                          key={g.id || g.title}
                          type="button"
                          onClick={() =>
                            handleToggleGame({
                              id: g.id,
                              title: g.title,
                              coverUrl: g.imageUrl,
                              rating: g.rating
                            })
                          }
                          className={`group relative aspect-[16/10] rounded-xl overflow-hidden text-left transition-all cursor-pointer ${
                            active
                              ? 'ring-2 ring-accent-bright scale-[0.98]'
                              : 'hover:ring-1 hover:ring-white/30'
                          }`}
                        >
                          {g.imageUrl ? (
                            <img
                              src={g.imageUrl}
                              alt={g.title}
                              loading="lazy"
                              className={`w-full h-full object-cover transition-transform duration-300 ${
                                active ? 'brightness-75' : 'group-hover:scale-105'
                              }`}
                            />
                          ) : (
                            <div className="w-full h-full bg-surface-low flex items-center justify-center text-[11px] text-zinc-500 p-2 text-center">
                              {g.title}
                            </div>
                          )}
                          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/50 to-transparent p-2">
                            <div className="text-[11px] font-gamer font-bold text-white truncate">
                              {g.title}
                            </div>
                          </div>
                          {active && (
                            <div className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-accent-bright text-black flex items-center justify-center shadow">
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {sourceMode === 'rawg' && (
              <div className="flex-1 max-h-[310px] overflow-y-auto pr-1">
                {isSearchingRawg ? (
                  <div className="h-44 flex items-center justify-center text-xs text-zinc-400 gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-accent-bright" />
                    Buscando jogos...
                  </div>
                ) : searchQuery.trim().length < 2 ? (
                  <div className="h-44 rounded-2xl bg-surface-low/50 flex items-center justify-center text-xs text-zinc-500 text-center px-4">
                    Digite pelo menos 2 letras para buscar qualquer jogo online.
                  </div>
                ) : rawgResults.length === 0 ? (
                  <div className="h-44 rounded-2xl bg-surface-low/50 flex items-center justify-center text-xs text-zinc-500">
                    Nenhum resultado encontrado.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {rawgResults.map((g) => {
                      const titleVal = g.name || g.title;
                      const coverVal = g.background_image || g.imageUrl || '';
                      const active = isSelected(titleVal);
                      return (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() =>
                            handleToggleGame({
                              id: `rawg_${g.id}`,
                              title: titleVal,
                              coverUrl: coverVal
                            })
                          }
                          className={`group relative aspect-[16/10] rounded-xl overflow-hidden text-left transition-all cursor-pointer ${
                            active
                              ? 'ring-2 ring-accent-bright scale-[0.98]'
                              : 'hover:ring-1 hover:ring-white/30'
                          }`}
                        >
                          {coverVal ? (
                            <img
                              src={coverVal}
                              alt={titleVal}
                              loading="lazy"
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          ) : (
                            <div className="w-full h-full bg-surface-low" />
                          )}
                          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/50 to-transparent p-2">
                            <div className="text-[11px] font-gamer font-bold text-white truncate">
                              {titleVal}
                            </div>
                          </div>
                          {active && (
                            <div className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-accent-bright text-black flex items-center justify-center shadow">
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {sourceMode === 'custom' && (
              <form onSubmit={handleAddCustom} className="p-4 rounded-2xl bg-surface-low space-y-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-mono uppercase text-zinc-400">
                    Nome do Jogo
                  </label>
                  <input
                    type="text"
                    required
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    placeholder="Ex: Chrono Trigger"
                    className="w-full px-3.5 py-2 rounded-xl bg-black/40 text-xs text-white placeholder-zinc-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-bright/50"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-mono uppercase text-zinc-400">
                    URL da Capa (opcional)
                  </label>
                  <input
                    type="url"
                    value={customCover}
                    onChange={(e) => setCustomCover(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3.5 py-2 rounded-xl bg-black/40 text-xs font-mono text-white placeholder-zinc-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-bright/50"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-gamer font-bold text-white cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Adicionar à Vitrine
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-black/25 flex items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-rose-400 font-medium truncate">
            {feedback}
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-xs font-gamer font-bold text-zinc-300 transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              className="px-5 py-2 rounded-xl bg-accent-bright hover:brightness-110 text-black text-xs font-gamer font-extrabold transition-all cursor-pointer"
            >
              Salvar Vitrine
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}