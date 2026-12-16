import React from 'react';
import { Trophy, Clock, Star, Gamepad2 } from 'lucide-react';
import ProfileAvatar from './ProfileAvatar';

export default function ProfileSidebar({
  aura = '#10b981',
  completedCount = 0,
  totalHours = 0,
  avgRating = '-',
  wishlistCount = 0,
  friendsList = [],
  onManageFriends,
  onSelectFriend
}) {
  return (
    <div className="lg:col-span-4 space-y-5">
      <div className="p-5 rounded-2xl bg-black/50 backdrop-blur-md space-y-3">
        <div className="text-xs font-gamer font-bold uppercase tracking-wider text-zinc-400">
          Resumo do Acervo
        </div>
        <div className="space-y-2.5 text-sm">
          <div className="flex items-center justify-between py-1.5 border-b border-white/[0.06]">
            <span className="text-zinc-400 flex items-center gap-2 text-xs">
              <Trophy className="w-3.5 h-3.5" style={{ color: aura }} />
              Jogos Zerados
            </span>
            <span className="font-gamer font-bold text-white">{completedCount}</span>
          </div>
          <div className="flex items-center justify-between py-1.5 border-b border-white/[0.06]">
            <span className="text-zinc-400 flex items-center gap-2 text-xs">
              <Clock className="w-3.5 h-3.5" style={{ color: aura }} />
              Horas Totais
            </span>
            <span className="font-gamer font-bold text-white">{totalHours}h</span>
          </div>
          <div className="flex items-center justify-between py-1.5 border-b border-white/[0.06]">
            <span className="text-zinc-400 flex items-center gap-2 text-xs">
              <Star className="w-3.5 h-3.5" style={{ color: aura }} />
              Média de Notas
            </span>
            <span className="font-gamer font-bold" style={{ color: aura }}>{avgRating}</span>
          </div>
          <div className="flex items-center justify-between py-1.5">
            <span className="text-zinc-400 flex items-center gap-2 text-xs">
              <Gamepad2 className="w-3.5 h-3.5" style={{ color: aura }} />
              Lista de Desejos
            </span>
            <span className="font-gamer font-bold text-white">{wishlistCount}</span>
          </div>
        </div>
      </div>

      <div className="p-5 rounded-2xl bg-black/50 backdrop-blur-md space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-gamer font-bold uppercase tracking-wider text-zinc-400">
            Amigos ({friendsList.length})
          </span>
          <button
            type="button"
            onClick={onManageFriends}
            className="text-[11px] font-mono hover:underline cursor-pointer"
            style={{ color: aura }}
          >
            Gerenciar
          </button>
        </div>
        {friendsList.length === 0 ? (
          <p className="text-xs text-zinc-500">Nenhum amigo ainda.</p>
        ) : (
          <div className="space-y-2">
            {friendsList.slice(0, 6).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => onSelectFriend(f.id)}
                className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-white/[0.06] text-left transition-colors cursor-pointer"
              >
                <ProfileAvatar
                  src={f.customAvatarUrl}
                  nickname={f.nickname}
                  auraColor={f.accentColor || '#10b981'}
                  frame={f.avatarFrame || 'none'}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-gamer font-bold text-white truncate">
                    {f.nickname || 'Piloto'}
                  </div>
                  <div className="text-[10px] text-zinc-400 truncate">
                    {f.customTitle || 'Ver perfil'}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}