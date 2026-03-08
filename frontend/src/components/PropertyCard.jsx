import { Bath, BedDouble, Heart, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatIndianShortCurrency } from "@/lib/currency";

const statusStyles = {
  approved: "bg-emerald-100 text-emerald-900",
  pending: "bg-amber-100 text-amber-800",
  rejected: "bg-red-100 text-red-700",
};

export const PropertyCard = ({ property, isFavorite, onToggleFavorite, onBookNow, canBook }) => {
  return (
    <article
      className="group overflow-hidden rounded-sm border border-stone-200 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.04)] transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_12px_30px_rgba(0,0,0,0.10)]"
      data-testid={`property-card-${property.id}`}
    >
      <div className="relative aspect-[4/3] overflow-hidden">
        <img
          src={property.image_url}
          alt={property.title}
          className="h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
          data-testid={`property-image-${property.id}`}
        />
        <button
          type="button"
          data-testid={`property-favorite-button-${property.id}`}
          onClick={() => onToggleFavorite(property.id)}
          className="absolute right-3 top-3 rounded-full border border-white/70 bg-white/85 p-2 text-stone-900 transition-colors hover:text-amber-600"
        >
          <Heart className={`h-4 w-4 ${isFavorite ? "fill-amber-500 text-amber-600" : ""}`} />
        </button>
      </div>

      <div className="space-y-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="line-clamp-2 text-xl font-semibold text-stone-900" data-testid={`property-title-${property.id}`}>
            {property.title}
          </h3>
          <Badge className={statusStyles[property.status] || "bg-stone-100 text-stone-700"} data-testid={`property-status-${property.id}`}>
            {property.status}
          </Badge>
        </div>

        <p className="flex items-center gap-2 text-sm text-stone-600" data-testid={`property-location-${property.id}`}>
          <MapPin className="h-4 w-4" /> {property.location}
        </p>

        <div className="flex items-center justify-between text-sm text-stone-600">
          <span className="flex items-center gap-1" data-testid={`property-bedrooms-${property.id}`}>
            <BedDouble className="h-4 w-4" /> {property.bedrooms} bed
          </span>
          <span className="flex items-center gap-1" data-testid={`property-bathrooms-${property.id}`}>
            <Bath className="h-4 w-4" /> {property.bathrooms} bath
          </span>
          <span data-testid={`property-type-${property.id}`}>{property.property_type}</span>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-stone-200 pt-4">
          <p className="text-lg font-semibold text-emerald-900" data-testid={`property-price-${property.id}`}>
            {formatIndianShortCurrency(property.price)}/mo
          </p>
          <div className="flex gap-2">
            <Button asChild variant="outline" className="rounded-sm" data-testid={`property-view-details-link-${property.id}`}>
              <Link to={`/properties/${property.id}`}>Details</Link>
            </Button>
            {canBook && (
              <Button
                className="rounded-sm bg-emerald-900 text-white hover:bg-emerald-800"
                data-testid={`property-book-button-${property.id}`}
                onClick={() => onBookNow(property)}
              >
                Book
              </Button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
};
