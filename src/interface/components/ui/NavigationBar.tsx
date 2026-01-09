
import React from 'react';
import Link from 'next/link';
import { Button } from './Button';
import Icon from './Icon';

interface NavigationBarProps {
  logo: React.ReactNode;
  links: {
    label: string;
    href: string;
  }[];
}

const NavigationBar: React.FC<NavigationBarProps> = ({ logo, links }) => {
  return (
    <header className="bg-white shadow-md">
      <div className="container mx-auto px-4 py-4 flex justify-between items-center">
        <div className="flex items-center">
          <Link href="/">
            {logo}
          </Link>
          <nav className="hidden md:flex items-center space-x-4 ml-8">
            {links.map((link) => (
              <Link key={link.href} href={link.href} className="text-gray-600 hover:text-gray-800">
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="hidden md:flex items-center space-x-4">
          <Button variant="secondary">Sign In</Button>
          <Button variant="primary">Get Started</Button>
        </div>
        <div className="md:hidden">
          <button>
            <Icon name="menu" className="h-6 w-6" />
          </button>
        </div>
      </div>
    </header>
  );
};

export default NavigationBar;
