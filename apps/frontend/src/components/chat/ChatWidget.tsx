import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';

import { useAuth } from '../../hooks/useAuth';
import { useChat } from '../../hooks/useChat';
import { useTranslation } from '../../hooks/useTranslation';

/**
 * Floating chat widget component
 * Displays in bottom-right corner of the screen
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

  return (
    <div className="fixed bottom-0 right-0 w-full z-50 p-2 md:bottom-4 md:right-4 md:w-auto md:p-0 flex flex-col items-end pointer-events-none">
      {/* Chat Window */}
      {isOpen && (
        <div className="mb-2 w-full h-[60vh] md:w-80 md:h-96 md:max-h-[80vh] bg-game-surface rounded-lg shadow-xl border border-game-border flex flex-col pointer-events-auto">
          {/* Header */}
          <div className="px-4 py-3 bg-game-accent text-game-base rounded-t-lg flex justify-between items-center">
            <div className="flex items-center gap-2">
              <span className="font-semibold">{t('chat.title')}</span>
              <span
                className={`w-2 h-2 rounded-full ${
                  status === 'connected' ? 'bg-green-400' : 'bg-red-400'
                }`}
              />
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-white hover:text-gray-200 text-xl leading-none"
            >
              ×
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3 space-y-3">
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
          <form onSubmit={handleSubmit} className="p-3 border-t border-game-border">
            <div className="flex gap-2">
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder={t('chat.placeholder') as string}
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
        </div>
      )}

      {/* Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-14 h-14 bg-game-accent text-game-base rounded-full shadow-lg hover:bg-[var(--color-accent-primary-hover)] flex items-center justify-center pointer-events-auto"
      >
        {isOpen ? (
          <span className="text-2xl">×</span>
        ) : (
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-6 w-6"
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
        )}
      </button>
    </div>
  );
}
