import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Sparkles, X, Palette, MessageSquare, Check } from 'lucide-react';

const CURRENT_PATCH_VERSION = '3.0.0';

const HIGHLIGHTS = [
  {
    id: 'felipe_slop_ui',
    icon: Palette,
    tag: 'INTERFACE 3.0',
    title: 'Interface refeita do zero',
    description: 'Resolvi fazer a mão a interface inteira, selo felipe slop pra vocês ai'
  },
  {
    id: 'feedback_hub',
    icon: MessageSquare,
    tag: 'FEEDBACK & BUGS',
    title: 'Central de Feedback',
    description: 'Também adicionei um bagulho de feedback, se achar alguma coisa q eu quebrei ai ou sugestão só subir lá'
  }
];

export default function PatchNotesModal({ onClose }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleUnderstand = () => {
    try {
      localStorage.setItem('gamervault_last_patch_seen', CURRENT_PATCH_VERSION);
    } catch (_) {}
    onClose?.();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md select-none"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-xl flex flex-col rounded-3xl bg-surface-container text-white overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Hero com brilho sutil do tema */}
        <div
          className="relative px-6 py-6 shrink-0 overflow-hidden"
          style={{
            background:
              'radial-gradient(ellipse 80% 100% at 15% 0%, color-mix(in srgb, var(--accent-bright) 18%, transparent), transparent 70%)'
          }}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-accent-dim/60 text-accent-bright text-[10px] font-mono font-bold uppercase tracking-wider">
                  <Sparkles className="w-3 h-3" />
                  Novidades
                </span>
                <span className="text-[11px] font-mono text-zinc-400">
                  Versão {CURRENT_PATCH_VERSION}
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-gamer font-extrabold text-white tracking-tight">
                Gamer's Vault 3.0
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-zinc-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
              title="Fechar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Lista de Destaques */}
        <div className="px-6 pb-6 space-y-3">
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.id}
                className="p-4 rounded-2xl bg-surface-low/85 hover:bg-surface-high/60 transition-colors flex items-start gap-3.5"
              >
                <div className="w-10 h-10 rounded-xl bg-accent-dim/45 text-accent-bright flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-gamer font-bold text-white">
                      {item.title}
                    </h3>
                    <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                      {item.tag}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-black/25 flex items-center justify-between gap-4 shrink-0">
          <span className="text-[11px] font-mono text-zinc-500">
            Gamer's Vault v{CURRENT_PATCH_VERSION}
          </span>
          <button
            type="button"
            onClick={handleUnderstand}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-accent-bright hover:brightness-110 text-black text-xs font-gamer font-extrabold transition-all cursor-pointer"
          >
            <Check className="w-4 h-4 stroke-[2.5]" />
            Fechar e continuar
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}