/**
 * Loading State for Student Dashboard
 *
 * Shows a loading skeleton while the page is being rendered.
 * This provides better UX during client-side navigation.
 */

export default function StudentDashboardLoading() {
  return (
    <div className="space-y-8 animate-pulse">
      {/* Welcome Section Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-2">
          <div className="h-8 w-64 bg-surface-raised rounded" />
          <div className="h-4 w-96 bg-surface-raised rounded" />
        </div>
        <div className="flex gap-3">
          <div className="h-10 w-32 bg-surface-raised rounded" />
          <div className="h-10 w-32 bg-surface-raised rounded" />
        </div>
      </div>

      {/* Stats Grid Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="bg-surface rounded-xl border border-border-light p-5">
            <div className="flex items-start justify-between">
              <div className="space-y-3 flex-1">
                <div className="h-4 w-24 bg-surface-raised rounded" />
                <div className="h-8 w-16 bg-surface-raised rounded" />
                <div className="h-3 w-32 bg-surface-raised rounded" />
              </div>
              <div className="w-10 h-10 bg-surface-raised rounded-xl" />
            </div>
          </div>
        ))}
      </div>

      {/* Content Grid Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column */}
        <div className="lg:col-span-2 space-y-4">
          <div className="h-6 w-32 bg-surface-raised rounded" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-surface rounded-xl border border-border-light p-4">
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 bg-surface-raised rounded-lg" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-3/4 bg-surface-raised rounded" />
                    <div className="h-3 w-1/2 bg-surface-raised rounded" />
                    <div className="h-5 w-20 bg-surface-raised rounded-full mt-2" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          {[...Array(2)].map((_, i) => (
            <div key={i} className="bg-surface rounded-xl border border-border-light p-5">
              <div className="space-y-4">
                <div className="h-4 w-32 bg-surface-raised rounded" />
                <div className="h-8 w-24 bg-surface-raised rounded" />
                <div className="h-10 w-full bg-surface-raised rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

