import React, { useMemo, useState } from 'react';
import FullBleedArtBanner from '../common/FullBleedArtBanner';
import {
  Clock,
  Trophy,
  Star,
  Gamepad2,
  Bookmark,
  Flame,
  Zap,
  BarChart3,
  Award,
  Ban,
  Calendar,
  TrendingUp
} from 'lucide-react';
import { isWishlist, isFinished, isDropped } from '../../utils/gameUtils';

const MONTHS_PT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

function extractYear(dateStr) {
  if (!dateStr) return null;
  const m = String(dateStr).match(/(20\d{2}|19\d{2})/);
  return m ? m[1] : null;
}

function extractMonthIndex(dateStr) {
  if (!dateStr) return null;
  const iso = String(dateStr).match(/^\d{4}-(\d{2})/);
  if (iso) {
    const idx = parseInt(iso[1], 10) - 1;
    return idx >= 0 && idx <= 11 ? idx : null;
  }
  const br = String(dateStr).match(/^\d{2}\/(\d{2})\/\d{4}/);
  if (br) {
    const idx = parseInt(br[1], 10) - 1;
    return idx >= 0 && idx <= 11 ? idx : null;
  }
  return null;
}

export default function StatsView({ games = [] }) {
  const [selectedYear, setSelectedYear] = useState('all');

  // Anos disponíveis no histórico
  const availableYears = useMemo(() => {
    const set = new Set();
    games.forEach((g) => {
      const y = extractYear(g.dateFinished);
      if (y) set.add(y);
    });
    return [...set].sort((a, b) => Number(b) - Number(a));
  }, [games]);

  // Filtra jogos se um ano específico estiver selecionado
  const scopedGames = useMemo(() => {
    if (selectedYear === 'all') return games;
    return games.filter((g) => extractYear(g.dateFinished) === selectedYear);
  }, [games, selectedYear]);

  const stats = useMemo(() => {
    let totalHours = 0;
    let finishedCount = 0;
    let wantToPlayCount = 0;
    let droppedCount = 0;
    let playingCount = 0;
    let totalRatingSum = 0;
    let ratedGamesCount = 0;
    let metacriticSum = 0;
    let metacriticCount = 0;

    let bestGame = null;
    let longestGame = null;
    let shortestFinished = null;
    let hiddenGem = null; // maior diferença positiva entre sua nota*10 e metacritic

    const genreMap = {};
    const ratingBuckets = [
      { label: '9.0 – 10', min: 9, max: 10.1, count: 0 },
      { label: '8.0 – 8.9', min: 8, max: 9, count: 0 },
      { label: '7.0 – 7.9', min: 7, max: 8, count: 0 },
      { label: '5.0 – 6.9', min: 5, max: 7, count: 0 },
      { label: 'Abaixo de 5', min: 0.1, max: 5, count: 0 }
    ];

    const byYear = {};
    const byMonth = Array.from({ length: 12 }, (_, i) => ({
      label: MONTHS_PT[i],
      count: 0,
      hours: 0
    }));

    const playedGames = [];

    scopedGames.forEach((g) => {
      const isWish = isWishlist(g.status);
      const isDrop = isDropped(g.status);
      const isFin = isFinished(g.status, g.dateFinished);
      const hours = isWish ? 0 : parseFloat(g.playtime) || 0;
      const rating = isWish ? 0 : parseFloat(g.rating) || 0;
      const mc = Number(g.metacritic) || 0;

      if (isWish) {
        wantToPlayCount++;
      } else if (isDrop) {
        droppedCount++;
        totalHours += hours;
      } else if (g.status === 'Jogando') {
        playingCount++;
        totalHours += hours;
      } else if (isFin) {
        finishedCount++;
        totalHours += hours;
      } else {
        totalHours += hours;
      }

      if (!isWish) {
        playedGames.push({ ...g, _hours: hours, _rating: rating });

        if (hours > 0) {
          if (!longestGame || hours > (parseFloat(longestGame.playtime) || 0)) {
            longestGame = g;
          }
          if (isFin && (!shortestFinished || hours < (parseFloat(shortestFinished.playtime) || Infinity))) {
            shortestFinished = g;
          }
        }

        if (rating > 0) {
          totalRatingSum += rating;
          ratedGamesCount++;
          if (!bestGame || rating > (parseFloat(bestGame.rating) || 0)) {
            bestGame = g;
          }
          const bucket = ratingBuckets.find((b) => rating >= b.min && rating < b.max);
          if (bucket) bucket.count += 1;

          if (mc > 0) {
            metacriticSum += mc;
            metacriticCount++;
            const diff = rating * 10 - mc;
            if (!hiddenGem || diff > hiddenGem.diff) {
              hiddenGem = { game: g, diff: Math.round(diff) };
            }
          }
        }

        // Linha do tempo
        const y = extractYear(g.dateFinished);
        if (isFin && y) {
          if (!byYear[y]) byYear[y] = { label: y, count: 0, hours: 0 };
          byYear[y].count += 1;
          byYear[y].hours += hours;
        }
        const mIdx = extractMonthIndex(g.dateFinished);
        if (isFin && mIdx !== null) {
          byMonth[mIdx].count += 1;
          byMonth[mIdx].hours += hours;
        }

        // Gêneros (com contagem + média de nota)
        const rawGenres = g.genre || g.genres || '';
        if (rawGenres) {
          String(rawGenres)
            .split(',')
            .map((p) => p.trim())
            .filter(Boolean)
            .forEach((genre) => {
              if (!genreMap[genre]) genreMap[genre] = { count: 0, ratingSum: 0, ratedCount: 0, hours: 0 };
              genreMap[genre].count += 1;
              genreMap[genre].hours += hours;
              if (rating > 0) {
                genreMap[genre].ratingSum += rating;
                genreMap[genre].ratedCount += 1;
              }
            });
        }
      }
    });

    const totalStarted = finishedCount + droppedCount + playingCount;
    const completionRate = totalStarted > 0 ? Math.round((finishedCount / totalStarted) * 100) : 0;
    const averageRating = ratedGamesCount > 0 ? (totalRatingSum / ratedGamesCount).toFixed(1) : '-';
    const avgMetacritic = metacriticCount > 0 ? Math.round(metacriticSum / metacriticCount) : null;
    const avgHoursPerGame = finishedCount > 0 ? (totalHours / finishedCount).toFixed(1) : '0';
    const totalDays = (totalHours / 24).toFixed(1);

    const sortedGenres = Object.entries(genreMap)
      .map(([name, info]) => ({
        name,
        count: info.count,
        hours: Math.round(info.hours),
        avgRating: info.ratedCount > 0 ? (info.ratingSum / info.ratedCount).toFixed(1) : null
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    const timeline =
      selectedYear === 'all'
        ? Object.values(byYear).sort((a, b) => Number(a.label) - Number(b.label))
        : byMonth;

    const topRated = [...playedGames]
      .filter((g) => g._rating > 0)
      .sort((a, b) => b._rating - a._rating || b._hours - a._hours)
      .slice(0, 5);

    const topPlayed = [...playedGames]
      .filter((g) => g._hours > 0)
      .sort((a, b) => b._hours - a._hours)
      .slice(0, 5);

    return {
      totalHours: Math.round(totalHours),
      totalDays,
      finishedCount,
      wantToPlayCount,
      droppedCount,
      playingCount,
      completionRate,
      averageRating,
      avgMetacritic,
      avgHoursPerGame,
      bestGame,
      longestGame,
      shortestFinished,
      hiddenGem,
      sortedGenres,
      ratingBuckets,
      timeline,
      topRated,
      topPlayed
    };
  }, [scopedGames, selectedYear]);

  const bannerImages = useMemo(
    () =>
      [...games]
        .filter((g) => g.imageUrl)
        .sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0))
        .slice(0, 18)
        .map((g) => g.imageUrl),
    [games]
  );

  const maxTimelineCount = Math.max(1, ...stats.timeline.map((t) => t.count));
  const maxRatingBucket = Math.max(1, ...stats.ratingBuckets.map((b) => b.count));
  const maxGenreCount = Math.max(1, ...(stats.sortedGenres.map((g) => g.count)));
  const maxTopPlayedHours = Math.max(1, ...(stats.topPlayed.map((g) => g._hours)));

  const highlightCards = [
    stats.bestGame && {
      tag: 'Obra-Prima',
      icon: Trophy,
      title: stats.bestGame.title,
      metric: `Nota ${stats.bestGame.rating}`,
      sub: `${parseFloat(stats.bestGame.playtime) || 0}h jogadas`,
      imageUrl: stats.bestGame.imageUrl
    },
    stats.longestGame && {
      tag: 'Maior Maratona',
      icon: Flame,
      title: stats.longestGame.title,
      metric: `${parseFloat(stats.longestGame.playtime) || 0}h`,
      sub: stats.longestGame.rating ? `Nota ${stats.longestGame.rating}` : 'Campanha épica',
      imageUrl: stats.longestGame.imageUrl
    },
    stats.shortestFinished && {
      tag: 'Tiro Curto',
      icon: Zap,
      title: stats.shortestFinished.title,
      metric: `${parseFloat(stats.shortestFinished.playtime) || 0}h`,
      sub: 'Zerado mais rápido',
      imageUrl: stats.shortestFinished.imageUrl
    },
    stats.hiddenGem && stats.hiddenGem.diff > 0 && {
      tag: 'Joia Subestimada',
      icon: Award,
      title: stats.hiddenGem.game.title,
      metric: `+${stats.hiddenGem.diff} pts`,
      sub: `Sua nota ${stats.hiddenGem.game.rating} vs MC ${stats.hiddenGem.game.metacritic}`,
      imageUrl: stats.hiddenGem.game.imageUrl
    }
  ].filter(Boolean);

  return (
    <div className="w-full space-y-6 pb-8">
      {/* HERO FULL-BLEED + SELETOR DE ANO */}
      <FullBleedArtBanner variant="telemetry" images={bannerImages}>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl sm:text-4xl font-gamer font-extrabold text-white tracking-tight">
              {selectedYear === 'all' ? 'Estatísticas do Vault' : `Vault Replay ${selectedYear}`}
            </h2>
            <p className="text-xs sm:text-sm text-zinc-300 mt-1">
              {selectedYear === 'all'
                ? 'Raio-X completo de todas as suas campanhas, horas, gêneros e notas'
                : `Tudo o que você jogou e zerou ao longo de ${selectedYear}`}
            </p>
          </div>

          {availableYears.length > 0 && (
            <div className="flex items-center gap-1 p-1 rounded-xl bg-surface-low/85 backdrop-blur-md overflow-x-auto scrollbar-none self-start md:self-auto">
              <button
                type="button"
                onClick={() => setSelectedYear('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  selectedYear === 'all'
                    ? 'bg-accent text-black font-bold'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Todos os Anos
              </button>
              {availableYears.map((y) => (
                <button
                  key={y}
                  type="button"
                  onClick={() => setSelectedYear(y)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    selectedYear === y
                      ? 'bg-accent text-black font-bold'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {y}
                </button>
              ))}
            </div>
          )}
        </div>
      </FullBleedArtBanner>

      {/* 1. FAIXA DE KPIs PRINCIPAIS */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="p-5 rounded-2xl bg-surface-container flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">Tempo Total</span>
            <Clock className="w-4 h-4 text-accent-bright" />
          </div>
          <div className="text-3xl font-gamer font-extrabold text-white">{stats.totalHours}h</div>
          <div className="text-xs text-zinc-400">~{stats.totalDays} dias completos jogando</div>
        </div>

        <div className="p-5 rounded-2xl bg-surface-container flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">Zerados</span>
            <Trophy className="w-4 h-4 text-accent-bright" />
          </div>
          <div className="text-3xl font-gamer font-extrabold text-white">{stats.finishedCount}</div>
          <div className="text-xs text-zinc-400">
            Taxa de conclusão: <strong className="text-accent-bright">{stats.completionRate}%</strong>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-surface-container flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">Média Geral</span>
            <Star className="w-4 h-4 text-accent-bright" />
          </div>
          <div className="text-3xl font-gamer font-extrabold text-white">{stats.averageRating}</div>
          <div className="text-xs text-zinc-400">
            {stats.avgMetacritic ? `Média Metacritic: ${stats.avgMetacritic}` : 'Avaliação pessoal'}
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-surface-container flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">Média / Jogo</span>
            <TrendingUp className="w-4 h-4 text-accent-bright" />
          </div>
          <div className="text-3xl font-gamer font-extrabold text-white">{stats.avgHoursPerGame}h</div>
          <div className="text-xs text-zinc-400">Duração média das campanhas</div>
        </div>

        <div className="p-5 rounded-2xl bg-surface-container flex flex-col justify-between gap-2 col-span-2 md:col-span-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">Backlog & Drops</span>
            <Bookmark className="w-4 h-4 text-accent-bright" />
          </div>
          <div className="text-3xl font-gamer font-extrabold text-white">
            {selectedYear === 'all' ? stats.wantToPlayCount : stats.droppedCount}
          </div>
          <div className="text-xs text-zinc-400">
            {selectedYear === 'all'
              ? `${stats.droppedCount} dropados • ${stats.playingCount} jogando`
              : 'Jogos abandonados no período'}
          </div>
        </div>
      </div>

      {/* 2. RECORDES & DESTAQUES COM ARTE REAL */}
      {highlightCards.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {highlightCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.tag}
                className="relative rounded-2xl overflow-hidden bg-surface-container h-48 flex flex-col justify-between p-4 group"
              >
                {card.imageUrl && (
                  <img
                    src={card.imageUrl}
                    alt={card.title}
                    className="absolute inset-0 w-full h-full object-cover opacity-35 group-hover:opacity-45 transition-opacity duration-300"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/55 to-black/30" />

                <div className="relative z-10 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-md text-[11px] font-mono font-bold text-accent-bright">
                    <Icon className="w-3.5 h-3.5" />
                    {card.tag}
                  </span>
                  <span className="text-lg font-gamer font-extrabold text-white drop-shadow">
                    {card.metric}
                  </span>
                </div>

                <div className="relative z-10">
                  <h3 className="text-base font-gamer font-bold text-white line-clamp-2 leading-snug">
                    {card.title}
                  </h3>
                  <p className="text-xs text-zinc-300 mt-0.5">{card.sub}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 3. LINHA DO TEMPO (ANUAL OU MENSAL) + DISTRIBUIÇÃO DE NOTAS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Gráfico de Barras da Linha do Tempo */}
        <div className="lg:col-span-7 p-6 rounded-2xl bg-surface-container space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-gamer font-bold text-white flex items-center gap-2">
                <Calendar className="w-4 h-4 text-accent-bright" />
                {selectedYear === 'all' ? 'Jogos Zerados por Ano' : `Ritmo Mensal em ${selectedYear}`}
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Passe o mouse nas barras para ver horas acumuladas
              </p>
            </div>
          </div>

          {stats.timeline.length === 0 ? (
            <div className="h-44 flex items-center justify-center text-xs text-zinc-500">
              Sem datas de conclusão registradas para montar a linha do tempo.
            </div>
          ) : (
            <div className="h-48 flex items-end gap-2 sm:gap-3 pt-6">
              {stats.timeline.map((item) => {
                const heightPct = item.count > 0 ? Math.max(12, Math.round((item.count / maxTimelineCount) * 100)) : 4;
                return (
                  <div
                    key={item.label}
                    className="flex-1 flex flex-col items-center justify-end h-full group"
                    title={`${item.label}: ${item.count} zerado(s) • ${Math.round(item.hours)}h`}
                  >
                    <span className="text-[11px] font-mono font-bold text-zinc-300 mb-1.5 opacity-80 group-hover:text-accent-bright">
                      {item.count > 0 ? item.count : ''}
                    </span>
                    <div
                      className={`w-full max-w-[44px] rounded-t-lg transition-all duration-300 ${
                        item.count > 0
                          ? 'bg-accent/75 group-hover:bg-accent-bright'
                          : 'bg-white/[0.05]'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                    <span className="text-[11px] font-mono text-zinc-400 mt-2">
                      {item.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Distribuição de Notas */}
        <div className="lg:col-span-5 p-6 rounded-2xl bg-surface-container space-y-4">
          <div>
            <h3 className="text-base font-gamer font-bold text-white flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-accent-bright" />
              Distribuição de Notas
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Como você costuma avaliar os jogos que zera
            </p>
          </div>

          <div className="space-y-3 pt-1">
            {stats.ratingBuckets.map((b) => {
              const pct = Math.round((b.count / maxRatingBucket) * 100);
              return (
                <div key={b.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-zinc-300">{b.label}</span>
                    <span className="text-accent-bright font-bold">{b.count}</span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-surface-low overflow-hidden">
                    <div
                      className="h-full rounded-full bg-accent transition-all duration-500"
                      style={{ width: `${b.count > 0 ? Math.max(6, pct) : 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 4. DNA DE GÊNEROS + TOP 5 MAIS JOGADOS + TOP 5 MAIORES NOTAS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Gêneros Favoritos */}
        <div className="lg:col-span-4 p-6 rounded-2xl bg-surface-container space-y-4">
          <div>
            <h3 className="text-base font-gamer font-bold text-white flex items-center gap-2">
              <Gamepad2 className="w-4 h-4 text-accent-bright" />
              Gêneros Favoritos
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">Seus estilos mais jogados e a média de nota em cada um</p>
          </div>

          {stats.sortedGenres.length === 0 ? (
            <p className="text-xs text-zinc-500 py-8 text-center">Nenhum gênero registrado.</p>
          ) : (
            <div className="space-y-3">
              {stats.sortedGenres.map((g) => {
                const pct = Math.round((g.count / maxGenreCount) * 100);
                return (
                  <div key={g.name} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-white truncate">{g.name}</span>
                      <span className="font-mono text-[11px] text-zinc-400 shrink-0">
                        {g.count} jogos {g.avgRating ? `• ★ ${g.avgRating}` : ''}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-surface-low overflow-hidden">
                      <div
                        className="h-full rounded-full bg-accent/85"
                        style={{ width: `${Math.max(8, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Top 5 Mais Jogados */}
        <div className="lg:col-span-4 p-6 rounded-2xl bg-surface-container space-y-4">
          <div>
            <h3 className="text-base font-gamer font-bold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-accent-bright" />
              Top 5 Mais Jogados
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">Onde você mais investiu horas</p>
          </div>

          {stats.topPlayed.length === 0 ? (
            <p className="text-xs text-zinc-500 py-8 text-center">Sem horas registradas.</p>
          ) : (
            <div className="space-y-2.5">
              {stats.topPlayed.map((g, idx) => {
                const pct = Math.round((g._hours / maxTopPlayedHours) * 100);
                return (
                  <div key={g.id || g.title} className="flex items-center gap-3 p-2 rounded-xl bg-surface-low/60">
                    <span className="w-5 text-center font-mono text-xs font-bold text-zinc-500">
                      #{idx + 1}
                    </span>
                    {g.imageUrl ? (
                      <img src={g.imageUrl} alt={g.title} className="w-14 h-9 rounded-lg object-cover shrink-0" />
                    ) : (
                      <div className="w-14 h-9 rounded-lg bg-surface shrink-0" />
                    )}
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-white truncate">{g.title}</span>
                        <span className="font-mono font-bold text-accent-bright shrink-0">{g._hours}h</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-surface overflow-hidden">
                        <div className="h-full rounded-full bg-accent" style={{ width: `${Math.max(8, pct)}%` }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Top 5 Maiores Notas */}
        <div className="lg:col-span-4 p-6 rounded-2xl bg-surface-container space-y-4">
          <div>
            <h3 className="text-base font-gamer font-bold text-white flex items-center gap-2">
              <Star className="w-4 h-4 text-accent-bright" />
              Hall da Fama (Maiores Notas)
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">Seus jogos favoritos de todos os tempos</p>
          </div>

          {stats.topRated.length === 0 ? (
            <p className="text-xs text-zinc-500 py-8 text-center">Nenhum jogo avaliado ainda.</p>
          ) : (
            <div className="space-y-2.5">
              {stats.topRated.map((g, idx) => (
                <div key={g.id || g.title} className="flex items-center gap-3 p-2 rounded-xl bg-surface-low/60">
                  <span className="w-5 text-center font-mono text-xs font-bold text-accent-bright">
                    #{idx + 1}
                  </span>
                  {g.imageUrl ? (
                    <img src={g.imageUrl} alt={g.title} className="w-14 h-9 rounded-lg object-cover shrink-0" />
                  ) : (
                    <div className="w-14 h-9 rounded-lg bg-surface shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold text-white truncate">{g.title}</div>
                    <div className="text-[11px] font-mono text-zinc-400">
                      {g._hours > 0 ? `${g._hours}h` : 'Sem horas'} {g.dateFinished ? `• ${extractYear(g.dateFinished) || ''}` : ''}
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-accent-subtle text-accent-bright font-gamer font-extrabold text-sm shrink-0">
                    {g._rating.toFixed(1)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}