export default function InitialSkeleton() {
  return (
    <div
      className="min-h-screen bg-white flex flex-col"
      role="status"
      aria-label="Loading Ramaiah Capital"
    >
      {/* Navbar Skeleton */}
      <header className="border-b border-[#eee] bg-white/95 sticky top-0 z-30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-[#e63847]/15 animate-pulse" />
            <div className="space-y-1.5">
              <div className="h-3.5 w-28 rounded bg-gray-200 animate-pulse" />
              <div className="h-2.5 w-16 rounded bg-gray-100 animate-pulse" />
            </div>
          </div>

          <div className="hidden lg:flex items-center gap-5">
            {[72, 64, 68, 56, 84, 60, 68].map((w, idx) => (
              <div
                key={idx}
                style={{ width: `${w}px` }}
                className="h-3.5 rounded bg-gray-200/80 animate-pulse"
              />
            ))}
          </div>

          <div className="flex items-center gap-3">
            <div className="h-9 w-24 sm:w-28 rounded-lg bg-[#e63847]/20 animate-pulse" />
            <div className="h-9 w-9 rounded-lg bg-gray-100 animate-pulse lg:hidden" />
          </div>
        </div>
      </header>

      {/* Hero Section Skeleton */}
      <section className="bg-gradient-to-b from-[#fff5f6]/60 to-white border-b border-[#f0f0f0]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 md:py-16 grid lg:grid-cols-2 gap-10 items-center">
          <div className="space-y-5">
            <div className="h-6 w-44 rounded-full bg-[#e63847]/15 animate-pulse" />
            <div className="space-y-3">
              <div className="h-9 sm:h-11 w-11/12 rounded-lg bg-gray-200 animate-pulse" />
              <div className="h-9 sm:h-11 w-3/4 rounded-lg bg-gray-200 animate-pulse" />
            </div>
            <div className="space-y-2.5 pt-1">
              <div className="h-4 w-full rounded bg-gray-100 animate-pulse" />
              <div className="h-4 w-5/6 rounded bg-gray-100 animate-pulse" />
              <div className="h-4 w-2/3 rounded bg-gray-100 animate-pulse" />
            </div>
            <div className="flex flex-wrap gap-3 pt-2">
              <div className="h-11 w-36 rounded-lg bg-[#e63847]/25 animate-pulse" />
              <div className="h-11 w-36 rounded-lg bg-gray-200 animate-pulse" />
            </div>
          </div>

          <div className="aspect-[4/3] w-full rounded-2xl bg-gray-200/80 animate-pulse shadow-sm" />
        </div>
      </section>

      {/* Quick Actions Bar Skeleton */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 -mt-6 w-full">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="rounded-xl border border-[#eee] bg-white p-4 shadow-sm flex items-center gap-3"
            >
              <div className="h-10 w-10 rounded-lg bg-[#e63847]/10 animate-pulse shrink-0" />
              <div className="space-y-1.5 flex-1">
                <div className="h-3.5 w-3/4 rounded bg-gray-200 animate-pulse" />
                <div className="h-2.5 w-1/2 rounded bg-gray-100 animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Loan Products Grid Skeleton */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 w-full">
        <div className="text-center max-w-xl mx-auto space-y-3 mb-10">
          <div className="h-4 w-28 rounded-full bg-[#e63847]/15 mx-auto animate-pulse" />
          <div className="h-8 w-64 rounded-lg bg-gray-200 mx-auto animate-pulse" />
          <div className="h-4 w-80 max-w-full rounded bg-gray-100 mx-auto animate-pulse" />
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className={`rounded-2xl border border-[#eee] bg-white p-6 space-y-4 ${
                i === 2 ? 'hidden lg:block' : ''
              }`}
            >
              <div className="h-40 w-full rounded-xl bg-gray-200/80 animate-pulse" />
              <div className="h-5 w-2/3 rounded bg-gray-200 animate-pulse" />
              <div className="space-y-2">
                <div className="h-3.5 w-full rounded bg-gray-100 animate-pulse" />
                <div className="h-3.5 w-5/6 rounded bg-gray-100 animate-pulse" />
              </div>
              <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
                <div className="h-4 w-24 rounded bg-[#e63847]/15 animate-pulse" />
                <div className="h-4 w-20 rounded bg-gray-100 animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
