export function Logo({ inverted = false }: { inverted?: boolean }) {
  return (
    <div className="inline-flex items-center gap-3 select-none">
      <div
        className={`w-9 h-9 flex items-center justify-center border ${
          inverted ? 'border-white text-white' : 'border-[#0A0A0A] bg-[#0A0A0A] text-white'
        }`}
      >
        <svg viewBox="0 0 32 32" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.2">
          <path d="M7 7v18M15 7v18M7 16h8M19 7h4a5 5 0 0 1 0 10h-4V7z" />
          <path d="M19 17h4a4 4 0 0 1 0 8h-4v-8z" />
        </svg>
      </div>
      <div className="flex flex-col leading-none">
        <span
          className={`text-base sm:text-lg font-semibold tracking-[0.18em] uppercase ${
            inverted ? 'text-white' : 'text-[#0A0A0A]'
          }`}
        >
          HD MEN&apos;S
        </span>
        <span
          className={`text-[9px] tracking-[0.34em] uppercase mt-0.5 ${
            inverted ? 'text-neutral-400' : 'text-neutral-500'
          }`}
        >
          COLLECTIONS
        </span>
      </div>
    </div>
  );
}
