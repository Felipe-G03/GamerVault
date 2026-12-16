import React, { useMemo } from 'react';

/**
 * Banner full-bleed cinematográfico (estilo PlayStation / Steam / Spotify):
 * O mosaico de artes reais + wash do tema + pattern animado ocupa 100% da largura
 * e se estende ~500px para baixo por trás dos filtros e da primeira fileira de cards,
 * dissolvendo-se em degradê contínuo sem nenhuma linha ou corte horizontal.
 */
export default function FullBleedArtBanner({
  images = [],
  children,
  variant = 'tron',
  className = ''
}) {
  const mosaicImages = useMemo(() => {
    const valid = (images || []).filter(Boolean);
    if (valid.length === 0) return [];
    const filled = [];
    for (let i = 0; i < 24; i++) {
      filled.push(valid[i % valid.length]);
    }
    return filled;
  }, [images]);

  return (
    <section
      className={`fullbleed-banner-host relative w-screen left-1/2 -translate-x-1/2 -mt-6 mb-4 ${className}`}
    >
      {/* Camada de Backdrop estendida (520px) com fade vertical contínuo por trás da página */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[520px] pointer-events-none overflow-hidden"
        style={{
          maskImage:
            'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0.78) 28%, rgba(0,0,0,0.28) 62%, rgba(0,0,0,0) 100%)',
          WebkitMaskImage:
            'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0.78) 28%, rgba(0,0,0,0.28) 62%, rgba(0,0,0,0) 100%)'
        }}
      >
        {/* Mosaico inclinado de artes reais dos jogos (edge-to-edge) */}
        {mosaicImages.length > 0 && (
          <div className="absolute inset-0 overflow-hidden">
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 w-[125%] -ml-[12%] -mt-12 -rotate-6 scale-105 opacity-[0.26] saturate-90">
              {mosaicImages.map((src, idx) => (
                <div
                  key={`${src}_${idx}`}
                  className="aspect-[16/10] rounded-xl overflow-hidden bg-surface-container"
                >
                  <img
                    src={src}
                    alt=""
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Wash radial na cor do tema ativo */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 85% 75% at 50% 10%, rgba(var(--accent-rgb, 16, 185, 129), 0.28) 0%, rgba(var(--surface-low-rgb, 6, 16, 11), 0.65) 58%, transparent 100%)'
          }}
        />

        {/* Pattern animado temático */}
        {variant === 'tron' && <div className="hero-motion-pattern" />}
        {variant === 'radar' && <div className="hero-pattern-radar" />}
        {variant === 'aurora' && <div className="hero-pattern-aurora" />}
        {variant === 'telemetry' && <div className="hero-pattern-telemetry" />}
        {variant === 'orbit' && <div className="hero-pattern-orbit" />}
      </div>

      {/* Conteúdo interativo centralizado acima do backdrop */}
      <div className="relative z-10 max-w-[1560px] w-full mx-auto px-5 sm:px-8 lg:px-10 pt-8 pb-4">
        {children}
      </div>
    </section>
  );
}