import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  Flame,
  Store,
  Bell,
  Loader2,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  ShoppingBag,
  X
} from 'lucide-react';
import DealCard from './DealCard';
import DealDetailModal from './DealDetailModal';
import DealsSpotlightBanner from './DealsSpotlightBanner';
import {
  fetchDeals,
  searchGameDeals,
  POPULAR_SHOPS,
  clearDealsPool
} from '../../services/itadService';
import {
  getTrackedDeals,
  trackGameDeal,
  untrackGameDeal
} from '../../services/dealTrackerService';

const PAGE_SIZE = 36;

export default function DealsRadarView({ user }) {
  const [deals, setDeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const [searchTerm, setSearchTerm] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [filterMode, setFilterMode] = useState('curated');
  const [selectedSort, setSelectedSort] = useState('popular');
  const [selectedPriceRange, setSelectedPriceRange] = useState('all');
  const [selectedStore, setSelectedStore] = useState('all');

  const [viewMode, setViewMode] = useState('store');
  const [trackedList, setTrackedList] = useState([]);
  const [selectedDeal, setSelectedDeal] = useState(null);

  const loadDeals = async (page = 1) => {
    setLoading(true);
    try {
      const res = await fetchDeals({
        page,
        pageSize: PAGE_SIZE,
        sort: selectedSort,
        storeId: selectedStore,
        curated: filterMode === 'curated'
      });
      setDeals(res.deals || []);
      setHasMore(res.hasMore);
    } catch (err) {
      console.error('Erro ao carregar ofertas:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadTracked = async () => {
    const list = await getTrackedDeals(user?.uid);
    setTrackedList(list || []);
  };

  useEffect(() => {
    loadTracked();
  }, [user]);

  useEffect(() => {
    if (viewMode === 'store' && !searchTerm.trim()) {
      clearDealsPool();
      setCurrentPage(1);
      loadDeals(1);
    }
  }, [selectedSort, selectedStore, viewMode, filterMode]);

  const handlePageChange = (newPage) => {
    if (newPage < 1) return;
    setCurrentPage(newPage);
    loadDeals(newPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    if (!searchTerm.trim()) {
      if (isSearching) {
        setIsSearching(false);
        loadDeals(1);
      }
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      setLoading(true);
      try {
        const results = await searchGameDeals(searchTerm);
        setDeals(results || []);
      } catch (e) {
        console.error('Erro na pesquisa:', e);
      } finally {
        setLoading(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  const handleToggleTrack = async (deal) => {
    const exists = trackedList.some((d) => d.id === deal.id || d.title === deal.title);
    if (exists) {
      await untrackGameDeal(user?.uid, deal.id, deal.title);
    } else {
      await trackGameDeal(user?.uid, deal);
    }
    await loadTracked();
  };

  const displayedDeals = useMemo(() => {
    let list = viewMode === 'tracked' ? trackedList : deals;
    if (selectedPriceRange === 'under20') {
      list = list.filter((d) => d.currentPrice <= 20);
    } else if (selectedPriceRange === 'under50') {
      list = list.filter((d) => d.currentPrice <= 50);
    } else if (selectedPriceRange === 'under100') {
      list = list.filter((d) => d.currentPrice <= 100);
    } else if (selectedPriceRange === 'above100') {
      list = list.filter((d) => d.currentPrice > 100);
    } else if (selectedPriceRange === 'free') {
      list = list.filter((d) => d.currentPrice === 0 || d.cut === 100);
    }
    return list;
  }, [deals, viewMode, trackedList, selectedPriceRange]);

  const spotlightDeals = useMemo(() => {
    if (viewMode !== 'store' || isSearching || deals.length === 0) return [];
    const withCover = deals.filter((d) => d.coverUrl);
    const highCut = withCover.filter((d) => d.cut >= 30);
    return (highCut.length >= 3 ? highCut : withCover).slice(0, 5);
  }, [deals, viewMode, isSearching]);

  return (
    <div className="w-full space-y-6 animate-fade-in select-none">
      {/* 1. Vitrine Artística Full-Bleed Interativa */}
      {spotlightDeals.length > 0 && (
        <DealsSpotlightBanner
          deals={spotlightDeals}
          trackedList={trackedList}
          onSelectDeal={(d) => setSelectedDeal(d)}
          onToggleTrack={handleToggleTrack}
        />
      )}

      {/* 2. Dock Limpo de Busca e Filtros (100% adaptado ao tema) */}
      <div className="p-4 sm:p-5 rounded-2xl bg-surface-container/85 backdrop-blur-md space-y-4">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          {/* Abas de Modo */}
          <div className="inline-flex p-1 rounded-xl bg-surface-low gap-1 self-start">
            <button
              type="button"
              onClick={() => {
                setViewMode('store');
                setFilterMode('curated');
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-gamer font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                viewMode === 'store' && filterMode === 'curated'
                  ? 'bg-accent-bright text-black'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Destaques
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode('store');
                setFilterMode('all');
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-gamer font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                viewMode === 'store' && filterMode === 'all'
                  ? 'bg-accent-bright text-black'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              Explorar Tudo
            </button>
            <button
              type="button"
              onClick={() => setViewMode('tracked')}
              className={`px-3.5 py-2 rounded-lg text-xs font-gamer font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                viewMode === 'tracked'
                  ? 'bg-accent-bright text-black'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Bell className="w-3.5 h-3.5" />
              Monitorados
              {trackedList.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-md bg-black/25 text-[10px] font-mono">
                  {trackedList.length}
                </span>
              )}
            </button>
          </div>

          {/* Campo de Busca */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                if (viewMode !== 'store') setViewMode('store');
              }}
              placeholder="Buscar qualquer jogo e comparar menor preço real..."
              className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-surface-low text-xs sm:text-sm text-white placeholder-zinc-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-bright/50"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Filtros de Loja, Faixa de Preço e Ordenação */}
        {viewMode === 'store' && !isSearching && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/[0.05]">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedStore('all')}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-gamer font-bold transition-colors cursor-pointer ${
                  selectedStore === 'all'
                    ? 'bg-white/15 text-white'
                    : 'bg-surface-low text-zinc-400 hover:text-white'
                }`}
              >
                Todas as Lojas
              </button>
              {POPULAR_SHOPS.slice(0, 6).map((shop) => {
                const active = String(selectedStore) === String(shop.id);
                return (
                  <button
                    key={shop.id}
                    type="button"
                    onClick={() => setSelectedStore(shop.id)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-gamer font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                      active
                        ? 'bg-accent-dim/70 text-accent-bright'
                        : 'bg-surface-low text-zinc-400 hover:text-white'
                    }`}
                  >
                    <Store className="w-3 h-3" />
                    {shop.name}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedPriceRange}
                onChange={(e) => setSelectedPriceRange(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-surface-low text-xs font-mono text-zinc-200 focus:outline-none cursor-pointer"
              >
                <option value="all" className="bg-[#11131a]">Qualquer preço</option>
                <option value="free" className="bg-[#11131a]">Grátis</option>
                <option value="under20" className="bg-[#11131a]">Até R$ 20</option>
                <option value="under50" className="bg-[#11131a]">Até R$ 50</option>
                <option value="under100" className="bg-[#11131a]">Até R$ 100</option>
                <option value="above100" className="bg-[#11131a]">Acima de R$ 100</option>
              </select>

              <select
                value={selectedSort}
                onChange={(e) => setSelectedSort(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-surface-low text-xs font-mono text-zinc-200 focus:outline-none cursor-pointer"
              >
                <option value="popular" className="bg-[#11131a]">Mais Populares</option>
                <option value="-cut" className="bg-[#11131a]">Maior Desconto</option>
                <option value="price" className="bg-[#11131a]">Menor Preço</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* 3. Grid de Ofertas */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <div
              key={i}
              className="rounded-2xl bg-surface-container/70 overflow-hidden animate-pulse"
            >
              <div className="aspect-[16/9] bg-white/[0.04]" />
              <div className="p-3.5 space-y-2.5">
                <div className="h-3.5 bg-white/[0.06] rounded w-3/4" />
                <div className="h-5 bg-white/[0.05] rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : displayedDeals.length === 0 ? (
        <div className="p-12 rounded-3xl bg-surface-container/70 text-center space-y-3">
          <Flame className="w-10 h-10 text-zinc-600 mx-auto" />
          <div className="text-base font-gamer font-bold text-zinc-200">
            {viewMode === 'tracked'
              ? 'Você ainda não está monitorando nenhum jogo.'
              : 'Nenhuma oferta encontrada com esses filtros.'}
          </div>
          <p className="text-xs text-zinc-500">
            {viewMode === 'tracked'
              ? 'Clique no sino de qualquer oferta pra acompanhar o menor preço por aqui.'
              : 'Tente limpar a busca ou mudar a loja selecionada.'}
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
            {displayedDeals.map((deal) => (
              <DealCard
                key={`${deal.id}-${deal.store?.name || 'shop'}`}
                deal={deal}
                onClick={(d) => setSelectedDeal(d)}
                onToggleTrack={handleToggleTrack}
              />
            ))}
          </div>

          {/* Paginação */}
          {viewMode === 'store' && !isSearching && (
            <div className="flex items-center justify-center gap-3 pt-4">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => handlePageChange(currentPage - 1)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-surface-container hover:bg-surface-high text-xs font-gamer font-bold text-white disabled:opacity-35 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                Anterior
              </button>
              <span className="text-xs font-mono text-zinc-400 px-3">
                Página {currentPage}
              </span>
              <button
                type="button"
                disabled={!hasMore}
                onClick={() => handlePageChange(currentPage + 1)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-surface-container hover:bg-surface-high text-xs font-gamer font-bold text-white disabled:opacity-35 cursor-pointer"
              >
                Próxima
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </>
      )}

      {/* Modal de Detalhes & Comparativo entre Lojas */}
      {selectedDeal && (
        <DealDetailModal
          deal={selectedDeal}
          userId={user?.uid}
          onTrackChanged={loadTracked}
          onClose={() => setSelectedDeal(null)}
        />
      )}
    </div>
  );
}