'use client';
import React from 'react';
import {
  NavigationBar,
  Hero,
  Statistic,
  TestimonialCard,
  ImageCarousel,
  Footer,
} from '@/interface/components/ui';
import { StudentDashboardInitialData } from '../StudentDashboardClient';

interface BrexDashboardClientProps {
  initialData: StudentDashboardInitialData;
}

const BrexDashboardClient: React.FC<BrexDashboardClientProps> = ({ initialData }) => {
  const { documents, wallet: _wallet } = initialData;
  const verifiedDocuments = documents?.items.filter((d) => d.status === 'verified').length || 0;
  const pendingDocuments = documents?.items.filter((d) => d.status !== 'verified').length || 0;

  return (
    <div>
      <NavigationBar
        logo={<span>Doculet</span>}
        links={[
          { label: 'Dashboard', href: '/student/brex-dashboard' },
          { label: 'Documents', href: '/student/documents' },
          { label: 'Sponsors', href: '/student/sponsors' },
          { label: 'Wallet', href: '/student/wallet' },
        ]}
      />
      <Hero
        headline="Welcome to your Doculet Dashboard"
        description="This is a Brex-inspired dashboard, built with DDD and Clean Architecture."
        ctaText="Get Started"
        ctaHref="/student/documents/upload"
      />
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <Statistic label="Total Documents" value={documents?.total.toString() || '0'} />
          <Statistic label="Verified Documents" value={verifiedDocuments.toString()} />
          <Statistic label="Pending Documents" value={pendingDocuments.toString()} />
        </div>
      </div>
      <div className="bg-gray-50">
        <div className="container mx-auto px-4 py-12">
          <TestimonialCard
            quote="Doculet has been a game-changer for me. It's so easy to manage my documents and get them verified."
            author={{
              name: 'John Doe',
              title: 'Student',
              avatarUrl: 'https://i.pravatar.cc/150?u=a042581f4e29026704d',
            }}
            company={{
              name: 'University of Example',
              logoUrl: 'https://logo.clearbit.com/example.edu',
            }}
          />
        </div>
      </div>
      <ImageCarousel
        images={[
          { src: 'https://logo.clearbit.com/google.com', alt: 'Google', width: 100, height: 40 },
          { src: 'https://logo.clearbit.com/facebook.com', alt: 'Facebook', width: 100, height: 40 },
          { src: 'https://logo.clearbit.com/apple.com', alt: 'Apple', width: 100, height: 40 },
          { src: 'https://logo.clearbit.com/amazon.com', alt: 'Amazon', width: 100, height: 40 },
          { src: 'https://logo.clearbit.com/microsoft.com', alt: 'Microsoft', width: 100, height: 40 },
          { src: 'https://logo.clearbit.com/netflix.com', alt: 'Netflix', width: 100, height: 40 },
        ]}
      />
      <Footer
        columns={[
          {
            title: 'Product',
            links: [
              { label: 'Dashboard', href: '/student/brex-dashboard' },
              { label: 'Documents', href: '/student/documents' },
              { label: 'Sponsors', href: '/student/sponsors' },
              { label: 'Wallet', href: '/student/wallet' },
            ],
          },
          {
            title: 'Company',
            links: [
              { label: 'About', href: '/about' },
              { label: 'Careers', href: '/careers' },
              { label: 'Contact', href: '/contact' },
            ],
          },
          {
            title: 'Resources',
            links: [
              { label: 'Blog', href: '/blog' },
              { label: 'Help', href: '/help' },
              { label: 'Privacy', href: '/privacy' },
              { label: 'Terms', href: '/terms' },
            ],
          },
        ]}
        socialLinks={[
          { icon: <span>FB</span>, href: 'https://facebook.com' },
          { icon: <span>TW</span>, href: 'https://twitter.com' },
          { icon: <span>LI</span>, href: 'https://linkedin.com' },
        ]}
      />
    </div>
  );
};

export default BrexDashboardClient;
