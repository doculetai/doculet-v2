// src/app/(marketing)/solutions/for-students/page.tsx
'use client';

import Link from 'next/link';
import { ArrowRight, Upload, Shield, Send, CheckCircle } from 'lucide-react';
import { Button } from '@/interface/components/ui';

const studentSolution = {
  hero: {
    title: 'Your US University Application, Verified.',
    description: 'Applying to universities in the US from Nigeria? Get your financial and academic documents verified in minutes, not weeks. Show admissions teams you’re a candidate they can trust.',
    cta: { text: 'Create Your Free Account', href: '/signup' },
  },
  howItWorks: {
    title: 'A Simple Path to a Verified Application',
    steps: [
      { icon: Upload, title: 'Upload Your Documents', description: 'Securely upload your bank statements, academic records, and other required documents.' },
      { icon: Shield, title: 'Instant & Secure Verification', description: 'We use official connections and AI to verify your documents against the source, ensuring authenticity.' },
      { icon: Send, title: 'Share Your Verified Certificate', description: 'Receive a tamper-proof certificate with a unique QR code that you can share with any US university.' },
    ],
  },
  benefits: {
    title: 'Designed for Your Success',
    points: [
      { icon: CheckCircle, text: 'Accelerate your US application timeline.' },
      { icon: CheckCircle, text: 'Build immediate trust with admissions officers.' },
      { icon: CheckCircle, text: 'Meet financial proof requirements with confidence.' },
      { icon: CheckCircle, text: 'Ensure your data is secure and private, every step of the way.' },
    ],
  },
  testimonial: {
    quote: 'Doculet was a lifesaver. Getting my proof of funds verified was so fast and easy. It gave me peace of mind when submitting my applications to schools in the US.',
    author: 'Chidi E.',
    org: 'Accepted to a Top US University, Fall 2024',
  },
};

export default function ForStudentsPageV2() {
  const solution = studentSolution;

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
          <div className="grid md:grid-cols-3 gap-10">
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

      {/* Benefits Section */}
      <section className="py-24 bg-gray-50">
        <div className="max-w-4xl mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold">{solution.benefits.title}</h2>
          </div>
          <div className="grid md:grid-cols-2 gap-8">
            {solution.benefits.points.map(point => (
              <div key={point.text} className="flex items-start">
                <div className="bg-green-100 w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mr-4">
                  <point.icon className="w-5 h-5 text-green-600" />
                </div>
                <p className="text-lg text-gray-700">{point.text}</p>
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