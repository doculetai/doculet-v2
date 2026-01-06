/**
 * Contact Hero Section
 *
 * Static hero section for the contact page.
 */

export function ContactHero() {
  return (
    <section className="relative pt-32 pb-16 overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#021845] via-[#053195] to-[#042878]">
        <div className="absolute inset-0 opacity-10">
          <div
            style={{
              backgroundImage: `radial-gradient(circle at 1px 1px, rgba(255,255,255,0.3) 1px, transparent 0)`,
              backgroundSize: '40px 40px',
            }}
            className="absolute inset-0"
          />
        </div>
      </div>

      {/* Diagonal cut */}
      <div className="absolute bottom-0 left-0 right-0 h-16 bg-surface-cream [clip-path:polygon(0_100%,100%_0,100%_100%)]" />

      <div className="relative mx-auto max-w-7xl px-6 lg:px-8 text-center">
        <h1 className="text-display-xl text-white">
          Get in Touch
        </h1>
        <p className="mt-6 text-xl text-white/70 max-w-2xl mx-auto">
          Have a question or need assistance? We&apos;re here to help.
          Fill out the form below and we&apos;ll get back to you shortly.
        </p>
      </div>
    </section>
  )
}
