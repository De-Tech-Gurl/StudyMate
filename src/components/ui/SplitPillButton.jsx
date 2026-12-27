import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';

const variantStyles = {
  purple: {
    base: 'bg-[var(--primary-purple)] text-white',
    hover: 'group-hover:bg-[var(--text-primary)] group-hover:text-white',
  },
  ink: {
    base: 'bg-[var(--text-primary)] text-white',
    hover: 'group-hover:bg-[var(--primary-purple)] group-hover:text-white',
  },
  orange: {
    base: 'bg-[var(--accent-orange)] text-[var(--text-primary)]',
    hover: 'group-hover:bg-[var(--text-primary)] group-hover:text-white',
  },
  soft: {
    base: 'bg-[var(--pale-lavender)] text-[var(--text-primary)] border border-[var(--soft-lavender)]',
    hover: 'group-hover:bg-[var(--soft-lavender)] group-hover:text-[var(--text-primary)]',
  },
};

const sizeStyles = {
  sm: {
    circle: 'h-9 w-9',
    pill: 'h-9 px-4 text-xs font-semibold',
    icon: 15,
  },
  md: {
    circle: 'h-11 w-11',
    pill: 'h-11 px-5 text-sm font-semibold',
    icon: 17,
  },
  lg: {
    circle: 'h-12 w-12',
    pill: 'h-12 px-6 text-sm font-bold',
    icon: 18,
  },
};

export default function SplitPillButton({
  label,
  to,
  onClick,
  variant = 'purple',
  size = 'md',
  pulse = false,
  className = '',
  type = 'button',
}) {
  const styles = variantStyles[variant] ?? variantStyles.purple;
  const sizing = sizeStyles[size] ?? sizeStyles.md;

  const content = (
    <>
      <span
        className={`inline-flex shrink-0 items-center justify-center rounded-full transition-all duration-300 ease-[var(--ease-spring)] group-hover:scale-105 group-hover:rotate-12 ${sizing.circle} ${styles.base} ${styles.hover}`}
      >
        <ArrowUpRight size={sizing.icon} strokeWidth={2.2} />
      </span>
      <span
        className={`inline-flex items-center justify-center rounded-full whitespace-nowrap transition-all duration-300 ease-[var(--ease-smooth)] ${sizing.pill} ${styles.base} ${styles.hover} ${
          pulse ? 'cta-pulse-halo' : ''
        }`}
      >
        {label}
      </span>
    </>
  );

  const wrapperClass = `group inline-flex items-center gap-1.5 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary-purple)] ${className}`;

  if (to) {
    return (
      <Link to={to} className={wrapperClass}>
        {content}
      </Link>
    );
  }

  return (
    <button type={type} onClick={onClick} className={`${wrapperClass} cursor-pointer`}>
      {content}
    </button>
  );
}
