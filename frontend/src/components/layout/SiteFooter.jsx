import { Link } from 'react-router-dom';
import { FacebookLogo, LinkedinLogo, XLogo } from '@phosphor-icons/react';
import { DEPARTMENTS } from '../../lib/categories';
import { Wordmark } from './Wordmark';

const SOCIALS = [
  { href: 'https://www.facebook.com/roshan.poudel.301303', label: 'Facebook', Icon: FacebookLogo },
  { href: 'https://x.com/PrashantK7738', label: 'X', Icon: XLogo },
  { href: 'https://www.linkedin.com/in/prashantkafle33/', label: 'LinkedIn', Icon: LinkedinLogo },
];

const Column = ({ title, children }) => (
  <nav aria-label={title}>
    <p className="text-sm text-chalk">{title}</p>
    <ul className="mt-3">{children}</ul>
  </nav>
);

const FooterLink = ({ to, children }) => (
  <li>
    <Link to={to} className="inline-block py-1.5 text-[0.9375rem] underline-offset-4 hover:underline">
      {children}
    </Link>
  </li>
);

export const SiteFooter = () => (
  <footer className="on-baize bg-baize-deep text-white">
    <div className="mx-auto max-w-[1360px] px-5 md:px-10">
      <div className="grid grid-cols-2 gap-x-8 gap-y-10 py-14 md:grid-cols-[1.6fr_1fr_1fr_1fr] md:py-16">
        <div className="col-span-2 md:col-span-1">
          <Wordmark light />
          <p className="mt-4 max-w-xs text-[0.9375rem] leading-relaxed text-chalk">
            Timed auctions in rupees. Every bid is public, and the highest one
            at zero takes the lot.
          </p>
          <div className="mt-5 flex gap-2">
            {SOCIALS.map(({ href, label, Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                className="flex h-10 w-10 items-center justify-center rounded-lg text-chalk transition-colors hover:bg-baize hover:text-white"
              >
                <Icon className="h-5 w-5" weight="fill" aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>

        <Column title="Auctions">
          <FooterLink to="/all-auctions">All lots</FooterLink>
          <FooterLink to="/all-auctions?status=live">Live now</FooterLink>
          <FooterLink to="/results">Results</FooterLink>
          <FooterLink to="/create-auction">Sell a lot</FooterLink>
        </Column>

        <Column title="Departments">
          {DEPARTMENTS.map((dept) => (
            <FooterLink key={dept.id} to={`/all-auctions?category=${dept.id}`}>{dept.name}</FooterLink>
          ))}
        </Column>

        <Column title="Account">
          <FooterLink to="/dashboard">Your account</FooterLink>
          <FooterLink to="/login">Sign in</FooterLink>
          <FooterLink to="/register">Join</FooterLink>
          <FooterLink to="/admin/login">Admin</FooterLink>
        </Column>
      </div>

      <div className="flex flex-col gap-2 border-t border-white/20 py-6 text-sm text-chalk md:flex-row md:justify-between">
        <p>&copy; {new Date().getFullYear()} LiveBid</p>
        <p>Built by Prashant Kafle and Roshan Poudel</p>
      </div>
    </div>
  </footer>
);
