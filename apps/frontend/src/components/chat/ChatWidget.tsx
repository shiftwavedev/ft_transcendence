import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';

import { useAuth } from '../../hooks/useAuth';
import { useChat } from '../../hooks/useChat';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { useTranslation } from '../../hooks/useTranslation';

const ChatIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    className="h-5 w-5"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
    />
  </svg>
);

/**
 * Floating chat widget component
 * Desktop: side tab fixed to right edge, vertically centered
 * Mobile: bottom drawer triggered by navbar chat button
 */
export function ChatWidget() {
  const { t } = useTranslation();
  const { isAuthenticated } = useAuth();
  const { messages, sendMessage, status } = useChat({ isAuthenticated });
  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  // Listen for toggle events dispatched by the mobile navbar button
  useEffect(() => {
    const handler = () => setIsOpen((prev) => !prev);
    window.addEventListener('toggle-chat', handler);
    return () => window.removeEventListener('toggle-chat', handler);
  }, []);

  // Close on Escape key
  useEscapeKey(() => setIsOpen(false), isOpen);

  // Don't render if not authenticated
  if (!isAuthenticated) {
    return null;
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputValue.trim()) {
      sendMessage(inputValue.trim());
      setInputValue('');
    }
  };

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const panelContent = (
    <>
      {/* Header */}
      <div className="px-4 py-3 bg-game-elevated border-b border-game-border flex justify-between items-center shrink-0">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-game-primary text-sm font-display">
            {t('chat.title')}
          </span>
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              status === 'connected' ? 'bg-game-success' : 'bg-game-danger'
            }`}
          />
        </div>
        <button
          onClick={() => setIsOpen(false)}
          aria-label={t('chat.close') as string}
          className="text-game-muted hover:text-game-primary text-xl leading-none transition-colors"
        >
          ×
        </button>
      </div>

      {/* Messages */}
      <div
        aria-live="polite"
        aria-relevant="additions"
        aria-label={t('chat.title') as string}
        className="flex-1 overflow-y-auto p-3 space-y-3"
      >
        {messages.length === 0 ? (
          <p className="text-game-muted text-center text-sm">{t('chat.noMessages')}</p>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className="flex gap-2">
              <img
                src={msg.senderAvatarUrl}
                alt={msg.senderUsername}
                className="w-8 h-8 rounded-full shrink-0"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline gap-2">
                  <Link
                    to={`/users/${msg.senderUsername}`}
                    className="font-medium text-sm text-game-accent hover:underline"
                  >
                    {msg.senderUsername}
                  </Link>
                  <span className="text-xs text-game-muted">{formatTime(msg.createdAt)}</span>
                </div>
                <p className="text-sm text-game-primary break-normal whitespace-pre-wrap">
                  {msg.content}
                </p>
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="p-3 border-t border-game-border shrink-0">
        <div className="flex gap-2">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder={t('chat.placeholder') as string}
            aria-label={t('chat.inputLabel') as string}
            maxLength={500}
            className="flex-1 px-3 py-2 border border-game-border bg-game-elevated text-game-primary placeholder:text-game-muted rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-game-accent"
            disabled={status !== 'connected'}
          />
          <button
            type="submit"
            disabled={!inputValue.trim() || status !== 'connected'}
            className="px-4 py-2 bg-game-accent text-game-base rounded-lg text-sm font-medium hover:bg-[var(--color-accent-primary-hover)] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {t('chat.send')}
          </button>
        </div>
      </form>
    </>
  );

  return (
    <>
      {/* Mobile: bottom drawer triggered by navbar button */}
      {isOpen && (
        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50 h-[60vh] bg-game-surface rounded-t-xl shadow-2xl border-t border-game-border flex flex-col overflow-hidden">
          {panelContent}
        </div>
      )}

      {/* Desktop: side tab fixed to right edge, vertically centered */}
      <div className="hidden lg:flex fixed right-0 top-1/2 -translate-y-1/2 z-50 items-stretch pointer-events-none">
        {/* Panel — opens to the left of the tab, shares the same bg+border */}
        {isOpen && (
          <div className="w-80 h-[420px] bg-game-surface rounded-l-xl shadow-2xl border-y border-l border-game-border flex flex-col overflow-hidden pointer-events-auto">
            {panelContent}
          </div>
        )}

        {/* Tab button — seamlessly attached to the panel (same bg, no border at junction) */}
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          aria-label={t('chat.title') as string}
          className={`flex flex-col items-center justify-center gap-2 py-6 px-3 shadow-lg pointer-events-auto transition-colors ${
            isOpen
              ? 'bg-game-surface border-y border-r border-game-border rounded-r-none'
              : 'bg-game-surface border border-game-border rounded-l-xl hover:bg-game-elevated'
          } text-game-secondary hover:text-game-accent`}
        >
          <ChatIcon />
          <span className="text-[10px] font-semibold uppercase tracking-wide [writing-mode:vertical-rl] rotate-180 text-game-muted">
            {t('chat.title')}
          </span>
        </button>
      </div>
    </>
  );
}
