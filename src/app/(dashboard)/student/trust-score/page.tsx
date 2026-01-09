// src/app/(dashboard)/student/trust-score/page.tsx
'use client';

import { DashboardPage } from '@/interface/components/layout/DashboardPage';
import { buttonVariants } from '@/interface/components/ui/button-variants';
import { CheckCircle, AlertCircle, ArrowRight } from 'lucide-react';
import Link from 'next/link';

// Mock data for trust score and recommendations
const trustScore = 75;
const recommendations = [
  { text: 'Verify your primary ID document', completed: true },
  { text: 'Verify at least one financial document (e.g., bank statement)', completed: true },
  { text: 'Complete your profile information', completed: true },
  { text: 'Verify an academic document (e.g., transcript)', completed: false },
  { text: 'Get a sponsorship attestation', completed: false },
];

export default function TrustScorePage() {
  return (
    <DashboardPage
      title="Your Trust Score"
      description="Your Trust Score helps institutions quickly assess the completeness and authenticity of your profile."
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1">
          <div className="bg-white rounded-lg shadow-md p-6 text-center">
            <h2 className="text-lg font-semibold mb-2">Current Score</h2>
            <p className="text-6xl font-bold text-blue-600">{trustScore}</p>
            <p className="text-gray-500 mt-2">Good Standing</p>
          </div>
        </div>
        <div className="lg:col-span-2">
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-lg font-semibold mb-4">How to improve your score</h2>
            <ul className="space-y-4">
              {recommendations.map((rec, index) => (
                <li key={index} className="flex items-center">
                  {rec.completed ? (
                    <CheckCircle className="w-6 h-6 text-green-500 mr-3" />
                  ) : (
                    <AlertCircle className="w-6 h-6 text-yellow-500 mr-3" />
                  )}
                  <span className={rec.completed ? 'text-gray-500 line-through' : 'text-gray-800'}>
                    {rec.text}
                  </span>
                  {!rec.completed && (
                    <Link href="/student/documents" className={buttonVariants({ variant: 'ghost', size: 'sm', className: "ml-auto" })}>
                      Go <ArrowRight className="w-4 h-4 ml-1" />
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </DashboardPage>
  );
}
