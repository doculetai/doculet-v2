// src/app/(marketing)/solutions/for-sponsors/page.tsx
'use client';

import Link from 'next/link';
import { ArrowRight, Users, BadgeCheck, FileCheck, CheckCircle2, Shield, Clock, Lock } from 'lucide-react';
import { Button } from '@/interface/components/ui';

const sponsorSolution = {
  hero: {
    title: 'Securely Attest Financial Support for Your Student',
    description: 'Provide a simple, secure, and legally-binding attestation of financial support for a student’s US university application. Our process is designed to protect your privacy while providing universities the trusted verification they require.',
    cta: { text: 'Begin Your Attestation', href: '/sponsor-signup' }, // Assuming a dedicated sponsor signup flow
  },

  howItWorks: {
    title: 'A Simple & Secure 4-Step Process',
    steps: [
      { icon: Users, title: 'Accept the Student\'s Invitation', description: 'Click the secure link the student sends you to begin the attestation process.' },
      { icon: BadgeCheck, title: 'Verify Your Identity', description: 'We use trusted, government-backed methods (like BVN/NIN in Nigeria) to securely confirm your identity. This is a one-time process.' },
      { icon: FileCheck, title: 'Confirm Your Commitment', description: 'Review the financial documents and confirm the scope of your sponsorship.' },
      { icon: CheckCircle2, title: 'Digitally Sign Your Attestation', description: 'Provide your secure, legally-binding digital signature. The student is instantly notified.' },
    ],
  },
  
trustAndSecurity: {
    title: 'Your Security is Our Priority',
    points: [
      { icon: Shield, title: 'Legally Binding', description: 'Our digital attestations are designed to be legally sound and are trusted by institutions.' },
      { icon: Clock, title: 'Fast & Efficient', description: 'The entire process takes only a few minutes, eliminating weeks of paperwork and delays.' },
      { icon: Lock, title: 'Privacy by Design', description: 'Your sensitive financial and personal information is encrypted and is only shared with the institutions you explicitly authorize.' },
    ],
  },

  testimonial: {
    quote: 'The attestation process was surprisingly straightforward and secure. I was happy to see the professional handling of my information, and it helped my nephew’s application immensely.',
    author: 'Dr. O. Adeyemi',
    role: 'Sponsor for a US University Applicant',
  },
};

export default function ForSponsorsPageV2() {
  const solution = sponsorSolution;

  return (
    <div className="bg-white text-gray-900">
      {/* Hero Section */}
      <section className="py-24 text-center bg-gray-50">
        <div className="max-w-4xl mx-auto px-4">
          <h1 className="text-5xl font-bold tracking-tight mb-6">{solution.hero.title}</h1>
          <p className="text-lg text-gray-600 mb-10">{solution.hero.description}</p>
          <div className="flex justify-center">
            <Link href={solution.hero.cta.href} passHref><Button size="lg" className="bg-gray-900 text-white hover:bg-gray-700">{solution.hero.cta.text} <ArrowRight className="ml-2" /></Button></Link>
          </div>
        </div>
      </section>

      {/* How it Works Section */}
      <section className="py-24">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold">{solution.howItWorks.title}</h2>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-10">
            {solution.howItWorks.steps.map(step => (
              <div key={step.title} className="text-center">
                <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6">
                  <step.icon className="w-8 h-8 text-gray-700" />
                </div>
                <h3 className="text-xl font-semibold mb-2">{step.title}</h3>
                <p className="text-gray-600">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust & Security Section */}
      <section className="py-24 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold">{solution.trustAndSecurity.title}</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-10">
            {solution.trustAndSecurity.points.map(point => (
              <div key={point.title}>
                <div className="bg-blue-100 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                  <point.icon className="w-6 h-6 text-blue-600" />
                </div>
                <h3 className="text-xl font-semibold mb-2">{point.title}</h3>
                <p className="text-gray-600">{point.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonial */}
      <section className="py-24">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <p className="text-2xl italic text-gray-700">&quot;{solution.testimonial.quote}&quot;</p>
          <p className="mt-6 font-semibold">{solution.testimonial.author}</p>
          <p className="text-gray-500 text-sm">{solution.testimonial.role}</p>
        </div>
      </section>
    </div>
  );
}