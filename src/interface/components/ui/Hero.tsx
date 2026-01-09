
import React from 'react';
import Link from 'next/link';
import { Button } from './Button';

interface HeroProps {
  headline: string;
  description: string;
  ctaText: string;
  ctaHref: string;
}

const Hero: React.FC<HeroProps> = ({ headline, description, ctaText, ctaHref }) => {
  return (
    <section className="bg-gray-50">
      <div className="container mx-auto px-4 py-24 text-center">
        <h1 className="text-display-xl text-fg mb-4">{headline}</h1>
        <p className="text-body-lg text-fg-muted mb-8">{description}</p>
        <Link href={ctaHref}>
          <Button variant="primary" size="lg">
            {ctaText}
          </Button>
        </Link>
      </div>
    </section>
  );
};

export default Hero;
