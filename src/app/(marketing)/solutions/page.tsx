// src/app/(marketing)/solutions/page.tsx
'use client';

import Link from 'next/link';
import { ArrowRight, School, Users, GraduationCap, Building } from 'lucide-react';

const solutions = [
  {
    id: 'for-universities',
    title: 'For Universities',
    description: 'Verify student documents in minutes, not weeks. Reduce fraud and speed up admissions.',
    href: '/solutions/for-universities',
    icon: School,
  },
  {
    id: 'for-students',
    title: 'For Students',
    description: 'Get your bank statements and academic records verified quickly for your applications.',
    href: '/solutions/for-students',
    icon: GraduationCap,
  },
  {
    id: 'for-sponsors',
    title: 'For Sponsors',
    description: 'Provide secure, legally-binding financial attestations for the students you support.',
    href: '/solutions/for-sponsors',
    icon: Users,
  },
  {
    id: 'for-agents',
    title: 'For Agents & Partners',
    description: 'Join our partner program and earn commissions for helping students get verified.',
    href: '/solutions/for-agents',
    icon: Building,
  },
];

export default function SolutionsHubPage() {
  return (
    <div className="bg-white">
      {/* Hero */}
      <section className="py-20 text-center">
        <p className="text-sm font-semibold text-blue-600 uppercase tracking-wider">Solutions</p>
        <h1 className="text-5xl font-bold text-gray-900 mt-2 mb-4">A Solution for Everyone</h1>
        <p className="text-xl text-gray-600 max-w-2xl mx-auto">
          Whether you're a university, a student, a sponsor, or an agent, we have a tailored solution to meet your verification needs.
        </p>
      </section>

      {/* Solutions Grid */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid md:grid-cols-2 gap-8">
            {solutions.map((solution) => (
              <Link key={solution.id} href={solution.href} passHref>
                <div className="group bg-white p-8 rounded-lg shadow-md hover:shadow-xl transition-shadow cursor-pointer">
                  <solution.icon className="w-12 h-12 text-blue-600 mb-4" />
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">{solution.title}</h2>
                  <p className="text-gray-600 mb-4">{solution.description}</p>
                  <div className="flex items-center text-blue-600 font-semibold">
                    Learn more <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}