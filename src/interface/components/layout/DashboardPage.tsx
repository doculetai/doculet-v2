// src/interface/components/layout/DashboardPage.tsx
'use client';

import type { ReactNode } from 'react';

interface DashboardPageProps {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}

export function DashboardPage({ title, description, actions, children }: DashboardPageProps) {
  return (
    <div className="space-y-8">
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
          {description && <p className="mt-1 text-sm text-gray-600">{description}</p>}
        </div>
        {actions && <div className="flex items-center gap-3">{actions}</div>}
      </header>
      <main>
        {children}
      </main>
    </div>
  );
}
