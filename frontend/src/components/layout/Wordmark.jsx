import { Link } from 'react-router-dom';
import { Paddle } from '../ui/Paddle';

export const Wordmark = ({ light = false, className = '' }) => (
  <Link to="/" className={`inline-flex items-center gap-2 ${light ? 'text-white' : 'text-ink'} ${className}`} aria-label="LiveBid home">
    <Paddle tone={light ? 'light' : 'lead'} className="h-8">L</Paddle>
    <span className="display text-xl">LiveBid</span>
  </Link>
);
