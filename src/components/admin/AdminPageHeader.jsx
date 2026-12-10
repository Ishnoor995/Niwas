/**
 * Architectural header bar matching Niwas homepage section styling.
 */
export default function AdminPageHeader({
  indexCode,
  eyebrow,
  title,
  accent,
  description,
  children,
}) {
  return (
    <div className="relative pb-7 mb-2">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.2em]">
            {indexCode && (
              <span className="font-display text-[#6E7872]">{indexCode}</span>
            )}
            <span className="inline-flex items-center gap-1.5 text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse-dot shadow-[0_0_8px_#34D399]" />
              {eyebrow}
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-light tracking-tight text-[#F4F5F3]">
            {title}{' '}
            {accent && (
              <span className="bg-gradient-to-r from-emerald-300 via-teal-200 to-emerald-400 bg-clip-text font-medium text-transparent">
                {accent}
              </span>
            )}
          </h1>
          {description && (
            <p className="text-xs sm:text-sm text-[#A1ABA5] leading-relaxed">
              {description}
            </p>
          )}
        </div>

        {children && (
          <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
            {children}
          </div>
        )}
      </div>

      <div className="glow-hairline pointer-events-none absolute inset-x-0 bottom-0 h-px" />
    </div>
  );
}
