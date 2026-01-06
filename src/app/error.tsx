'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { Logo } from '@/interface/components/branding'
import { Button, buttonVariants } from '@/interface/components/ui'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    // Log the error to an error reporting service
    console.error('Application error:', error)
  }, [error])

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted/20 px-4">
      <div className="max-w-md w-full text-center space-y-8">
        <div className="flex justify-center">
          <Logo context="error" location="header" size={{ width: 120, height: 40 }} showText={true} />
        </div>

        <div className="space-y-4">
          <h1 className="text-6xl font-bold text-primary">500</h1>
          <h2 className="text-2xl font-semibold text-foreground">Something went wrong</h2>
          <p className="text-muted-foreground">
            We encountered an unexpected error. Please try again or contact support if the problem persists.
          </p>
          {error.digest && (
            <p className="text-xs text-muted-foreground font-mono">
              Error ID: {error.digest}
            </p>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button onClick={reset}>Try Again</Button>
          <Link href="/" className={buttonVariants({ variant: 'outline' })}>
            Go Home
          </Link>
        </div>
      </div>
    </div>
  )
}

