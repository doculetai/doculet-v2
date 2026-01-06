/**
 * Stats Row
 *
 * Large numbers with labels - Brex-style metrics display.
 */

export interface Stat {
  value: string
  label: string
  description?: string
}

export interface StatsRowProps {
  stats: Stat[]
  title?: string
  description?: string
}

export function StatsRow({ stats, title, description }: StatsRowProps) {
  return (
    <section className="py-[72px] lg:py-[96px] bg-[var(--marketing-bg-light)]">
      <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
        {(title || description) && (
          <div className="text-center mb-12 lg:mb-16 max-w-[1000px] mx-auto">
            {title && (
              <h2
                className="text-[36px] md:text-[44px] lg:text-[48px] font-semibold mb-4"
                style={{
                  color: 'var(--marketing-text-primary)',
                  letterSpacing: '-1.44px',
                  lineHeight: '1.1',
                }}
              >
                {title}
              </h2>
            )}
            {description && (
              <p
                className="text-[18px] lg:text-[20px]"
                style={{
                  color: 'var(--marketing-text-muted)',
                  letterSpacing: '-0.4px',
                  lineHeight: '1.5',
                }}
              >
                {description}
              </p>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 max-w-[1000px] mx-auto">
          {stats.map((stat, index) => (
            <div key={index} className="text-center">
              <p
                className="text-[48px] lg:text-[72px] font-semibold leading-none mb-3"
                style={{
                  color: 'var(--brand-primary)',
                  letterSpacing: '-1.44px',
                }}
              >
                {stat.value}
              </p>
              <p
                className="text-[13px] font-medium uppercase tracking-[0.08em] mb-1"
                style={{
                  color: 'var(--marketing-text-muted)',
                }}
              >
                {stat.label}
              </p>
              {stat.description && (
                <p
                  className="text-[12px]"
                  style={{
                    color: 'var(--marketing-text-muted)',
                  }}
                >
                  {stat.description}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

