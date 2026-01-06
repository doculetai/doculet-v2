/**
 * Testimonial Carousel
 *
 * Quote cards with author information - Brex-style testimonials.
 */

export interface Testimonial {
  quote: string
  author: string
  role: string
  org: string
}

export interface TestimonialCarouselProps {
  testimonials: Testimonial[]
  title?: string
}

export function TestimonialCarousel({ testimonials, title }: TestimonialCarouselProps) {
  return (
    <section className="py-[72px] lg:py-[96px] bg-white">
      <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
        {title && (
          <div className="text-center mb-12 lg:mb-16 max-w-[1000px] mx-auto">
            <h2
              className="text-[36px] md:text-[44px] lg:text-[48px] font-semibold"
              style={{
                color: 'var(--marketing-text-primary)',
                letterSpacing: '-1.44px',
                lineHeight: '1.1',
              }}
            >
              {title}
            </h2>
          </div>
        )}

        <div className="grid md:grid-cols-3 gap-5 max-w-[1000px] mx-auto">
          {testimonials.map((testimonial, index) => (
            <div
              key={index}
              className="group bg-[var(--marketing-bg-light)] rounded-[12px] p-8 border transition-all duration-500 hover:shadow-marketing-card-hover"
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
              {/* Quote icon */}
              <div
                className="w-10 h-10 rounded-[10px] flex items-center justify-center mb-6 transition-colors duration-300"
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
                <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M14.017 21v-7.391c0-5.704 3.731-9.57 8.983-10.609l.996 2.151c-2.432.917-3.995 3.638-3.995 5.849h4v10h-9.984zm-14.017 0v-7.391c0-5.704 3.748-9.57 9-10.609l.996 2.151c-2.432.917-3.996 3.638-3.996 5.849h3.983v10h-9.983z" />
                </svg>
              </div>

              {/* Quote text */}
              <p
                className="text-[16px] leading-[1.6] mb-8"
                style={{
                  color: 'var(--marketing-text-primary)',
                  letterSpacing: '-0.32px',
                }}
              >
                &ldquo;{testimonial.quote}&rdquo;
              </p>

              {/* Author */}
              <div
                className="flex items-center gap-3 pt-6 border-t transition-colors duration-300"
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
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center transition-colors duration-300"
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
                  <span className="text-white font-semibold text-[13px]">
                    {testimonial.author
                      .split(' ')
                      .map((n) => n[0])
                      .join('')}
                  </span>
                </div>
                <div>
                  <p
                    className="font-semibold text-[14px] transition-colors duration-300"
                    style={{
                      color: 'var(--marketing-text-primary)',
                      letterSpacing: '-0.28px',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.color = 'var(--brand-primary)'
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.color = 'var(--marketing-text-primary)'
                    }}
                  >
                    {testimonial.author}
                  </p>
                  <p
                    className="text-[13px]"
                    style={{
                      color: 'var(--marketing-text-muted)',
                      letterSpacing: '-0.26px',
                    }}
                  >
                    {testimonial.role}, {testimonial.org}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

