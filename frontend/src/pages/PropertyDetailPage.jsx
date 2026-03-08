import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Bath, BedDouble, Heart, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BookingDialog } from "@/components/BookingDialog";
import { useAuth } from "@/context/AuthContext";
import { useFavorites } from "@/context/FavoritesContext";
import { apiClient, parseApiError } from "@/api/client";
import { toast } from "@/components/ui/sonner";
import { formatIndianShortCurrency } from "@/lib/currency";

const statusStyles = {
  approved: "bg-emerald-100 text-emerald-900",
  pending: "bg-amber-100 text-amber-800",
  rejected: "bg-red-100 text-red-700",
};

export const PropertyDetailPage = () => {
  const { propertyId } = useParams();
  const [property, setProperty] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [bookingOpen, setBookingOpen] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();
  const { isFavorite, toggleFavorite } = useFavorites();

  useEffect(() => {
    const fetchProperty = async () => {
      try {
        const response = await apiClient.get(`/properties/${propertyId}`);
        setProperty(response.data);
      } catch (error) {
        toast.error(parseApiError(error));
        navigate("/");
      } finally {
        setIsLoading(false);
      }
    };
    fetchProperty();
  }, [propertyId, navigate]);

  if (isLoading) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-14 md:px-8" data-testid="property-detail-loading">
        <p className="text-sm text-stone-600">Loading property...</p>
      </main>
    );
  }

  if (!property) {
    return null;
  }

  const canEdit = user && (user.role === "admin" || user.id === property.owner_id);

  return (
    <main className="mx-auto max-w-7xl space-y-8 px-4 py-14 md:px-8" data-testid="property-detail-page">
      <section className="grid gap-8 lg:grid-cols-[1.3fr_1fr]">
        <div className="overflow-hidden rounded-sm border border-stone-200 bg-white">
          <div className="aspect-[16/10]">
            <img src={property.image_url} alt={property.title} className="h-full w-full object-cover object-center" data-testid="property-detail-image" />
          </div>
        </div>

        <div className="space-y-6 rounded-sm border border-stone-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between gap-4">
            <h1 className="text-4xl font-serif text-stone-900" data-testid="property-detail-title">{property.title}</h1>
            <Badge className={statusStyles[property.status]} data-testid="property-detail-status">{property.status}</Badge>
          </div>
          <p className="flex items-center gap-2 text-sm text-stone-600" data-testid="property-detail-location"><MapPin className="h-4 w-4" /> {property.location}</p>
          <p className="text-2xl font-semibold text-emerald-900" data-testid="property-detail-price">{formatIndianShortCurrency(property.price)}/month</p>

          <div className="grid grid-cols-2 gap-4 text-sm text-stone-700">
            <p className="flex items-center gap-2" data-testid="property-detail-bedrooms"><BedDouble className="h-4 w-4" /> {property.bedrooms} bedrooms</p>
            <p className="flex items-center gap-2" data-testid="property-detail-bathrooms"><Bath className="h-4 w-4" /> {property.bathrooms} bathrooms</p>
            <p data-testid="property-detail-type">Type: {property.property_type}</p>
            <p data-testid="property-detail-owner">Owner: {property.owner_name}</p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button
              className="rounded-sm border border-stone-300 bg-white text-stone-800 hover:bg-stone-100"
              onClick={() => toggleFavorite(property.id)}
              data-testid="property-detail-favorite-button"
            >
              <Heart className={`mr-2 h-4 w-4 ${isFavorite(property.id) ? "fill-amber-500 text-amber-600" : ""}`} />
              {isFavorite(property.id) ? "Saved" : "Save"}
            </Button>
            {user?.role === "tenant" && (
              <Button className="rounded-sm bg-emerald-900 text-white hover:bg-emerald-800" onClick={() => setBookingOpen(true)} data-testid="property-detail-book-button">
                Request Booking
              </Button>
            )}
            {canEdit && (
              <Button asChild variant="outline" className="rounded-sm" data-testid="property-detail-edit-link">
                <Link to={`/properties/${property.id}/edit`}>Edit Property</Link>
              </Button>
            )}
          </div>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-sm border border-stone-200 bg-white p-6 lg:col-span-2" data-testid="property-detail-description-card">
          <h2 className="text-2xl font-serif text-stone-900">Description</h2>
          <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-stone-700" data-testid="property-detail-description">
            {property.description}
          </p>
        </div>
        <div className="rounded-sm border border-stone-200 bg-white p-6" data-testid="property-detail-amenities-card">
          <h2 className="text-2xl font-serif text-stone-900">Amenities</h2>
          <ul className="mt-4 space-y-2 text-sm text-stone-700">
            {property.amenities.length === 0 ? (
              <li data-testid="property-detail-amenities-empty">No amenities listed.</li>
            ) : (
              property.amenities.map((amenity, index) => (
                <li key={`${amenity}-${index}`} className="rounded-sm border border-stone-200 px-3 py-2" data-testid={`property-detail-amenity-${index}`}>
                  {amenity}
                </li>
              ))
            )}
          </ul>
        </div>
      </section>

      <BookingDialog
        open={bookingOpen}
        onOpenChange={setBookingOpen}
        property={property}
        onBooked={() => toast.success("Booking request sent")}
      />
    </main>
  );
};
