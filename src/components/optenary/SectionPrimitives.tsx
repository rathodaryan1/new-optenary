import { useState, type MouseEvent, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';

interface RevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}

export function Reveal({ children, className = '', delay = 0, y = 18 }: RevealProps) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Cursor-tracking subtle spotlight card inspired by Triple One Studio's MagicCard / SpotlightCard.
 */
export function SpotlightSurface({
  children,
  className = '',
  spotlightColor = 'rgba(124, 58, 237, 0.09)',
}: {
  children: ReactNode;
  className?: string;
  spotlightColor?: string;
}) {
  const prefersReduced = useReducedMotion();
  const [coords, setCoords] = useState({ x: -200, y: -200, active: false });

  const handleMove = (e: MouseEvent<HTMLDivElement>) => {
    if (prefersReduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setCoords({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true,
    });
  };

  return (
    <div
      onMouseMove={handleMove}
      onMouseLeave={() => setCoords((prev) => ({ ...prev, active: false }))}
      className={`relative overflow-hidden ${className}`}
    >
      {!prefersReduced && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: coords.active ? 1 : 0,
            background: `radial-gradient(260px circle at ${coords.x}px ${coords.y}px, ${spotlightColor}, transparent 75%)`,
          }}
        />
      )}
      <div className="relative z-10 h-full flex flex-col justify-between">{children}</div>
    </div>
  );
}

/**
 * Subtle 3D perspective card container inspired by Triple One Studio's 3d-card.
 */
