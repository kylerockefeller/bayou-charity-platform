import type { ReactNode } from 'react';

export function ScienceDetails({
  title,
  lead,
  children,
}: {
  title: string;
  lead: string;
  children: ReactNode;
}) {
  return (
    <details className="group glass-card dark:glass-card--dark overflow-hidden">
      <summary className="flex flex-col sm:flex-row sm:items-center gap-4 p-6 cursor-pointer list-none select-none hover:bg-cream/60 dark:hover:bg-green-water/10 transition-colors [&::-webkit-details-marker]:hidden">
        <div className="flex-1 min-w-0">
          <h3 className="font-display text-2xl text-green-deep dark:text-gold mb-1">{title}</h3>
          <p className="font-serif text-sm text-text-mid dark:text-cream/70 leading-relaxed">{lead}</p>
        </div>
        <span className="inline-flex items-center justify-center gap-2 shrink-0 self-start sm:self-center font-serif font-semibold text-amber border border-amber rounded-full px-4 py-2 group-open:bg-amber group-open:text-green-deep transition-colors">
          <span className="group-open:hidden">Show details</span>
          <span className="hidden group-open:inline">Hide details</span>
          <svg
            className="w-4 h-4 transition-transform group-open:rotate-180"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </span>
      </summary>
      <div className="px-6 pb-8">{children}</div>
    </details>
  );
}
