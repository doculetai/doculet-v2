// src/app/(marketing)/solutions/for-agents/page.tsx
'use client';

import Link from 'next/link';
import { ArrowRight, DollarSign, FileCheck, Headphones, BarChart3 } from 'lucide-react';
import { Button } from '@/interface/components/ui';

const agentSolution = {
  hero: {
    title: 'Partner with Us to Empower Student Success',
    description: 'Join our partner program for education agents. Help students seamlessly verify their documents for US university applications while building a new revenue stream for your business.',
    cta: { text: 'Apply to Become a Partner', href: '/contact?type=agent' },
  },
  
  howItWorks: {
    title: 'Get Started in a Few Simple Steps',
    steps: [
      { step: '01', title: 'Apply to Join', description: 'Submit our straightforward partner application. We review all applications within two business days.' },
      { step: '02', title: 'Onboard & Train', description: 'Once approved, you’ll get access to your partner dashboard, marketing materials, and training resources.' },
      { step: '03', title: 'Refer Students', description: 'Use your unique referral link and resources to help your students get their documents verified.' },
      { step: '04', title: 'Earn Commissions', description: 'Track your referrals and receive competitive, on-time monthly payments for every successful verification.' },
    ],
  },

  benefits: {
    title: 'A Partnership Built for Growth',
    points: [
      { icon: DollarSign, title: 'Competitive Commissions', description: 'Earn a significant commission for every student you refer. No caps, no limits.' },
      { icon: BarChart3, title: 'Partner Dashboard', description: 'Manage your referrals, track earnings, and access analytics—all in one place.' },
      { icon: FileCheck, title: 'Marketing & Sales Resources', description: 'Access a library of co-brandable marketing materials, guides, and email templates.' },
      { icon: Headphones, title: 'Dedicated Support', description: 'Receive priority support from a dedicated partner manager to help you and your students succeed.' },
    ],
  },
  
  testimonial: {
    quote: 'Partnering with this platform has added significant value to our consultancy. Our students have a clear, trusted path for verification, which makes the entire application process smoother. The commission is a great bonus.',
    author: 'Placeholder, Founder',
    org: 'An International Education Consultancy',
  },
};

export default function ForAgentsPageV2() {
  const solution = agentSolution;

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

      {/* Benefits Section */}
      <section className="py-24">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold">{solution.benefits.title}</h2>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-10">
            {solution.benefits.points.map(point => (
              <div key={point.title}>
                <div className="bg-gray-100 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                  <point.icon className="w-6 h-6 text-gray-700" />
                </div>
                <h3 className="text-xl font-semibold mb-2">{point.title}</h3>
                <p className="text-gray-600">{point.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      
      {/* How it Works Section */}
      <section className="py-24 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold">{solution.howItWorks.title}</h2>
          </div>
          <div className="grid md:grid-cols-4 gap-10">
            {solution.howItWorks.steps.map(step => (
              <div key={step.title} className="text-center">
                <p className="text-6xl font-bold text-gray-200 mb-4">{step.step}</p>
                <h3 className="text-xl font-semibold mb-2">{step.title}</h3>
                <p className="text-gray-600">{step.description}</p>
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
          <p className="text-gray-500 text-sm">{solution.testimonial.org}</p>
        </div>
      </section>
    </div>
  );
}