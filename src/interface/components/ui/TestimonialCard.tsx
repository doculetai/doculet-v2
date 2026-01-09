
import React from 'react';
import Image from 'next/image';

interface TestimonialCardProps {
  quote: string;
  author: {
    name: string;
    title: string;
    avatarUrl: string;
  };
  company: {
    name:string;
    logoUrl: string;
  };
}

const TestimonialCard: React.FC<TestimonialCardProps> = ({ quote, author, company }) => {
  return (
    <div className="bg-white p-8 rounded-lg shadow-md">
      <div className="mb-4">
        <Image src={company.logoUrl} alt={company.name} width={100} height={40} />
      </div>
      <p className="text-body-lg text-fg-secondary mb-6">"{quote}"</p>
      <div className="flex items-center">
        <div className="flex-shrink-0">
          <Image
            className="rounded-full"
            src={author.avatarUrl}
            alt={author.name}
            width={48}
            height={48}
          />
        </div>
        <div className="ml-4">
          <p className="text-label-lg text-fg">{author.name}</p>
          <p className="text-body-sm text-fg-muted">{author.title}</p>
        </div>
      </div>
    </div>
  );
};

export default TestimonialCard;
