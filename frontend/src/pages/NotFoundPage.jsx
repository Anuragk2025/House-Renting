import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export const NotFoundPage = () => {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-7xl flex-col items-start justify-center px-4 py-14 md:px-8" data-testid="not-found-page">
      <p className="text-xs uppercase tracking-[0.24em] text-stone-500" data-testid="not-found-code">404</p>
      <h1 className="mt-3 text-5xl font-serif text-stone-900" data-testid="not-found-title">Page not found</h1>
      <p className="mt-3 max-w-xl text-sm text-stone-600" data-testid="not-found-description">
        The page you are looking for does not exist. Return to the HouseHunt homepage.
      </p>
      <Button asChild className="mt-6 rounded-sm bg-emerald-900 text-white hover:bg-emerald-800" data-testid="not-found-home-link">
        <Link to="/">Go Home</Link>
      </Button>
    </main>
  );
};
