import React, { useState } from 'react';
import {
  Bug,
  Lightbulb,
  Sparkles,
  MessageSquare,
  Globe,
  Lock,
  ThumbsUp,
  Send,
  Trash2,
  CheckCircle2,
  Clock,
  CircleDot,
  Loader2
} from 'lucide-react';
import {
  FEEDBACK_CATEGORIES,
  FEEDBACK_STATUSES,
  addFeedbackReply,
  toggleFeedbackUpvote,
  updateFeedbackStatus,
  toggleFeedbackVisibility
} from '../../services/feedbackService';

const CATEGORY_ICONS = {
  bug: Bug,
  sugestao: Lightbulb,
  melhoria: Sparkles,
  outro: MessageSquare
};

function formatShortDate(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    return (
      d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) +
      ' ' +
      d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    );
  } catch {
    return '';
  }
}

export default function FeedbackIssueThread({
  issue,
  user,
  profile,
  isAdmin,
  appVersion,
  onDelete
}) {
  const [replyText, setReplyText] = useState('');
  const [isSending, setIsSending] = useState(false);

  if (!issue) return null;

  const cat = FEEDBACK_CATEGORIES.find((c) => c.id === issue.category) || FEEDBACK_CATEGORIES[3];
  const st = FEEDBACK_STATUSES.find((s) => s.id === issue.status) || FEEDBACK_STATUSES[0];
  const CatIcon = CATEGORY_ICONS[issue.category] || MessageSquare;
  const upvotes = Array.isArray(issue.upvotes) ? issue.upvotes : [];
  const hasUpvoted = upvotes.includes(user?.uid);
  const replies = Array.isArray(issue.replies) ? issue.replies : [];
  const canManage = isAdmin || issue.authorId === user?.uid;

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim() || isSending) return;
    setIsSending(true);
    try {
      await addFeedbackReply(issue.id, { user, profile, text: replyText });
      setReplyText('');
    } catch (err) {
      console.error('Erro ao responder feedback:', err);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="flex-1 overflow-y-auto p-6 space-y-5 select-text">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-mono font-bold"
                style={{ backgroundColor: `${cat.color}20`, color: cat.color }}
              >
                <CatIcon className="w-3.5 h-3.5" />
                {cat.label}
              </span>

              {canManage ? (
                <select
                  value={issue.status || 'aberto'}
                  onChange={(e) => updateFeedbackStatus(issue.id, e.target.value)}
                  className="px-2 py-0.5 rounded-lg bg-surface-low text-[11px] font-mono font-bold cursor-pointer focus:outline-none"
                  style={{ color: st.color }}
                  title="Alterar status"
                >
                  {FEEDBACK_STATUSES.map((s) => (
                    <option key={s.id} value={s.id} className="bg-[#11131a] text-white">
                      {s.label}
                    </option>
                  ))}
                </select>
              ) : (
                <span
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-mono font-bold"
                  style={{ backgroundColor: `${st.color}20`, color: st.color }}
                >
                  {issue.status === 'resolvido' ? (
                    <CheckCircle2 className="w-3 h-3" />
                  ) : issue.status === 'em_analise' ? (
                    <Clock className="w-3 h-3" />
                  ) : (
                    <CircleDot className="w-3 h-3" />
                  )}
                  {st.label}
                </span>
              )}

              {canManage ? (
                <button
                  type="button"
                  onClick={() => toggleFeedbackVisibility(issue.id, !issue.isPublic)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-[10px] font-mono text-zinc-300 cursor-pointer"
                  title="Alternar público / privado"
                >
                  {issue.isPublic ? (
                    <>
                      <Globe className="w-3 h-3 text-accent-bright" />
                      Público
                    </>
                  ) : (
                    <>
                      <Lock className="w-3 h-3 text-zinc-400" />
                      Privado
                    </>
                  )}
                </button>
              ) : (
                <span className="inline-flex items-center gap-1 text-[10px] font-mono text-zinc-500">
                  {issue.isPublic ? (
                    <>
                      <Globe className="w-3 h-3" />
                      Público
                    </>
                  ) : (
                    <>
                      <Lock className="w-3 h-3" />
                      Privado
                    </>
                  )}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => toggleFeedbackUpvote(issue.id, user?.uid, hasUpvoted)}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-mono font-bold transition-colors cursor-pointer ${
                  hasUpvoted
                    ? 'bg-accent-bright text-black'
                    : 'bg-surface-low text-zinc-300 hover:bg-white/10'
                }`}
                title="Apoiar / confirmar"
              >
                <ThumbsUp className="w-3.5 h-3.5" />
                {upvotes.length}
              </button>

              {canManage && (
                <button
                  type="button"
                  onClick={() => onDelete(issue.id)}
                  className="p-1.5 rounded-xl bg-white/[0.05] hover:bg-rose-500/20 text-zinc-400 hover:text-rose-400 transition-colors cursor-pointer"
                  title="Excluir mensagem"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <h3 className="text-xl font-gamer font-extrabold text-white leading-snug">
            {issue.title}
          </h3>

          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: issue.authorColor || '#10b981' }}
            />
            <strong className="text-zinc-200">{issue.authorName}</strong>
            <span>•</span>
            <span className="font-mono text-[11px]">{formatShortDate(issue.createdAt)}</span>
            <span>•</span>
            <span className="font-mono text-[11px] text-zinc-500">
              v{issue.appVersion || appVersion}
            </span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-surface-low/80 text-sm text-zinc-200 whitespace-pre-wrap leading-relaxed">
          {issue.description}
        </div>

        <div className="space-y-3 pt-1">
          <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
            Respostas ({replies.length})
          </div>
          {replies.length === 0 ? (
            <div className="text-xs text-zinc-500 italic">
              Nenhuma resposta ainda. Comente abaixo!
            </div>
          ) : (
            replies.map((rep) => (
              <div key={rep.id} className="p-3.5 rounded-2xl bg-white/[0.04] space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: rep.authorColor || '#10b981' }}
                    />
                    <strong className="text-white">{rep.authorName}</strong>
                  </div>
                  <span className="text-[10px] font-mono text-zinc-500">
                    {formatShortDate(rep.createdAt)}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-zinc-300 whitespace-pre-wrap leading-relaxed">
                  {rep.text}
                </p>
              </div>
            ))
          )}
        </div>
      </div>

      <form
        onSubmit={handleSendReply}
        className="p-4 bg-black/25 flex items-center gap-2.5 shrink-0"
      >
        <input
          type="text"
          value={replyText}
          onChange={(e) => setReplyText(e.target.value)}
          placeholder="Escreva uma resposta..."
          maxLength={800}
          className="flex-1 px-4 py-2.5 rounded-xl bg-surface-low text-xs sm:text-sm text-white placeholder-zinc-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-bright/50"
        />
        <button
          type="submit"
          disabled={!replyText.trim() || isSending}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-accent-bright hover:brightness-110 text-black text-xs font-gamer font-extrabold transition-all cursor-pointer disabled:opacity-40"
        >
          {isSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
          Responder
        </button>
      </form>
    </div>
  );
}