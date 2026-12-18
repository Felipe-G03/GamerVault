import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Trophy,
  Copy,
  Check,
  Star,
  Clock,
  Gamepad2,
  AlertTriangle,
  Loader2,
  Layers,
  Image as ImageIcon,
  Heart
} from 'lucide-react';
import {
  getFriendProfileWithGames,
  BANNER_THEMES,
  calculateVaultLevel
} from '../../services/profileService';
import ProfileAvatar from './ProfileAvatar';
import VaultLevelBadge from './VaultLevelBadge';

export default function FriendProfileModal({ friendId, onClose, onSelectGame }) {
  const [loading, setLoading] = useState(true);
  const [profileData, setProfileData] = useState(null);
  const [completedGames, setCompletedGames] = useState([]);
  const [activeTab, setActiveTab] = useState('vitrines');
  const [copiedId, setCopiedId] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!friendId) return;
    let mounted = true;
    setLoading(true);
    setError(null);
    getFriendProfileWithGames(friendId)
      .then((res) => {
        if (!mounted) return;
        setProfileData(
          res?.profile || {
            nickname: 'Piloto da Guilda',
            bannerTheme: 'cyber-grid',
            bio: '',
            showcases: []
          }
        );
        setCompletedGames(res?.completedGames || []);
      })
      .catch((err) => {
        console.error('Erro ao carregar perfil do amigo:', err);
        if (mounted) setError('Não foi possível carregar os dados deste jogador.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [friendId]);

  const levelInfo = useMemo(() => calculateVaultLevel(completedGames), [completedGames]);

  const avgRating = useMemo(() => {
    const rated = completedGames.filter((g) => Number(g.rating) > 0);
    if (!rated.length) return '-';
    const sum = rated.reduce((acc, g) => acc + Number(g.rating), 0);
    return (sum / rated.length).toFixed(1);
  }, [completedGames]);

  const favoriteGame = useMemo(() => {
    if (!completedGames.length) return null;
    if (profileData?.favoriteGameTitle) {
      const exact = completedGames.find(
        (g) => g.title?.toLowerCase() === profileData.favoriteGameTitle.toLowerCase()
      );
      if (exact) return exact;
    }
    return [...completedGames].sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0))[0];
  }, [completedGames, profileData?.favoriteGameTitle]);

  if (typeof document === 'undefined') return null;

  const handleCopyId = () => {
    if (!friendId) return;
    navigator.clipboard?.writeText(friendId);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 1800);
  };

  const aura = profileData?.accentColor || '#10b981';
  const bannerObj =
    BANNER_THEMES.find((b) => b.id === profileData?.bannerTheme) || BANNER_THEMES[0];
  const bgWallpaper =
    profileData?.customBannerUrl || favoriteGame?.imageUrl || completedGames[0]?.imageUrl || '';
  const showcases = Array.isArray(profileData?.showcases) ? profileData.showcases : [];

  return createPortal(
    <div
      className="fixed inset-0 z-[9995] flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-5xl max-h-[90vh] rounded-3xl overflow-hidden shadow-2xl flex flex-col text-white bg-surface-low"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Fundo Full-Bleed Estilo Steam (Vivo e Nítido) */}
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
          {bgWallpaper ? (
            <img
              src={bgWallpaper}
              alt=""
              className="w-full h-full object-cover object-center opacity-90"
            />
          ) : (
            <div className={`w-full h-full bg-gradient-to-br ${bannerObj.gradient} opacity-90`} />
          )}
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(180deg, color-mix(in srgb, ${aura} 22%, rgba(8,10,16,0.38)) 0%, rgba(8,10,16,0.52) 45%, rgba(7,10,14,0.78) 100%)`
            }}
          />
        </div>

        {/* Botão Fechar Flutuante */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 z-30 p-2 rounded-xl bg-black/50 hover:bg-black/80 text-zinc-300 hover:text-white transition-colors cursor-pointer"
          title="Fechar perfil"
        >
          <X className="w-5 h-5" />
        </button>

        {loading ? (
          <div className="relative z-10 py-28 flex flex-col items-center justify-center gap-3 text-zinc-300">
            <Loader2 className="w-7 h-7 animate-spin text-accent-bright" />
            <span className="text-xs font-mono">Carregando perfil...</span>
          </div>
        ) : error ? (
          <div className="relative z-10 py-24 text-center space-y-2 text-rose-300">
            <AlertTriangle className="w-8 h-8 mx-auto" />
            <p className="text-sm font-semibold">{error}</p>
          </div>
        ) : (
          <div className="relative z-10 flex-1 overflow-y-auto p-6 sm:p-8 space-y-6">
            {/* HEADER ESTILO STEAM */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex flex-col sm:flex-row sm:items-center gap-5 min-w-0">
                <ProfileAvatar
                  src={profileData?.customAvatarUrl}
                  nickname={profileData?.nickname}
                  auraColor={aura}
                  frame={levelInfo.unlockedFrames.includes(profileData?.avatarFrame) ? profileData.avatarFrame : 'none'}
                  size="lg"
                />
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-2xl sm:text-3xl font-gamer font-extrabold text-white tracking-tight truncate">
                      {profileData?.nickname || 'Piloto'}
                    </h2>
                    {profileData?.customTitle && (
                      <span
                        className="px-2.5 py-0.5 rounded-lg text-xs font-gamer font-bold"
                        style={{ backgroundColor: `${aura}28`, color: aura }}
                      >
                        {profileData.customTitle}
                      </span>
                    )}
                  </div>
                  {profileData?.bio && (
                    <p className="text-xs sm:text-sm text-zinc-300 max-w-xl leading-relaxed">
                      {profileData.bio}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={handleCopyId}
                    className="inline-flex items-center gap-1.5 text-[11px] font-mono text-zinc-400 hover:text-white transition-colors cursor-pointer pt-0.5"
                    title="Copiar ID de Piloto"
                  >
                    <span>ID: {friendId.slice(0, 12)}...</span>
                    {copiedId ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  </button>
                </div>
              </div>

              {/* Nível do Vault (Estilo Steam Level) */}
              <div className="self-start md:self-auto shrink-0">
                <VaultLevelBadge levelInfo={levelInfo} compact />
              </div>
            </div>

            {/* CORPO 2 COLUNAS ESTILO STEAM */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Esquerda (8 cols): Arte em Destaque + Vitrines / Zerados */}
              <div className="lg:col-span-8 space-y-5">
                {/* Abas internas */}
                <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-black/45 backdrop-blur-md">
                  <button
                    type="button"
                    onClick={() => setActiveTab('vitrines')}
                    className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      activeTab === 'vitrines'
                        ? 'bg-white/15 text-white font-bold'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    Destaques & Vitrines
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('zerados')}
                    className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      activeTab === 'zerados'
                        ? 'bg-white/15 text-white font-bold'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    <Trophy className="w-3.5 h-3.5" />
                    Jogos Zerados ({completedGames.length})
                  </button>
                </div>

                {activeTab === 'vitrines' ? (
                  <div className="space-y-5">
                    {/* Vitrine de Arte / GIF (Estilo Steam Artwork Showcase) */}
                    {profileData?.featuredArtworkUrl && (
                      <div className="rounded-2xl overflow-hidden bg-black/45 backdrop-blur-md">
                        <div className="px-4 py-2.5 flex items-center gap-2 text-xs font-gamer font-bold text-zinc-300 bg-black/30">
                          <ImageIcon className="w-3.5 h-3.5" style={{ color: aura }} />
                          <span>Destaque de Arte</span>
                        </div>
                        <div className="p-3">
                          <img
                            src={profileData.featuredArtworkUrl}
                            alt={profileData.featuredArtworkCaption || 'Arte em destaque'}
                            className="w-full max-h-72 object-cover rounded-xl"
                          />
                          {profileData.featuredArtworkCaption && (
                            <p className="text-xs text-zinc-300 mt-2 px-1">
                              {profileData.featuredArtworkCaption}
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Jogo Favorito em Destaque */}
                    {favoriteGame && (
                      <div
                        onClick={() => onSelectGame?.(favoriteGame)}
                        className="rounded-2xl overflow-hidden bg-black/45 backdrop-blur-md hover:bg-black/60 transition-colors cursor-pointer group"
                      >
                        <div className="px-4 py-2.5 flex items-center gap-2 text-xs font-gamer font-bold text-zinc-300 bg-black/30">
                          <Heart className="w-3.5 h-3.5" style={{ color: aura }} />
                          <span>Jogo Favorito</span>
                        </div>
                        <div className="p-4 flex items-center gap-4">
                          {favoriteGame.imageUrl && (
                            <img
                              src={favoriteGame.imageUrl}
                              alt={favoriteGame.title}
                              className="w-32 sm:w-40 aspect-[16/10] rounded-xl object-cover shrink-0"
                            />
                          )}
                          <div className="min-w-0 flex-1 space-y-1">
                            <h4 className="text-base sm:text-lg font-gamer font-bold text-white truncate group-hover:underline">
                              {favoriteGame.title}
                            </h4>
                            <div className="flex items-center gap-3 text-xs font-mono text-zinc-400">
                              {favoriteGame.rating > 0 && (
                                <span style={{ color: aura }} className="font-bold">
                                  ★ {Number(favoriteGame.rating).toFixed(1)}
                                </span>
                              )}
                              {parseFloat(favoriteGame.playtime) > 0 && (
                                <span>{favoriteGame.playtime}h jogadas</span>
                              )}
                            </div>
                            {favoriteGame.review && (
                              <p className="text-xs text-zinc-300 italic line-clamp-2 pt-1">
                                "{favoriteGame.review}"
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Vitrines Personalizadas */}
                    {showcases.map((sc, idx) => {
                      const scGames = (sc.gameIds || [])
                        .map((gid) => completedGames.find((g) => g.id === gid))
                        .filter(Boolean);
                      if (scGames.length === 0) return null;
                      return (
                        <div key={sc.id || idx} className="rounded-2xl overflow-hidden bg-black/45 backdrop-blur-md">
                          <div className="px-4 py-2.5 text-xs font-gamer font-bold text-zinc-200 bg-black/30">
                            {sc.title || 'Vitrine de Jogos'}
                          </div>
                          <div className="p-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
                            {scGames.map((g) => (
                              <button
                                key={g.id}
                                type="button"
                                onClick={() => onSelectGame?.(g)}
                                className="rounded-xl overflow-hidden bg-surface-low text-left group cursor-pointer"
                              >
                                <div className="aspect-[16/10] bg-black overflow-hidden">
                                  {g.imageUrl && (
                                    <img
                                      src={g.imageUrl}
                                      alt={g.title}
                                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                    />
                                  )}
                                </div>
                                <div className="p-2">
                                  <div className="text-xs font-semibold text-white truncate">{g.title}</div>
                                  {g.rating > 0 && (
                                    <div className="text-[10px] font-mono" style={{ color: aura }}>
                                      ★ {Number(g.rating).toFixed(1)}
                                    </div>
                                  )}
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {completedGames.map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => onSelectGame?.(g)}
                        className="rounded-xl overflow-hidden bg-black/45 hover:bg-black/65 text-left transition-colors group cursor-pointer"
                      >
                        <div className="aspect-[16/10] bg-black overflow-hidden">
                          {g.imageUrl ? (
                            <img src={g.imageUrl} alt={g.title} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-zinc-600">
                              <Gamepad2 className="w-6 h-6" />
                            </div>
                          )}
                        </div>
                        <div className="p-2.5">
                          <div className="text-xs font-bold text-white truncate">{g.title}</div>
                          <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400 mt-0.5">
                            <span>{parseFloat(g.playtime) || 0}h</span>
                            {g.rating > 0 && (
                              <span style={{ color: aura }} className="font-bold">
                                ★ {Number(g.rating).toFixed(1)}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Direita (4 cols): Painel Lateral Estilo Steam */}
              <div className="lg:col-span-4 space-y-4">
                <div className="p-5 rounded-2xl bg-black/45 backdrop-blur-md space-y-3">
                  <div className="text-xs font-gamer font-bold uppercase tracking-wider text-zinc-400">
                    Resumo do Jogador
                  </div>

                  <div className="space-y-2.5 text-sm">
                    <div className="flex items-center justify-between py-1.5 border-b border-white/[0.06]">
                      <span className="text-zinc-400 flex items-center gap-2 text-xs">
                        <Trophy className="w-3.5 h-3.5" style={{ color: aura }} />
                        Jogos Zerados
                      </span>
                      <span className="font-gamer font-bold text-white">{completedGames.length}</span>
                    </div>
                    <div className="flex items-center justify-between py-1.5 border-b border-white/[0.06]">
                      <span className="text-zinc-400 flex items-center gap-2 text-xs">
                        <Clock className="w-3.5 h-3.5" style={{ color: aura }} />
                        Horas Registradas
                      </span>
                      <span className="font-gamer font-bold text-white">{levelInfo.totalHours}h</span>
                    </div>
                    <div className="flex items-center justify-between py-1.5">
                      <span className="text-zinc-400 flex items-center gap-2 text-xs">
                        <Star className="w-3.5 h-3.5" style={{ color: aura }} />
                        Média de Notas
                      </span>
                      <span className="font-gamer font-bold" style={{ color: aura }}>
                        {avgRating}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}