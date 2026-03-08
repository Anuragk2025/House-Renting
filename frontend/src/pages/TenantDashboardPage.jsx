import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { apiClient, parseApiError } from "@/api/client";
import { toast } from "@/components/ui/sonner";

const statusBadge = {
  approved: "bg-emerald-100 text-emerald-900",
  pending: "bg-amber-100 text-amber-800",
  rejected: "bg-red-100 text-red-700",
};

export const TenantDashboardPage = () => {
  const [bookings, setBookings] = useState([]);
  const [metrics, setMetrics] = useState({ primary_count: 0, secondary_count: 0, tertiary_count: 0 });
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [bookingsResponse, metricsResponse] = await Promise.all([
        apiClient.get("/bookings/tenant"),
        apiClient.get("/dashboard/tenant"),
      ]);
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

  if (isLoading) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-14 md:px-8" data-testid="tenant-dashboard-loading">
        <p className="text-sm text-stone-600">Loading your dashboard...</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl space-y-10 px-4 py-14 md:px-8" data-testid="tenant-dashboard-page">
      <section className="space-y-4">
        <p className="text-xs uppercase tracking-[0.24em] text-stone-500" data-testid="tenant-dashboard-kicker">Tenant dashboard</p>
        <h1 className="text-4xl font-serif text-stone-900" data-testid="tenant-dashboard-title">Track your booking requests</h1>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-sm border border-stone-200 bg-white p-5" data-testid="tenant-metric-total-card">
            <p className="text-xs uppercase tracking-[0.18em] text-stone-500">Total requests</p>
            <p className="mt-3 text-3xl font-semibold text-stone-900" data-testid="tenant-metric-total-value">{metrics.primary_count}</p>
          </div>
          <div className="rounded-sm border border-stone-200 bg-white p-5" data-testid="tenant-metric-pending-card">
            <p className="text-xs uppercase tracking-[0.18em] text-stone-500">Pending</p>
            <p className="mt-3 text-3xl font-semibold text-amber-600" data-testid="tenant-metric-pending-value">{metrics.secondary_count}</p>
          </div>
          <div className="rounded-sm border border-stone-200 bg-white p-5" data-testid="tenant-metric-approved-card">
            <p className="text-xs uppercase tracking-[0.18em] text-stone-500">Approved</p>
            <p className="mt-3 text-3xl font-semibold text-emerald-900" data-testid="tenant-metric-approved-value">{metrics.tertiary_count}</p>
          </div>
        </div>
      </section>

      <section className="space-y-4" data-testid="tenant-bookings-section">
        <h2 className="text-2xl font-serif text-stone-900">My booking requests</h2>
        {bookings.length === 0 ? (
          <div className="rounded-sm border border-stone-200 bg-white p-6" data-testid="tenant-bookings-empty">
            <p className="text-sm text-stone-600">No requests yet. Start by exploring properties.</p>
          </div>
        ) : (
          <div className="space-y-3" data-testid="tenant-bookings-list">
            {bookings.map((booking) => (
              <article key={booking.id} className="rounded-sm border border-stone-200 bg-white p-5" data-testid={`tenant-booking-card-${booking.id}`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm text-stone-500" data-testid={`tenant-booking-property-${booking.id}`}>{booking.property_title}</p>
                    <p className="text-sm text-stone-700" data-testid={`tenant-booking-created-${booking.id}`}>
                      Requested on {new Date(booking.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <Badge className={statusBadge[booking.status]} data-testid={`tenant-booking-status-${booking.id}`}>{booking.status}</Badge>
                </div>
                <p className="mt-3 text-sm text-stone-700" data-testid={`tenant-booking-message-${booking.id}`}>{booking.message}</p>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
};
