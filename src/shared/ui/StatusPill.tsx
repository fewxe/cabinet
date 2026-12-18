const TONE = {
  warning: {
    text: "text-warning",
    dot: "bg-warning shadow-[0_0_16px_var(--color-warning)]",
  },
  error: {
    text: "text-error",
    dot: "bg-error shadow-[0_0_16px_var(--color-error)]",
  },
  neutral: {
    text: "text-muted-foreground",
    dot: "bg-white/45",
  },
} as const;

/** A compact status pill, as the prototype's traffic card header: a glowing dot over a dark rim. */
export function StatusPill({
  label,
  tone,
}: {
  label: string;
  tone: keyof typeof TONE;
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-white/[0.08] bg-white/[0.04] px-3 py-2 text-xs font-bold ${TONE[tone].text}`}
    >
      <span className={`size-2 rounded-full ${TONE[tone].dot}`} />
      {label}
    </span>
  );
}
