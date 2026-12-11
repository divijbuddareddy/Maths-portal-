import React, { useEffect, useRef, useState } from 'react';
import { MessageCircleQuestion, X, Send, Sparkles, Trash2, RotateCcw } from 'lucide-react';
import { ChapterData } from '../types/math';
import { Doubt, DoubtDraft } from '../utils/progress';
import { makeId } from '../utils/storage';
import { askAi } from '../utils/ai';
import { MathText } from './MathText';

interface DoubtBoxProps {
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  chapters: ChapterData[];
  doubts: Doubt[];
  setDoubts: React.Dispatch<React.SetStateAction<Doubt[]>>;
  draft: DoubtDraft | null;
  onGoToQuestion: (chapterId: string, questionId?: string) => void;
}

export const DoubtBox: React.FC<DoubtBoxProps> = ({
  isOpen,
  onOpen,
  onClose,
  chapters,
  doubts,
  setDoubts,
  draft,
}) => {
  const [context, setContext] = useState<DoubtDraft | null>(null);
  const [text, setText] = useState('');
  const [asking, setAsking] = useState<Set<string>>(new Set());
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  // Doubts are stored newest first; a chat reads oldest first.
  const messages = [...doubts].reverse();

  // Carry over the chapter / question the student was looking at.
  useEffect(() => {
    if (!isOpen) return;
    setContext(draft);
    const t = window.setTimeout(() => inputRef.current?.focus(), 60);
    return () => window.clearTimeout(t);
  }, [isOpen, draft]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  // Keep the newest message in view.
  useEffect(() => {
    if (isOpen) endRef.current?.scrollIntoView({ block: 'end' });
  }, [isOpen, doubts, asking]);

  const updateDoubt = (id: string, patch: Partial<Doubt>) =>
    setDoubts((list) => list.map((d) => (d.id === id ? { ...d, ...patch } : d)));

  // `conversation` is the chat so far (newest first), used for follow-up questions.
  const runAi = async (d: Doubt, conversation: Doubt[] = doubts) => {
    setAsking((s) => new Set(s).add(d.id));
    updateDoubt(d.id, { aiError: undefined });
    try {
      const answer = await askAi(d, chapters, conversation);
      updateDoubt(d.id, { aiAnswer: answer, aiError: undefined });
    } catch (err) {
      updateDoubt(d.id, { aiError: err instanceof Error ? err.message : 'Something went wrong.' });
    } finally {
      setAsking((s) => {
        const next = new Set(s);
        next.delete(d.id);
        return next;
      });
    }
  };

  const send = () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const doubt: Doubt = {
      id: makeId(),
      createdAt: new Date().toISOString(),
      chapterId: context?.chapterId ?? '',
      questionId: context?.questionId,
      questionLabel: context?.questionLabel,
      text: trimmed,
      resolved: false,
    };
    setDoubts((list) => [doubt, ...list]);
    setText('');
    setContext(null);
    runAi(doubt, doubts);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const clearChat = () => {
    if (doubts.length && window.confirm('Clear the whole chat?')) setDoubts([]);
  };

  const contextLabel = (() => {
    if (!context) return '';
    const ch = chapters.find((c) => c.id === context.chapterId);
    const chName = ch ? `Ch ${ch.number}: ${ch.title}` : '';
    return context.questionLabel ? `${context.questionLabel}${chName ? ` · ${chName}` : ''}` : chName;
  })();

  return (
    <>
      <button type="button" className="doubt-fab no-print" onClick={onOpen} aria-label="Open doubt chat">
        <MessageCircleQuestion size={20} />
        <span className="doubt-fab-label">Ask a Doubt</span>
      </button>

      {isOpen && (
        <div className="doubt-backdrop" onClick={onClose}>
          <aside
            className="doubt-panel chat"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Doubt chat"
          >
            <div className="chat-head">
              <div className="chat-avatar">
                <Sparkles size={18} />
              </div>
              <div className="chat-title">
                <h2>AI Maths Tutor</h2>
                <p>Ask any doubt</p>
              </div>
              <button type="button" className="btn-icon" onClick={clearChat} aria-label="Clear chat" title="Clear chat">
                <Trash2 size={18} />
              </button>
              <button type="button" className="btn-icon" onClick={onClose} aria-label="Close">
                <X size={20} />
              </button>
            </div>

            <div className="chat-body">
              <div className="chat-row bot">
                <div className="chat-bubble bot">
                  Hi! 👋 Ask me anything: a concept, a formula, or any textbook question like “Ex 5.2 Q3” or “Misc Q4 of chapter 7”. I’ll explain it step by step.
                </div>
              </div>

              {messages.map((d) => (
                <React.Fragment key={d.id}>
                  <div className="chat-row me">
                    <div className="chat-bubble me">
                      {d.questionLabel && <div className="chat-ref">About {d.questionLabel}</div>}
                      {d.text}
                    </div>
                  </div>
                  <div className="chat-row bot">
                    {asking.has(d.id) ? (
                      <div className="chat-bubble bot typing" aria-label="AI tutor is typing">
                        <span />
                        <span />
                        <span />
                      </div>
                    ) : d.aiAnswer ? (
                      <div className="chat-bubble bot">
                        <MathText text={d.aiAnswer} block className="ai-answer-text" />
                      </div>
                    ) : (
                      <div className="chat-bubble bot error">
                        {d.aiError || 'No answer yet.'}
                        <button type="button" className="chat-retry" onClick={() => runAi(d)}>
                          <RotateCcw size={13} /> Try again
                        </button>
                      </div>
                    )}
                  </div>
                </React.Fragment>
              ))}
              <div ref={endRef} />
            </div>

            <form
              className="chat-composer"
              onSubmit={(e) => {
                e.preventDefault();
                send();
              }}
            >
              {context && contextLabel && (
                <div className="chat-context">
                  <span>
                    About: <strong>{contextLabel}</strong>
                  </span>
                  <button type="button" className="btn-icon" onClick={() => setContext(null)} aria-label="Remove">
                    <X size={14} />
                  </button>
                </div>
              )}
              <div className="chat-input-row">
                <textarea
                  ref={inputRef}
                  className="chat-input"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={onKeyDown}
                  placeholder="Ask anything, e.g. explain Ex 7.2 Q5…"
                  rows={1}
                />
                <button type="submit" className="chat-send" disabled={!text.trim()} aria-label="Send">
                  <Send size={18} />
                </button>
              </div>
              <p className="chat-note">AI can make mistakes. Check important answers with your teacher.</p>
            </form>
          </aside>
        </div>
      )}
    </>
  );
};
