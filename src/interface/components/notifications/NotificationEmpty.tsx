interface NotificationEmptyProps {
  message?: string
}

export function NotificationEmpty({ message = 'No notifications yet' }: NotificationEmptyProps) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="w-12 h-12 rounded-full bg-surface-hover flex items-center justify-center mb-4">
        <BellIcon className="w-6 h-6 text-fg-muted" />
      </div>
      <p className="text-body-md text-fg-muted">{message}</p>
      <p className="text-body-sm text-fg-subtle mt-1">
        We&apos;ll notify you when something important happens
      </p>
    </div>
  )
}

function BellIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
    </svg>
  )
}
