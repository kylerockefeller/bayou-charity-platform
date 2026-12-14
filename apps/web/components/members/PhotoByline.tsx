export function PhotoByline({ credit, className }: { credit: string | null | undefined; className?: string }) {
  if (!credit) return null;
  return (
    <p className={className ?? 'font-serif text-xs text-text-mid dark:text-cream/70'}>
      {credit}
    </p>
  );
}
