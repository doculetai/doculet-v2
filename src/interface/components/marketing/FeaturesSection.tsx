/**
 * Features Section
 *
 * Grid of feature cards with icons, titles, and descriptions.
 * Brex-style clean design with hover effects.
 */

import { ReactNode } from 'react'

export interface Feature {
  icon: ReactNode
  title: string
  description: string
}

export interface FeaturesSectionProps {
  title?: string
  description?: string
  features: Feature[]
}

export function FeaturesSection({ title, description, features }: FeaturesSectionProps) {
  return (
    <section className="py-[72px] lg:py-[96px] bg-white">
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

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5 max-w-[1000px] mx-auto">
          {features.map((feature, index) => (
            <div
              key={index}
              className="group bg-white rounded-[12px] p-8 border transition-all duration-500 hover:shadow-marketing-card-hover"
              style={{
                borderColor: 'var(--marketing-border)',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'var(--marketing-border-hover)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'var(--marketing-border)'
              }}
            >
              {/* Icon */}
              <div
                className="w-12 h-12 rounded-[10px] flex items-center justify-center mb-6 transition-colors duration-300"
                style={{
                  backgroundColor: 'var(--marketing-text-primary)',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = 'var(--brand-primary)'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'var(--marketing-text-primary)'
                }}
              >
                <div style={{ color: 'white' }}>{feature.icon}</div>
              </div>

              {/* Content */}
              <h3
                className="text-[20px] font-semibold mb-2"
                style={{
                  color: 'var(--marketing-text-primary)',
                  letterSpacing: '-0.4px',
                }}
              >
                {feature.title}
              </h3>
              <p
                className="text-[16px] leading-[1.5]"
                style={{
                  color: 'var(--marketing-text-muted)',
                  letterSpacing: '-0.32px',
                }}
              >
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