export function TiltCardFrame({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const handleMove = (e: MouseEvent<HTMLDivElement>) => {
    if (prefersReduced) return;
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - left - width / 2) / 28;
    const y = (e.clientY - top - height / 2) / 28;
    setTilt({ rx: -y, ry: x });
  };

  return (
    <div style={{ perspective: '1000px' }} className="w-full">
      <div
        onMouseMove={handleMove}
        onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
        style={{
          transform: prefersReduced
            ? undefined
            : `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className={className}
      >
        {children}
      </div>
    </div>
  );
}

interface SectionHeaderProps {
  eyebrow: string;
  title: string;
  description?: string;
  light?: boolean;
  align?: 'left' | 'center';
  className?: string;
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  align = 'left',
  className = '',
}: SectionHeaderProps) {
  const isCentered = align === 'center';
  return (
    <Reveal
      className={`max-w-3xl ${isCentered ? 'mx-auto text-center' : ''} ${className}`}
    >
      <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-[#7C3AED] mb-3">
        <span>{eyebrow}</span>
      </div>
      <h2 className="heading-section font-display font-bold uppercase text-[#20211F]">
        {title}
      </h2>
      {description && (
        <p className="mt-4 text-sm sm:text-base text-[#66635E] leading-relaxed">
          {description}
        </p>
      )}
    </Reveal>
  );
}

interface ActionLinkProps {
  to: string;
  children: ReactNode;
  variant?: 'primary' | 'secondary' | 'dark' | 'outline';
  className?: string;
  external?: boolean;
  icon?: boolean;
}

export function ActionLink({
  to,
  children,
  variant = 'primary',
  className = '',
  external = false,
  icon = true,
}: ActionLinkProps) {
  const styles =
    variant === 'primary'
      ? 'bg-[#7C3AED] hover:bg-[#6D28D9] text-white border border-[#7C3AED]'
      : variant === 'dark'
      ? 'bg-[#20211F] hover:bg-[#111210] text-white border border-[#20211F]'
      : variant === 'outline' || variant === 'secondary'
      ? 'bg-[#FFFFFF] text-[#20211F] border border-[#D9D3C8] hover:border-[#20211F] hover:bg-[#E9E3D9]/50'
      : 'bg-[#7C3AED] text-white border border-[#7C3AED]';

  const classes = `group inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-full text-sm font-semibold tracking-wide transition-all duration-300 active:scale-[0.98] ${styles} ${className}`;

  const content = (
    <>
      <span>{children}</span>
      {icon && (
        <ArrowUpRight
          size={16}
          className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
        />
      )}
    </>
  );

  if (external) {
    return (
      <a href={to} target="_blank" rel="noopener noreferrer" className={classes}>
        {content}
      </a>
    );
  }

  return (
    <Link to={to} className={classes}>
      {content}
    </Link>
  );
}

/**
 * Crisp inline vector SVG Optenary wordmark matching the official
 * Optenary Purple Tech Wordmark (extended geometric sans + custom swoosh-gradient "A").
 */
export function OptenaryLogo({
  size = 'md',
  tone = 'dark',
  withTagline = false,
}: {
  size?: 'sm' | 'md' | 'lg';
  tone?: 'dark' | 'light';
  withTagline?: boolean;
}) {
  const heightClass = withTagline
    ? size === 'lg'
      ? 'h-12 sm:h-14 max-w-full w-auto'
      : 'h-8 sm:h-10 max-w-[185px] sm:max-w-[240px] w-auto'
    : size === 'sm'
    ? 'h-6 w-auto'
    : size === 'lg'
    ? 'h-9 sm:h-10 w-auto'
    : 'h-7 sm:h-8 w-auto';

  const ink = tone === 'light' ? '#FFFFFF' : '#20211F';
  const mutedInk = tone === 'light' ? '#E5E2F0' : '#66635E';
  const gradId = `optWordmarkA_${tone}_${withTagline ? 'tag' : 'compact'}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={withTagline ? '0 0 664 104' : '0 0 664 66'}
      fill="none"
      className={`${heightClass} select-none`}
      role="img"
      aria-label="Optenary — Where Technology Evolves"
    >
      <defs>
        <linearGradient id={gradId} x1="404" y1="10" x2="486" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C084FC" />
          <stop offset="48%" stopColor="#8B5CF6" />
          <stop offset="100%" stopColor="#6D28D9" />
        </linearGradient>
      </defs>

      {/* O */}
      <path
        fill={ink}
        fillRule="evenodd"
        d="M45 10C69 10 84 18 84 32C84 46 69 54 45 54C21 54 6 46 6 32C6 18 21 10 45 10ZM45 19.5C29 19.5 19.5 24 19.5 32C19.5 40 29 44.5 45 44.5C61 44.5 70.5 40 70.5 32C70.5 24 61 19.5 45 19.5Z"
      />
      {/* P */}
      <path
        fill={ink}
        fillRule="evenodd"
        d="M96 10H138C154 10 163 16 163 26C163 36 154 42 138 42H109V54H96V10ZM109 19.5V32.5H136C144 32.5 149 30 149 26C149 22 144 19.5 136 19.5H109Z"
      />
      {/* T */}
      <path fill={ink} d="M168 10H236V19.5H208.5V54H195.5V19.5H168V10Z" />
      {/* E */}
      <path fill={ink} d="M246 10H309V19.5H259V27.2H303V36.5H259V44.5H310V54H246V10Z" />
      {/* N */}
      <path fill={ink} d="M322 10H336.5L383 41.5V10H396V54H381.5L335 22.5V54H322V10Z" />
      {/* Signature Gradient Purple A */}
      <path
        fill={`url(#${gradId})`}
        fillRule="evenodd"
        d="M435 10H455L486 54H469C459 38.5 439 38 421 54H404L435 10ZM445 17.5L458.5 33.8C448.5 30.2 438.5 31.8 429 37.2L445 17.5Z"
      />
      {/* R */}
      <path
        fill={ink}
        fillRule="evenodd"
        d="M496 10H540C555 10 564 15.5 564 25C564 32.5 557 37.5 546 39.2L566 54H549L531.5 40H509V54H496V10ZM509 19.5V31.5H538C546 31.5 550 29 550 25.5C550 22 546 19.5 538 19.5H509Z"
      />
      {/* Y */}
      <path
        fill={ink}
        d="M568 10H584.5L603 31.5L621.5 10H638L609.5 39.5V54H596.5V39.5L568 10Z"
      />
      {/* Registered Trademark */}
      <circle cx="649" cy="11" r="6.5" stroke={ink} strokeWidth="1.35" />
      <path
        fill={ink}
        d="M646.6 7.6H649.4C650.8 7.6 651.6 8.3 651.6 9.4C651.6 10.2 651.1 10.8 650.3 11L651.8 14.2H650.4L649.1 11.2H647.8V14.2H646.6V7.6ZM647.8 8.6V10.2H649.3C650 10.2 650.4 9.9 650.4 9.4C650.4 8.9 650 8.6 649.3 8.6H647.8Z"
      />

      {withTagline && (
        <>
          <rect x="40" y="79" width="54" height="3.8" rx="1.9" fill="#7C3AED" />
          <text
            x="332"
            y="85.5"
            textAnchor="middle"
            fill={mutedInk}
            fontFamily="'Space Grotesk', 'Inter', system-ui, sans-serif"
            fontSize="13.5"
            fontWeight="600"
            letterSpacing="6.2"
          >
            WHERE TECHNOLOGY EVOLVES
          </text>
          <rect x="570" y="79" width="54" height="3.8" rx="1.9" fill="#7C3AED" />
        </>
      )}
    </svg>
  );
}
