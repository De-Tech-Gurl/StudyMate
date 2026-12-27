import { useEffect, useState } from 'react';
import { CheckCircle2, Circle, ExternalLink, RefreshCw } from 'lucide-react';
import { fetchJsonPlaceholderTodos } from '../../services/api.js';
import ArchCard from '../ui/ArchCard.jsx';
import MonoBadge from '../ui/MonoBadge.jsx';

export default function JsonPlaceholderDemo() {
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState({
    request: 0,
    status: 'loading',
    todos: [],
    error: '',
  });

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    fetchJsonPlaceholderTodos({ limit: 5, signal: controller.signal })
      .then((todos) => {
        if (cancelled) return;
        setResult({ request: retryCount, status: 'success', todos, error: '' });
      })
      .catch((error) => {
        if (cancelled || error?.name === 'AbortError') return;
        setResult({
          request: retryCount,
          status: 'error',
          todos: [],
          error: error.message || 'Could not load JSONPlaceholder sample todos.',
        });
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [retryCount]);

  const currentResult = result.request === retryCount
    ? result
    : { status: 'loading', todos: [], error: '' };

  return (
    <ArchCard className="space-y-4">
      <div className="flex flex-col justify-between gap-3 border-b border-[var(--border-color)] pb-4 sm:flex-row sm:items-start">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <MonoBadge tone="lavender" dot>JSONPlaceholder API</MonoBadge>
            <MonoBadge tone="outline">Read-only sample</MonoBadge>
          </div>
          <h2 className="mt-2 text-base font-bold text-[var(--text-primary)]">
            Sample tasks from the demo API
          </h2>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[var(--text-secondary)]">
            This demonstrates a live REST API request. These mock todos are separate from your local tasks; changes to JSONPlaceholder are not persisted.
          </p>
        </div>
        <a
          href="https://jsonplaceholder.typicode.com/todos"
          target="_blank"
          rel="noreferrer"
          className="font-mono-label inline-flex shrink-0 items-center gap-1 text-[10px] font-semibold text-[var(--primary-purple)] hover:underline"
        >
          API source <ExternalLink size={12} />
        </a>
      </div>

      {currentResult.status === 'loading' && (
        <p role="status" className="text-xs text-[var(--text-secondary)]">
          Loading sample todos from JSONPlaceholder…
        </p>
      )}

      {currentResult.status === 'error' && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p role="alert" className="text-xs font-medium text-[#9A5B09]">
            {currentResult.error}
          </p>
          <button
            type="button"
            onClick={() => setRetryCount((count) => count + 1)}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-color)] bg-white px-3 text-xs font-semibold text-[var(--primary-purple)] hover:bg-[var(--pale-lavender)]"
          >
            <RefreshCw size={12} />
            Retry
          </button>
        </div>
      )}

      {currentResult.status === 'success' && currentResult.todos.length === 0 && (
        <p className="text-xs text-[var(--text-secondary)]">
          The demo API returned no sample todos.
        </p>
      )}

      {currentResult.status === 'success' && currentResult.todos.length > 0 && (
        <ul className="divide-y divide-[var(--border-color)]">
          {currentResult.todos.map((todo) => (
            <li key={todo.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
              {todo.completed ? (
                <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[var(--primary-purple)]" />
              ) : (
                <Circle size={16} className="mt-0.5 shrink-0 text-[var(--text-secondary)]" />
              )}
              <span className="min-w-0 flex-1 text-xs leading-relaxed text-[var(--text-primary)]">
                {todo.title}
              </span>
              <span className="font-mono-label shrink-0 text-[9px] text-[var(--text-secondary)]">
                {todo.completed ? 'Completed' : 'Pending'}
              </span>
            </li>
          ))}
        </ul>
      )}
    </ArchCard>
  );
}
