import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { apiClient, parseApiError } from "@/api/client";
import { toast } from "@/components/ui/sonner";
import { formatIndianShortCurrency } from "@/lib/currency";

const statusBadge = {
  approved: "bg-emerald-100 text-emerald-900",
  pending: "bg-amber-100 text-amber-800",
  rejected: "bg-red-100 text-red-700",
};

export const OwnerDashboardPage = () => {
  const [properties, setProperties] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [metrics, setMetrics] = useState({ primary_count: 0, secondary_count: 0, tertiary_count: 0 });
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [propertiesResponse, bookingsResponse, metricsResponse] = await Promise.all([
        apiClient.get("/owner/properties"),
        apiClient.get("/bookings/owner"),
        apiClient.get("/dashboard/owner"),
      ]);
      setProperties(propertiesResponse.data);
      setBookings(bookingsResponse.data);
      setMetrics(metricsResponse.data);
    } catch (error) {
      toast.error(parseApiError(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleDelete = async (propertyId) => {
    try {
      await apiClient.delete(`/properties/${propertyId}`);
      toast.success("Property deleted");
      fetchData();
    } catch (error) {
      toast.error(parseApiError(error));
    }
  };

  const updateBookingStatus = async (bookingId, status) => {
    try {
      await apiClient.patch(`/bookings/${bookingId}/status`, { status });
      toast.success(`Booking ${status}`);
      fetchData();
    } catch (error) {
      toast.error(parseApiError(error));
    }
  };

  if (isLoading) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-14 md:px-8" data-testid="owner-dashboard-loading">
        <p className="text-sm text-stone-600">Loading owner dashboard...</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl space-y-10 px-4 py-14 md:px-8" data-testid="owner-dashboard-page">
      <section className="space-y-4">
        <p className="text-xs uppercase tracking-[0.24em] text-stone-500" data-testid="owner-dashboard-kicker">Owner control center</p>
        <h1 className="text-4xl font-serif text-stone-900" data-testid="owner-dashboard-title">Manage Listings & Booking Requests</h1>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-sm border border-stone-200 bg-white p-5" data-testid="owner-metric-properties-card">
            <p className="text-xs uppercase tracking-[0.18em] text-stone-500">Total properties</p>
            <p className="mt-3 text-3xl font-semibold text-emerald-900" data-testid="owner-metric-properties-value">{metrics.primary_count}</p>
          </div>
          <div className="rounded-sm border border-stone-200 bg-white p-5" data-testid="owner-metric-pending-card">
            <p className="text-xs uppercase tracking-[0.18em] text-stone-500">Pending approvals</p>
            <p className="mt-3 text-3xl font-semibold text-amber-600" data-testid="owner-metric-pending-value">{metrics.secondary_count}</p>
          </div>
          <div className="rounded-sm border border-stone-200 bg-white p-5" data-testid="owner-metric-bookings-card">
            <p className="text-xs uppercase tracking-[0.18em] text-stone-500">Booking requests</p>
            <p className="mt-3 text-3xl font-semibold text-stone-900" data-testid="owner-metric-bookings-value">{metrics.tertiary_count}</p>
          </div>
        </div>
      </section>

      <section className="space-y-4" data-testid="owner-listings-section">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-serif text-stone-900">My listings</h2>
          <Button asChild className="rounded-sm bg-emerald-900 hover:bg-emerald-800" data-testid="owner-create-listing-button">
            <Link to="/list-property">Add new property</Link>
          </Button>
        </div>
        {properties.length === 0 ? (
          <div className="rounded-sm border border-stone-200 bg-white p-6" data-testid="owner-listings-empty">
            <p className="text-sm text-stone-600">No properties yet. Add your first listing.</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" data-testid="owner-listings-grid">
            {properties.map((property) => (
              <article key={property.id} className="rounded-sm border border-stone-200 bg-white p-5" data-testid={`owner-property-card-${property.id}`}>
                <img src={property.image_url} alt={property.title} className="aspect-[4/3] w-full rounded-sm object-cover" data-testid={`owner-property-image-${property.id}`} />
                <div className="mt-4 flex items-start justify-between gap-3">
                  <h3 className="text-lg font-semibold text-stone-900" data-testid={`owner-property-title-${property.id}`}>{property.title}</h3>
                  <Badge className={statusBadge[property.status]} data-testid={`owner-property-status-${property.id}`}>{property.status}</Badge>
                </div>
                <p className="mt-2 text-sm text-stone-600" data-testid={`owner-property-location-${property.id}`}>{property.location}</p>
                <p className="mt-2 text-sm font-medium text-emerald-900" data-testid={`owner-property-price-${property.id}`}>{formatIndianShortCurrency(property.price)}/month</p>
                <div className="mt-4 flex gap-2">
                  <Button asChild variant="outline" className="rounded-sm" data-testid={`owner-edit-property-link-${property.id}`}>
                    <Link to={`/properties/${property.id}/edit`}>
                      <Pencil className="mr-1 h-4 w-4" /> Edit
                    </Link>
                  </Button>
                  <Button variant="outline" className="rounded-sm border-red-300 text-red-700 hover:bg-red-50" onClick={() => handleDelete(property.id)} data-testid={`owner-delete-property-button-${property.id}`}>
                    <Trash2 className="mr-1 h-4 w-4" /> Delete
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4" data-testid="owner-bookings-section">
        <h2 className="text-2xl font-serif text-stone-900">Incoming booking requests</h2>
        {bookings.length === 0 ? (
          <div className="rounded-sm border border-stone-200 bg-white p-6" data-testid="owner-bookings-empty">
            <p className="text-sm text-stone-600">No booking requests yet.</p>
          </div>
        ) : (
          <div className="space-y-3" data-testid="owner-bookings-list">
            {bookings.map((booking) => (
              <article key={booking.id} className="rounded-sm border border-stone-200 bg-white p-5" data-testid={`owner-booking-card-${booking.id}`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm text-stone-500" data-testid={`owner-booking-property-${booking.id}`}>{booking.property_title}</p>
                    <h3 className="text-lg font-semibold text-stone-900" data-testid={`owner-booking-tenant-${booking.id}`}>{booking.tenant_name}</h3>
                  </div>
                  <Badge className={statusBadge[booking.status]} data-testid={`owner-booking-status-${booking.id}`}>{booking.status}</Badge>
                </div>
                <p className="mt-3 text-sm text-stone-700" data-testid={`owner-booking-message-${booking.id}`}>{booking.message}</p>
                <p className="mt-2 text-xs text-stone-500" data-testid={`owner-booking-date-${booking.id}`}>Preferred move-in: {booking.preferred_move_in || "Not specified"}</p>
                {booking.status === "pending" && (
                  <div className="mt-4 flex gap-2">
                    <Button className="rounded-sm bg-emerald-900 hover:bg-emerald-800" onClick={() => updateBookingStatus(booking.id, "approved")} data-testid={`owner-booking-approve-button-${booking.id}`}>
                      Approve
                    </Button>
                    <Button variant="outline" className="rounded-sm border-red-300 text-red-700 hover:bg-red-50" onClick={() => updateBookingStatus(booking.id, "rejected")} data-testid={`owner-booking-reject-button-${booking.id}`}>
                      Reject
                    </Button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
};
