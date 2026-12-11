interface BottleneckBadgeProps {
  bottleneck: 'GPU' | 'CPU';
  confident: boolean;
}

export function BottleneckBadge({ bottleneck, confident }: BottleneckBadgeProps) {
  const styles =
    bottleneck === 'GPU'
      ? 'border-sky-500/35 bg-sky-500/10 text-sky-300'
      : 'border-amber-500/35 bg-amber-500/10 text-amber-300';

  return (
    <span
      title={
        confident
          ? `Clearly ${bottleneck}-limited at this resolution and preset`
          : `Close to balanced (slightly ${bottleneck}-limited)`
      }
      className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${styles}`}
    >
      {bottleneck}
      {!confident ? '~' : ''}
    </span>
  );
}
