import React, { useState, useMemo } from 'react';
import {
  Search,
  ArrowUpDown,
  Filter,
  Plus,
  Gamepad2,
  SlidersHorizontal,
  FolderOpen,
  Calendar,
  Clock,
  Star,
  Bookmark,
  ChevronDown,
  ChevronUp,
  Ban
} from 'lucide-react';
import GameCard from './GameCard';
import FullBleedArtBanner from '../common/FullBleedArtBanner';
import GameExpandedModal from './GameExpandedModal';
import { isWishlist, isFinished, isDropped } from '../../utils/gameUtils';

export { isWishlist, isFinished, isDropped };

export default function VaultView({ games = [], onAddGameClick, onEditGame, onDeleteGame }) {
  const [selectedGame, setSelectedGame] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('Finalizado'); // 'Finalizado', 'Desejo', 'Dropado', 'Todos'
  const [sortBy, setSortBy] = useState('dateFinished'); // 'dateFinished' como padrão, 'rating', 'playtime', 'title'
  const [sortOrder, setSortOrder] = useState('desc'); // 'asc' ou 'desc'
  const [collapsedYears, setCollapsedYears] = useState({});

  const filterOptions = [
    { id: 'Finalizado', label: 'Finalizados' },
    { id: 'Desejo', label: 'Lista de Desejos' },
    { id: 'Dropado', label: 'Dropados' },
    { id: 'Todos', label: 'Todos os Jogos' }
  ];

  // Extrai o ano ou categoria do jogo
  const getGameCategory = (game) => {
    if (isDropped(game.status)) {
      return 'Dropados / Abandonados';
    }
    if (isWishlist(game.status)) {
      return 'Lista de Desejos';
    }
    if (game.dateFinished) {
      const match = game.dateFinished.match(/^(\d{4})/);
      if (match) return match[1];
    }
    if (game.createdAt?.toDate) {
      return String(game.createdAt.toDate().getFullYear());
    }
    return 'Sem Ano Definido';
  };

  // Filtra os jogos
  const filteredGames = useMemo(() => {
    return games.filter(game => {
      let matchesStatus = true;
      if (statusFilter === 'Finalizado') {
        matchesStatus = isFinished(game.status);
      } else if (statusFilter === 'Desejo') {
        matchesStatus = isWishlist(game.status);
      } else if (statusFilter === 'Dropado') {
        matchesStatus = isDropped(game.status);
      }

      const matchesSearch =
        !searchTerm ||
        game.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        game.genre?.toLowerCase().includes(searchTerm.toLowerCase());

      return matchesStatus && matchesSearch;
    });
  }, [games, statusFilter, searchTerm]);

  // Helpers robustos de conversão para ordenação e métricas
  const parsePlaytimeNumber = (val) => {
    if (typeof val === 'number') return isNaN(val) ? 0 : val;
    if (!val) return 0;
    const cleanStr = String(val).trim().replace(',', '.').replace(/[^0-9.]/g, '');
    const num = parseFloat(cleanStr);
    return isNaN(num) ? 0 : num;
  };

  const parseNumberValue = (val) => {
    if (typeof val === 'number') return isNaN(val) ? 0 : val;
    if (!val) return 0;
    const cleanStr = String(val).trim().replace(',', '.').replace(/[^0-9.-]/g, '');
    const num = parseFloat(cleanStr);
    return isNaN(num) ? 0 : num;
  };

  const parseGameDate = (g) => {
    if (g.dateFinished) {
      const d = new Date(g.dateFinished).getTime();
      if (!isNaN(d)) return d;
    }
    if (g.createdAt?.toDate) {
      return g.createdAt.toDate().getTime();
    }
    if (g.createdAt?.seconds) {
      return g.createdAt.seconds * 1000;
    }
    return 0;
  };

  // Comparador unificado para jogos
  const compareGames = (a, b) => {
    let valueA, valueB;

    if (sortBy === 'playtime') {
      valueA = parsePlaytimeNumber(a.playtime);
      valueB = parsePlaytimeNumber(b.playtime);
    } else if (sortBy === 'rating' || sortBy === 'metacritic') {
      valueA = parseNumberValue(a[sortBy]);
      valueB = parseNumberValue(b[sortBy]);
    } else if (sortBy === 'dateFinished') {
      valueA = parseGameDate(a);
      valueB = parseGameDate(b);
    } else if (sortBy === 'title') {
      valueA = (a.title || '').trim().toLowerCase();
      valueB = (b.title || '').trim().toLowerCase();
    } else {
      valueA = a[sortBy] || '';
      valueB = b[sortBy] || '';
    }

    if (sortOrder === 'desc') {
      return valueA < valueB ? 1 : valueA > valueB ? -1 : 0;
    } else {
      return valueA > valueB ? 1 : valueA < valueB ? -1 : 0;
    }
  };

  // Agrupa os jogos por ano/coleção apenas quando a ordenação for por Data de Conclusão
  const yearGroups = useMemo(() => {
    if (sortBy !== 'dateFinished') return [];

    const groups = {};

    filteredGames.forEach(game => {
      const category = getGameCategory(game);
      if (!groups[category]) {
        groups[category] = {
          category,
          games: [],
          totalHours: 0,
          totalScore: 0,
          ratedCount: 0
        };
      }
      groups[category].games.push(game);

      const hours = parsePlaytimeNumber(game.playtime);
      groups[category].totalHours += hours;

      const score = parseNumberValue(game.rating);
      if (score > 0) {
        groups[category].totalScore += score;
        groups[category].ratedCount += 1;
      }
    });

    // Ordena os jogos dentro de cada grupo
    Object.values(groups).forEach(grp => {
      grp.totalHours = Math.round(grp.totalHours * 10) / 10;
      grp.games.sort(compareGames);
    });

    // Ordenação dos cabeçalhos
    return Object.values(groups).sort((a, b) => {
      if (a.category === 'Lista de Desejos') return -1;
      if (b.category === 'Lista de Desejos') return 1;
      if (a.category === 'Dropados / Abandonados') return 1;
      if (b.category === 'Dropados / Abandonados') return -1;
      if (a.category === 'Sem Ano Definido') return 1;
      if (b.category === 'Sem Ano Definido') return -1;
      return sortOrder === 'desc'
        ? b.category.localeCompare(a.category)
        : a.category.localeCompare(b.category);
    });
  }, [filteredGames, sortBy, sortOrder]);

  // Lista unificada ordenada globalmente (usada para Tempo de Jogo, Nota, Título, Metacritic)
  const sortedUnifiedGames = useMemo(() => {
    if (sortBy === 'dateFinished') return [];
    return [...filteredGames].sort(compareGames);
  }, [filteredGames, sortBy, sortOrder]);

  // Métricas gerais para exibição no cabeçalho unificado
  const globalStats = useMemo(() => {
    let totalHours = 0;
    let totalScore = 0;
    let ratedCount = 0;

    filteredGames.forEach(g => {
      totalHours += parsePlaytimeNumber(g.playtime);
      const score = parseNumberValue(g.rating);
      if (score > 0) {
        totalScore += score;
        ratedCount++;
      }
    });

    return {
      totalHours: Math.round(totalHours * 10) / 10,
      avgRating: ratedCount > 0 ? (totalScore / ratedCount).toFixed(1) : '-'
    };
  }, [filteredGames]);

  const toggleSortOrder = () => {
    setSortOrder(prev => (prev === 'asc' ? 'desc' : 'asc'));
  };

  const toggleYearCollapse = (category) => {
    setCollapsedYears(prev => ({
      ...prev,
      [category]: !prev[category]
    }));
  };

  const getSortLabel = () => {
    switch (sortBy) {
      case 'rating': return 'Nota Pessoal';
      case 'playtime': return 'Tempo de Jogo';
      case 'title': return 'Título (A-Z)';
      case 'metacritic': return 'Metacritic';
      default: return 'Data';
    }
  };

  return (
    <div className="space-y-6">
      <FullBleedArtBanner variant="aurora" images={[...games].filter(g => g.imageUrl).sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0)).slice(0, 18).map(g => g.imageUrl)}>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl sm:text-4xl font-gamer font-extrabold text-white tracking-tight">
              Meu Vault
            </h2>
            <p className="text-xs sm:text-sm text-zinc-300 mt-1">
              {games.length} {games.length === 1 ? 'jogo registrado' : 'jogos registrados'} no seu acervo pessoal
            </p>
          </div>

        </div>
      </FullBleedArtBanner>

      {/* Barra de Filtros de Status, Busca e Ordenação */}
      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-3.5">
        {/* Filtro de Status em Abas Segmentadas */}
        <div className="flex items-center gap-1 p-1 bg-surface-container/80 rounded-2xl  backdrop-blur-md shadow-inner overflow-x-auto scrollbar-none">
          {filterOptions.map(opt => (
            <button
              key={opt.id}
              onClick={() => setStatusFilter(opt.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors duration-200 active-press cursor-pointer ${
                statusFilter === opt.id
                  ? 'bg-surface-high text-white shadow-sm  font-bold'
                  : 'text-zinc-400 hover:text-white hover:bg-surface/50'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Busca e Ordenação */}
        <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
          {/* Campo de Busca Rápida */}
          <div className="relative flex-1 sm:w-60">
            <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              placeholder="Filtrar por nome ou gênero..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-surface/80  focus:border-accent-bright/80 rounded-xl text-xs font-sans text-white placeholder-zinc-500 focus:outline-none focus:border-accent-bright focus-visible:ring-2 focus-visible:ring-accent-bright/50 transition-colors shadow-inner focus:shadow-[0_0_15px_var(--accent-glow)]"
            />
          </div>

          {/* Seletor "Ordenar por" */}
          <div className="flex items-center gap-2 bg-surface/80  px-3 py-2 rounded-xl text-xs text-zinc-300 backdrop-blur-md">
            <span className="text-[11px] font-mono text-zinc-400 hidden sm:inline">Ordenar:</span>
            <select
              value={sortBy}
              onChange={e => setSortBy(e.target.value)}
              className="bg-transparent text-xs text-white focus:outline-none focus:border-accent-bright focus-visible:ring-2 focus-visible:ring-accent-bright/50 cursor-pointer font-medium"
            >
              <option value="dateFinished" className="bg-surface-low text-zinc-200">Data</option>
              <option value="rating" className="bg-surface-low text-zinc-200">Nota</option>
              <option value="playtime" className="bg-surface-low text-zinc-200">Tempo de Jogo</option>
              <option value="title" className="bg-surface-low text-zinc-200">Título (A-Z)</option>
              <option value="metacritic" className="bg-surface-low text-zinc-200">Metacritic</option>
            </select>
            <button
              onClick={toggleSortOrder}
              className="p-1 rounded-lg text-zinc-400 hover:text-accent-bright transition-colors cursor-pointer"
              title={`Inverter ordem (${sortOrder === 'desc' ? 'Decrescente' : 'Crescente'})`}
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Botão Adicionar Jogo */}
          <button
            onClick={onAddGameClick}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent-bright hover:bg-accent text-black font-gamer font-bold text-xs tracking-wider transition-colors shadow-[0_0_20px_var(--accent-glow)] active:scale-95 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Adicionar Jogo</span>
          </button>
        </div>
      </div>

      {/* Exibição em Coleções Separadas por Ano / Desejos / Dropados ou Lista Unificada */}
      {filteredGames.length > 0 ? (
        sortBy === 'dateFinished' ? (
          <div className="space-y-8">
            {yearGroups.map(grp => {
              const isCollapsed = collapsedYears[grp.category];
              const avgRating = grp.ratedCount > 0 ? (grp.totalScore / grp.ratedCount).toFixed(1) : '-';
              const isWishlistGroup = grp.category === 'Lista de Desejos';
              const isDroppedGroup = grp.category === 'Dropados / Abandonados';

              return (
                <section key={grp.category} className="space-y-4">
                  {/* Header da Coleção */}
                  <div
                    onClick={() => toggleYearCollapse(grp.category)}
                    className="flex items-center justify-between p-4 rounded-2xl  bg-surface-container/60 hover:bg-surface-container/90 backdrop-blur-md cursor-pointer select-none transition-colors duration-300 shadow-md group"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-2 h-7 rounded-full shadow-md ${
                          isWishlistGroup
                            ? 'bg-cyan-400 shadow-[0_0_12px_#06b6d4]'
                            : isDroppedGroup
                              ? 'bg-amber-500 shadow-[0_0_12px_#f59e0b]'
                              : 'bg-accent-bright shadow-[0_0_12px_var(--accent-glow)]'
                        }`}
                      />
                      <div>
                        <h2 className="text-base sm:text-lg font-gamer font-bold text-white tracking-wider flex items-center gap-2.5">
                          {isWishlistGroup ? (
                            <span className="flex items-center gap-1.5 text-cyan-300">
                              <Bookmark className="w-4 h-4 fill-current" />
                              Lista de Desejos (Quero Jogar)
                            </span>
                          ) : isDroppedGroup ? (
                            <span className="flex items-center gap-1.5 text-amber-300">
                              <Ban className="w-4 h-4" />
                              Dropados / Abandonados
                            </span>
                          ) : grp.category !== 'Sem Ano Definido' ? (
                            <span>Coleção {grp.category}</span>
                          ) : (
                            <span>Outros / Sem Data</span>
                          )}
                          <span className="text-xs font-mono font-bold text-zinc-300 bg-surface-high/80 px-2.5 py-0.5 rounded-full ">
                            {grp.games.length} {grp.games.length === 1 ? 'jogo' : 'jogos'}
                          </span>
                        </h2>
                      </div>
                    </div>

                    {/* Resumo Métricas do Grupo & Botão Recolher */}
                    <div className="flex items-center gap-4 text-xs font-mono text-gray-400">
                      {isDroppedGroup ? (
                        grp.totalHours > 0 && (
                          <span className="hidden sm:inline-flex items-center gap-1 text-amber-400">
                            <Clock className="w-3.5 h-3.5" />
                            {grp.totalHours}h investidas antes de dropar
                          </span>
                        )
                      ) : (
                        <>
                          {!isWishlistGroup && grp.totalHours > 0 && (
                            <span className="hidden sm:inline-flex items-center gap-1 text-amber-400">
                              <Clock className="w-3.5 h-3.5" />
                              {grp.totalHours}h
                            </span>
                          )}
                          {!isWishlistGroup && avgRating !== '-' && (
                            <span className="hidden sm:inline-flex items-center gap-1 text-emerald-400">
                              <Star className="w-3.5 h-3.5 fill-current" />
                              {avgRating} média
                            </span>
                          )}
                        </>
                      )}
                      <button className="p-1 rounded hover:bg-surface text-gray-400 group-hover:text-white transition-colors">
                        {isCollapsed ? <ChevronDown className="w-5 h-5" /> : <ChevronUp className="w-5 h-5" />}
                      </button>
                    </div>
                  </div>

                  {/* Grid de Cards do Grupo */}
                  {!isCollapsed && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 animate-in fade-in duration-200">
                      {grp.games.map(game => (
                        <GameCard
                          key={game.id}
                          game={game}
                          onClick={game => setSelectedGame(game)}
                        />
                      ))}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        ) : (
          <section className="space-y-4">
            {/* Header Unificado com Ordenação Global */}
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-gradient-to-r from-surface-high via-surface-container to-surface border border-border/90 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-2 h-7 rounded-full bg-accent-bright shadow-[0_0_10px_#3dd69b]"></div>
                <div>
                  <h2 className="text-lg sm:text-xl font-gamer font-bold text-white tracking-wider flex items-center gap-2 flex-wrap">
                    <span>
                      {statusFilter === 'Finalizado'
                        ? 'Jogos Finalizados'
                        : statusFilter === 'Desejo'
                          ? 'Lista de Desejos'
                          : statusFilter === 'Dropado'
                            ? 'Jogos Dropados / Abandonados'
                            : 'Todos os Jogos'}
                    </span>
                    <span className="text-xs font-mono font-normal text-gray-400 bg-surface px-2 py-0.5 rounded border border-border">
                      {sortedUnifiedGames.length} {sortedUnifiedGames.length === 1 ? 'jogo' : 'jogos'}
                    </span>
                    <span className="text-xs font-mono text-cyan-400 bg-cyan-950/50 border border-cyan-800/60 px-2 py-0.5 rounded">
                      Ordenado por: {getSortLabel()} ({sortOrder === 'desc' ? 'Maior p/ Menor' : 'Menor p/ Maior'})
                    </span>
                  </h2>
                </div>
              </div>

              {/* Resumo Métricas */}
              <div className="flex items-center gap-4 text-xs font-mono text-gray-400">
                {globalStats.totalHours > 0 && (
                  <span className="hidden sm:inline-flex items-center gap-1 text-amber-400">
                    <Clock className="w-3.5 h-3.5" />
                    {globalStats.totalHours}h no total
                  </span>
                )}
                {globalStats.avgRating !== '-' && (
                  <span className="hidden sm:inline-flex items-center gap-1 text-emerald-400">
                    <Star className="w-3.5 h-3.5 fill-current" />
                    {globalStats.avgRating} média
                  </span>
                )}
              </div>
            </div>

            {/* Grid de Cards Unificado */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 animate-in fade-in duration-200">
              {sortedUnifiedGames.map(game => (
                <GameCard
                  key={game.id}
                  game={game}
                  onClick={game => setSelectedGame(game)}
                />
              ))}
            </div>
          </section>
        )
      ) : (
        /* Estado Vazio */
        <div className="py-16 text-center rounded-2xl bg-surface-container/40 border border-dashed border-border/80 p-8 space-y-4">
          <div className="w-16 h-16 mx-auto rounded-full bg-surface-high flex items-center justify-center text-gray-500">
            <FolderOpen className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Nenhum jogo encontrado</h3>
            <p className="text-xs text-gray-400 mt-1 max-w-md mx-auto">
              {searchTerm
                ? `Nenhum jogo corresponde à busca "${searchTerm}".`
                : `Você ainda não possui nenhum jogo marcado nesta categoria.`}
            </p>
          </div>
          <button
            onClick={onAddGameClick}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold transition-colors shadow-neon-orange"
          >
            <Plus className="w-4 h-4" />
            Cadastrar Primeiro Jogo
          </button>
        </div>
      )}

      {/* Modal Expandido do Jogo */}
      {selectedGame && (
        <GameExpandedModal
          game={selectedGame}
          onClose={() => setSelectedGame(null)}
          onEdit={game => {
            setSelectedGame(null);
            onEditGame(game);
          }}
          onDelete={gameId => {
            onDeleteGame(gameId);
            setSelectedGame(null);
          }}
        />
      )}
    </div>
  );
}
