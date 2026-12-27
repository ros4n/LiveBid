import { Link } from 'react-router-dom';

const VARIANTS = {
  primary: 'btn-primary',
  light: 'btn-light',
  ghost: 'btn-ghost',
  'outline-light': 'btn-outline-light',
  quiet: 'btn-quiet',
  danger: 'btn-danger',
  'ghost-danger': 'btn-ghost-danger',
};

const SIZES = {
  sm: 'h-9 px-3 text-sm',
  md: 'h-11 px-5 text-[0.9375rem]',
  lg: 'h-12 px-6 text-base',
  block: 'h-12 w-full px-6 text-base',
};

const classesFor = (variant, size, className) =>
  `btn ${VARIANTS[variant] ?? VARIANTS.primary} ${SIZES[size] ?? SIZES.md} ${className}`.trim();

export const Button = ({ variant = 'primary', size = 'md', type = 'button', className = '', children, ...rest }) => (
  <button type={type} className={classesFor(variant, size, className)} {...rest}>
    {children}
  </button>
);

export const ActionLink = ({ to, variant = 'primary', size = 'md', className = '', children, ...rest }) => (
  <Link to={to} className={classesFor(variant, size, className)} {...rest}>
    {children}
  </Link>
);
