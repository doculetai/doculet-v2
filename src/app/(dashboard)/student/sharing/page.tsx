// src/app/(dashboard)/student/sharing/page.tsx
'use client';

import { DashboardPage } from '@/interface/components/layout/DashboardPage';
import { Button } from '@/interface/components/ui';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';

// Mock data for share history
const shareHistory = [
  { id: '1', documentName: 'Bank Statement Q1 2024', sharedWith: 'Harvard University', sharedAt: '2024-06-15', status: 'Viewed' },
  { id: '2', documentName: 'Academic Transcript', sharedWith: 'Stanford University', sharedAt: '2024-06-10', status: 'Pending' },
  { id: '3', documentName: 'Proof of Funds', sharedWith: 'MIT', sharedAt: '2024-06-05', status: 'Accepted' },
];

export default function ShareHistoryPage() {
  return (
    <DashboardPage
      title="Share History"
      description="A log of all the documents you have shared with institutions."
      actions={
        <Link href="/student/documents?action=share" passHref>
          <Button>Share a Document</Button>
        </Link>
      }
    >
      <div className="bg-white rounded-lg shadow-md">
        <ul className="divide-y divide-gray-200">
          {shareHistory.map(item => (
            <li key={item.id} className="p-4 flex justify-between items-center">
              <div>
                <p className="font-semibold">{item.documentName}</p>
                <p className="text-sm text-gray-500">Shared with {item.sharedWith} on {item.sharedAt}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                  item.status === 'Viewed' ? 'bg-blue-100 text-blue-800' :
                  item.status === 'Accepted' ? 'bg-green-100 text-green-800' :
                  'bg-yellow-100 text-yellow-800'
                }`}>
                  {item.status}
                </span>
                <ArrowRight className="w-4 h-4 text-gray-400" />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </DashboardPage>
  );
}
