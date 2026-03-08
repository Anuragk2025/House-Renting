import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Building2, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PropertyFilters } from "@/components/PropertyFilters";
import { PropertyCard } from "@/components/PropertyCard";
import { BookingDialog } from "@/components/BookingDialog";
import { useAuth } from "@/context/AuthContext";
import { useFavorites } from "@/context/FavoritesContext";
import { FALLBACK_PROPERTY_IMAGES, HERO_IMAGE } from "@/constants/appData";
import { apiClient, parseApiError } from "@/api/client";
import { toast } from "@/components/ui/sonner";

const defaultFilters = {
  search: "",
  location: "",
  min_price: "",
  max_price: "",
  property_type: "",
};

export const HomePage = () => {
  const [filters, setFilters] = useState(defaultFilters);
  const [properties, setProperties] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [selectedProperty, setSelectedProperty] = useState(null);
  const [bookingOpen, setBookingOpen] = useState(false);
  const { user } = useAuth();
  const { favoriteIds, isFavorite, toggleFavorite } = useFavorites();

  const applyFallbackImage = (property, index) => ({
    ...property,
    image_url: property.image_url || FALLBACK_PROPERTY_IMAGES[index % FALLBACK_PROPERTY_IMAGES.length],
  });

  const fetchProperties = async (nextFilters = filters) => {
    setIsLoading(true);
    try {
      const query = Object.fromEntries(
        Object.entries(nextFilters).filter(([, value]) => value !== ""),
      );
      const response = await apiClient.get("/properties", { params: query });
      setProperties(response.data.map(applyFallbackImage));
    } catch (error) {
      toast.error(parseApiError(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProperties(defaultFilters);
  }, []);

  const visibleProperties = useMemo(() => {
    if (!showFavoritesOnly) return properties;
    return properties.filter((property) => favoriteIds.includes(property.id));
  }, [showFavoritesOnly, properties, favoriteIds]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleSearch = () => {
    fetchProperties(filters);
  };

  const handleClear = () => {
    setFilters(defaultFilters);
    fetchProperties(defaultFilters);
  };

  const openBookingDialog = (property) => {
    setSelectedProperty(property);
    setBookingOpen(true);
  };

  return (
    <main className="pb-20" data-testid="home-page">
      <section className="relative min-h-[78vh] overflow-hidden" data-testid="hero-section">
        <img src={HERO_IMAGE} alt="Luxury interior" className="absolute inset-0 h-full w-full object-cover object-center" data-testid="hero-image" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/40 to-black/20" />
        <div className="relative mx-auto flex min-h-[78vh] max-w-7xl items-end px-4 pb-16 md:px-8 md:pb-20">
          <div className="max-w-3xl space-y-6 fade-in-up">
            <p className="text-sm uppercase tracking-[0.3em] text-amber-300" data-testid="hero-kicker">Premium rentals, curated for modern living</p>
            <h1 className="text-4xl font-serif leading-tight text-white sm:text-5xl lg:text-6xl" data-testid="hero-title">
              Find a home that feels designed for your next chapter.
            </h1>
            <p className="max-w-2xl text-sm text-stone-100 sm:text-base" data-testid="hero-subtitle">
              Browse verified Indian rental listings, filter by city and budget, and request bookings in one smooth workflow.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button data-testid="hero-explore-button" className="rounded-sm bg-emerald-900 px-7 py-6 text-white hover:bg-emerald-800" onClick={() => document.getElementById("listing-section")?.scrollIntoView({ behavior: "smooth" })}>
                Explore Listings
              </Button>
              <Button asChild data-testid="hero-list-property-button" variant="outline" className="rounded-sm border-white bg-white/10 px-7 py-6 text-white hover:bg-white/20">
                <Link to="/list-property">List Your Property</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto mt-8 max-w-7xl px-4 md:px-8" data-testid="value-props-section">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-sm border border-stone-200 bg-white p-6" data-testid="value-prop-verified">
            <ShieldCheck className="h-5 w-5 text-emerald-900" />
            <h2 className="mt-4 text-lg font-semibold text-stone-900">Verified Owners</h2>
            <p className="mt-2 text-sm text-stone-600">Admin moderation ensures every listing is reviewed before it goes live.</p>
          </div>
          <div className="rounded-sm border border-stone-200 bg-white p-6" data-testid="value-prop-discovery">
            <Building2 className="h-5 w-5 text-emerald-900" />
            <h2 className="mt-4 text-lg font-semibold text-stone-900">Smart Discovery</h2>
            <p className="mt-2 text-sm text-stone-600">Filter by Mumbai, Bengaluru, Delhi, Pune and more to shortlist homes that fit.</p>
          </div>
          <div className="rounded-sm border border-stone-200 bg-white p-6" data-testid="value-prop-booking">
            <Sparkles className="h-5 w-5 text-emerald-900" />
            <h2 className="mt-4 text-lg font-semibold text-stone-900">Simple Booking Requests</h2>
            <p className="mt-2 text-sm text-stone-600">Tenants send requests; owners review and approve from their dashboard.</p>
          </div>
        </div>
      </section>

      <section id="listing-section" className="mx-auto mt-14 max-w-7xl space-y-8 px-4 md:px-8" data-testid="listing-section">
        <div className="flex items-end justify-between gap-6">
          <div>
            <p className="text-xs uppercase tracking-[0.24em] text-stone-500" data-testid="listings-kicker">Curated collection</p>
            <h2 className="mt-3 text-3xl font-serif text-stone-900 sm:text-4xl" data-testid="listings-title">Homes Available Right Now</h2>
          </div>
          <p className="text-sm text-stone-600" data-testid="listings-count-label">{visibleProperties.length} result(s)</p>
        </div>

        <PropertyFilters
          filters={filters}
          onChange={handleFilterChange}
          onSearch={handleSearch}
          onClear={handleClear}
          showFavoritesOnly={showFavoritesOnly}
          onToggleFavorites={() => setShowFavoritesOnly((prev) => !prev)}
        />

        {isLoading ? (
          <div className="rounded-sm border border-stone-200 bg-white p-8 text-center" data-testid="properties-loading-state">
            <p className="text-sm text-stone-600">Loading properties...</p>
          </div>
        ) : visibleProperties.length === 0 ? (
          <div className="rounded-sm border border-stone-200 bg-white p-8 text-center" data-testid="properties-empty-state">
            <p className="text-sm text-stone-600">No properties found for the selected filters.</p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3" data-testid="properties-grid">
            {visibleProperties.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                canBook={user?.role === "tenant"}
                isFavorite={isFavorite(property.id)}
                onToggleFavorite={toggleFavorite}
                onBookNow={openBookingDialog}
              />
            ))}
          </div>
        )}
      </section>

      <BookingDialog
        open={bookingOpen}
        onOpenChange={setBookingOpen}
        property={selectedProperty}
        onBooked={() => toast.success("Track request status from your tenant dashboard")}
      />
    </main>
  );
};
