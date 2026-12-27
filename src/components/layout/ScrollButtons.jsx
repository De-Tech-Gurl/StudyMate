import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { useLocation } from 'react-router-dom';

function getScrollVisibility() {
  const root = document.documentElement;
  const scrollTop = window.scrollY || root.scrollTop;
  const scrollHeight = Math.max(root.scrollHeight, document.body?.scrollHeight || 0);

  return {
    showTop: scrollTop > 120,
    showBottom:
      scrollHeight > window.innerHeight + 32 &&
      scrollTop + window.innerHeight < scrollHeight - 8,
  };
}

export default function ScrollButtons() {
  const location = useLocation();
  const [visibility, setVisibility] = useState({ showTop: false, showBottom: false });

  useEffect(() => {
    let frame = null;
    const updateVisibility = () => {
      if (frame !== null) return;
      frame = window.requestAnimationFrame(() => {
        frame = null;
        const next = getScrollVisibility();
        setVisibility((current) =>
          current.showTop === next.showTop && current.showBottom === next.showBottom
            ? current
            : next,
        );
      });
    };
    const resizeObserver =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(updateVisibility);

    resizeObserver?.observe(document.documentElement);
    window.addEventListener('scroll', updateVisibility, { passive: true });
    window.addEventListener('resize', updateVisibility);
    updateVisibility();

    return () => {
      if (frame !== null) window.cancelAnimationFrame(frame);
      resizeObserver?.disconnect();
      window.removeEventListener('scroll', updateVisibility);
      window.removeEventListener('resize', updateVisibility);
    };
  }, [location.pathname]);

  if (!visibility.showTop && !visibility.showBottom) return null;

  const buttonClass =
    'inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[var(--border-color)] bg-white/95 text-[var(--primary-purple)] shadow-[0_8px_24px_-12px_rgba(47,41,57,0.55)] backdrop-blur-sm transition hover:border-[var(--primary-purple)] hover:bg-[var(--primary-purple)] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary-purple)]';

  return (
    <div className="fixed right-4 bottom-4 z-50 flex flex-col gap-2 sm:right-6 sm:bottom-6">
      {visibility.showBottom && (
        <button
          type="button"
          aria-label="Scroll to bottom"
          title="Scroll to bottom"
          onClick={() =>
            window.scrollTo({
              top: Math.max(
                document.documentElement.scrollHeight,
                document.body?.scrollHeight || 0,
              ),
              behavior: 'smooth',
            })
          }
          className={buttonClass}
        >
          <ArrowDown size={18} aria-hidden="true" />
        </button>
      )}
      {visibility.showTop && (
        <button
          type="button"
          aria-label="Back to top"
          title="Back to top"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className={buttonClass}
        >
          <ArrowUp size={18} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
