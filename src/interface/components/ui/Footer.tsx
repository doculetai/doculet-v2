
import React from 'react';
import Link from 'next/link';

interface FooterProps {
  columns: {
    title: string;
    links: {
      label: string;
      href: string;
    }[];
  }[];
  socialLinks: {
    icon: React.ReactNode;
    href: string;
  }[];
}

const Footer: React.FC<FooterProps> = ({ columns, socialLinks }) => {
  return (
    <footer className="bg-gray-800 text-white">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {columns.map((column) => (
            <div key={column.title}>
              <h3 className="text-heading-md text-fg mb-4">{column.title}</h3>
              <ul>
                {column.links.map((link) => (
                  <li key={link.href} className="mb-2">
                    <Link href={link.href} className="text-fg-muted hover:text-fg">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-8 border-t border-gray-700 pt-8 flex justify-between items-center">
          <p className="text-body-sm text-fg-muted">&copy; {new Date().getFullYear()} Doculet. All rights reserved.</p>
          <div className="flex space-x-4">
            {socialLinks.map((link) => (
              <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer" className="text-fg-muted hover:text-fg">
                {link.icon}
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
