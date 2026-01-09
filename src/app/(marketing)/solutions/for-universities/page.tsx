// src/app/(marketing)/solutions/for-universities/page.tsx
'use client';

import Link from 'next/link';
import { ArrowRight, Shield, Zap, Layers, BookCopy, Users, Globe } from 'lucide-react';
import { Button } from '@/interface/components/ui';

const universitySolution = {
  hero: {
    title: 'The Standard for Trusted International Document Verification',
    description: 'Our platform provides a scalable, secure, and compliant way to verify international student documents, starting with a comprehensive pilot in Nigeria. Eliminate fraud, accelerate admissions, and accept applications with confidence.',
    cta: { text: 'Request a Demo', href: '/contact?type=university' },
    secondaryCta: { text: 'Explore Platform Features', href: '/features' },
  },
  platformFeatures: [
    {
      icon: Shield,
      title: 'Built for Trust & Compliance',
      description: 'Meet data security standards with a platform designed for FERPA and global privacy regulations. All data is encrypted in transit and at rest.',
    },
    {
      icon: Globe,
      title: 'White-Label & Configurable',
      description: 'Deploy our verification technology under your own brand. Configure rules, identity methods (e.g., BVN/NIN for Nigeria), and more for any country.',
    },
    {
      icon: Zap,
      title: 'Accelerate Verification Times',
      description: 'Reduce verification timelines from weeks to minutes. Our automated system delivers results in real-time, enabling faster admissions decisions.',
    },
    {
      icon: Layers,
      title: 'Seamless Integration',
      description: 'Integrate verification into your existing workflows with our modern REST API, webhooks, or standalone verification portals.',
    },
    {
      icon: BookCopy,
      title: 'Comprehensive Document Support',
      description: 'Verify a wide range of documents, including financial statements, academic transcripts, and identity credentials, with specialized modules per country.',
    },
    {
      icon: Users,
      title: 'Multi-User & Role Support',
      description: 'Set up your admissions team with role-based access to review, manage, and comment on verifications in a collaborative environment.',
    }
  ],
  caseStudy: {
    title: 'Case Study: A Secure Gateway for Nigerian Applicants',
    description: 'Our pilot program in Nigeria demonstrates the power of the platform to solve complex verification challenges in a key international market.',
    metrics: [
      { metric: '99.7%', label: 'Fraud Detection Rate' },
      { metric: '$10M+', label: 'Total Funds Verified (USD Equivalent)' },
      { metric: '85%', label: 'Reduction in Manual Review Time' },
    ],
  },
  testimonials: [
    {
      quote: 'This platform has the potential to be a game-changer for how we handle international applications. The ability to get a trusted, instant signal on financial and academic documents would be invaluable.',
      author: 'Placeholder, Director of International Admissions',
      org: 'A Northeastern Public University',
    },
  ],
};

export default function ForUniversitiesPageV2() {
  const solution = universitySolution;
  const testimonial = solution.testimonials && solution.testimonials.length > 0 ? solution.testimonials[0] : null;

  return (
    <div className="bg-white text-gray-900">
      {/* Hero Section */}
      <section className="py-24 text-center bg-gray-50">
        <div className="max-w-4xl mx-auto px-4">
          <h1 className="text-5xl font-bold tracking-tight mb-6">{solution.hero.title}</h1>
          <p className="text-lg text-gray-600 mb-10">{solution.hero.description}</p>
          <div className="flex justify-center gap-4">
            <Link href={solution.hero.cta.href} passHref><Button size="lg" className="bg-gray-900 text-white hover:bg-gray-700">{solution.hero.cta.text} <ArrowRight className="ml-2" /></Button></Link>
            <Link href={solution.hero.secondaryCta.href} passHref><Button size="lg" variant="outline" className="text-gray-900 border-gray-300 hover:bg-gray-100">{solution.hero.secondaryCta.text}</Button></Link>
          </div>
        </div>
      </section>

      {/* Platform Features Section */}
      <section className="py-24">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold">A Platform Built for Modern Admissions</h2>
            <p className="text-lg text-gray-600 mt-4 max-w-3xl mx-auto">Our white-label solution provides the core infrastructure you need to build a trusted and efficient international verification process.</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-10">
            {solution.platformFeatures.map(feature => (
              <div key={feature.title}>
                <div className="bg-gray-100 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                  <feature.icon className="w-6 h-6 text-gray-700" />
                </div>
                <h3 className="text-xl font-semibold mb-2">{feature.title}</h3>
                <p className="text-gray-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Case Study Section */}
      <section className="py-24 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <p className="text-sm font-semibold text-blue-600 uppercase tracking-wider">Case Study: Nigeria</p>
              <h2 className="text-4xl font-bold mt-4 mb-6">{solution.caseStudy.title}</h2>
              <p className="text-lg text-gray-600">{solution.caseStudy.description}</p>
            </div>
            <div className="grid grid-cols-3 gap-8">
              {solution.caseStudy.metrics.map(metric => (
                <div key={metric.label} className="text-center">
                  <p className="text-5xl font-bold text-blue-600">{metric.metric}</p>
                  <p className="text-sm text-gray-500 mt-2">{metric.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
      
      {/* Testimonial */}
      <section className="py-24">
        <div className="max-w-4xl mx-auto px-4 text-center">
          {testimonial && (
            <>
              <p className="text-2xl italic text-gray-700">&quot;{testimonial.quote}&quot;</p>
              <p className="mt-6 font-semibold">{testimonial.author}</p>
              <p className="text-gray-500 text-sm">{testimonial.org}</p>
            </>
          )}
        </div>
      </section>
    </div>
  );
}