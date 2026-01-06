import Link from 'next/link'
import { LogoServer } from '@/interface/components/branding'
import { buttonVariants } from '@/interface/components/ui'

export default function Forbidden() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted/20 px-4">
      <div className="max-w-md w-full text-center space-y-8">
        <div className="flex justify-center">
          <LogoServer context="error" location="header" size={{ width: 120, height: 40 }} showText={true} />
        </div>

        <div className="space-y-4">
          <h1 className="text-6xl font-bold text-primary">403</h1>
          <h2 className="text-2xl font-semibold text-foreground">Access Forbidden</h2>
          <p className="text-muted-foreground">
            You don't have permission to access this resource. If you believe this is an error, please contact support.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link href="/" className={buttonVariants()}>
            Go Home
          </Link>
          <Link href="/dashboard" className={buttonVariants({ variant: 'outline' })}>
            Go to Dashboard
          </Link>
        </div>
      </div>
    </div>
  )
}

