import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { INDIAN_CITY_HINTS, PROPERTY_TYPES } from "@/constants/appData";

export const PropertyFilters = ({ filters, onChange, onSearch, onClear, showFavoritesOnly, onToggleFavorites }) => {
  return (
    <section className="rounded-sm border border-stone-200 bg-white p-6 shadow-sm" data-testid="property-filters-section">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-6">
        <Input
          data-testid="filter-search-input"
          placeholder="Search by keyword"
          value={filters.search}
          onChange={(event) => onChange("search", event.target.value)}
          className="rounded-sm"
        />
        <Input
          data-testid="filter-location-input"
          placeholder={`City (e.g. ${INDIAN_CITY_HINTS[0]})`}
          value={filters.location}
          onChange={(event) => onChange("location", event.target.value)}
          className="rounded-sm"
        />
        <Input
          data-testid="filter-min-price-input"
          placeholder="Min Rent (₹)"
          type="number"
          min="0"
          value={filters.min_price}
          onChange={(event) => onChange("min_price", event.target.value)}
          className="rounded-sm"
        />
        <Input
          data-testid="filter-max-price-input"
          placeholder="Max Rent (₹)"
          type="number"
          min="0"
          value={filters.max_price}
          onChange={(event) => onChange("max_price", event.target.value)}
          className="rounded-sm"
        />
        <select
          data-testid="filter-property-type-select"
          value={filters.property_type}
          onChange={(event) => onChange("property_type", event.target.value)}
          className="h-9 rounded-sm border border-stone-200 bg-white px-3 text-sm outline-none focus:border-emerald-900"
        >
          <option value="">All Types</option>
          {PROPERTY_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <Button data-testid="apply-filters-button" className="flex-1 rounded-sm bg-emerald-900 hover:bg-emerald-800" onClick={onSearch}>
            <Search className="h-4 w-4" /> Search
          </Button>
          <Button data-testid="clear-filters-button" variant="outline" className="rounded-sm" onClick={onClear}>Clear</Button>
        </div>
      </div>
      <div className="mt-4 flex justify-end">
        <Button
          data-testid="toggle-favorites-only-button"
          variant={showFavoritesOnly ? "default" : "outline"}
          className={showFavoritesOnly ? "rounded-sm bg-amber-600 hover:bg-amber-500" : "rounded-sm"}
          onClick={onToggleFavorites}
        >
          {showFavoritesOnly ? "Showing saved homes" : "Show saved homes only"}
        </Button>
      </div>
    </section>
  );
};
