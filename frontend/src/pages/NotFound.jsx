import { Container } from '../components/layout/Section';
import { ActionLink } from '../components/ui/Button';

const NotFound = () => (
  <div className="pt-16">
    <Container className="flex min-h-[70dvh] flex-col justify-center py-20">
      <h1 className="display max-w-2xl text-4xl md:text-6xl">This page is not in the catalogue</h1>
      <p className="mt-4 max-w-md text-lg leading-relaxed text-ink-2">
        The address may be wrong, or the lot it pointed to was withdrawn.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <ActionLink to="/all-auctions" size="lg">Browse all lots</ActionLink>
        <ActionLink to="/" variant="ghost" size="lg">Go to the home page</ActionLink>
      </div>
    </Container>
  </div>
);

export default NotFound;
