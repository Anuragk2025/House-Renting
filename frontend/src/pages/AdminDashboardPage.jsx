import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { apiClient, parseApiError } from "@/api/client";
import { toast } from "@/components/ui/sonner";
import { formatIndianShortCurrency } from "@/lib/currency";

export const AdminDashboardPage = () => {
  const [pendingProperties, setPendingProperties] = useState([]);
  const [metrics, setMetrics] = useState({ primary_count: 0, secondary_count: 0, tertiary_count: 0 });
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [pendingResponse, metricsResponse] = await Promise.all([
        apiClient.get("/admin/properties/pending"),
        apiClient.get("/dashboard/admin"),
      ]);
      setPendingProperties(pendingResponse.data);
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

  const updateStatus = async (propertyId, status) => {
    try {
      await apiClient.patch(`/admin/properties/${propertyId}/status`, { status });
      toast.success(`Property ${status}`);
      fetchData();
    } catch (error) {
      toast.error(parseApiError(error));
    }
  };

  if (isLoading) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-14 md:px-8" data-testid="admin-dashboard-loading">
        <p className="text-sm text-stone-600">Loading admin dashboard...</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl space-y-10 px-4 py-14 md:px-8" data-testid="admin-dashboard-page">
      <section className="space-y-4">
        <p className="text-xs uppercase tracking-[0.24em] text-stone-500" data-testid="admin-dashboard-kicker">Admin moderation panel</p>
        <h1 className="text-4xl font-serif text-stone-900" data-testid="admin-dashboard-title">Review and approve listings</h1>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-sm border border-stone-200 bg-white p-5" data-testid="admin-metric-pending-card">
            <p className="text-xs uppercase tracking-[0.18em] text-stone-500">Pending listings</p>
            <p className="mt-3 text-3xl font-semibold text-amber-600" data-testid="admin-metric-pending-value">{metrics.primary_count}</p>
          </div>
          <div className="rounded-sm border border-stone-200 bg-white p-5" data-testid="admin-metric-approved-card">
            <p className="text-xs uppercase tracking-[0.18em] text-stone-500">Approved listings</p>
            <p className="mt-3 text-3xl font-semibold text-emerald-900" data-testid="admin-metric-approved-value">{metrics.secondary_count}</p>
          </div>
          <div className="rounded-sm border border-stone-200 bg-white p-5" data-testid="admin-metric-bookings-card">
            <p className="text-xs uppercase tracking-[0.18em] text-stone-500">Total bookings</p>
            <p className="mt-3 text-3xl font-semibold text-stone-900" data-testid="admin-metric-bookings-value">{metrics.tertiary_count}</p>
          </div>
        </div>
      </section>

      <section className="space-y-4" data-testid="admin-pending-listings-section">
        <h2 className="text-2xl font-serif text-stone-900">Pending property approvals</h2>
        {pendingProperties.length === 0 ? (
          <div className="rounded-sm border border-stone-200 bg-white p-6" data-testid="admin-pending-empty">
            <p className="text-sm text-stone-600">No pending properties right now.</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2" data-testid="admin-pending-grid">
            {pendingProperties.map((property) => (
              <article key={property.id} className="rounded-sm border border-stone-200 bg-white p-5" data-testid={`admin-pending-card-${property.id}`}>
                <img src={property.image_url} alt={property.title} className="aspect-[4/3] w-full rounded-sm object-cover" data-testid={`admin-pending-image-${property.id}`} />
                <div className="mt-4 flex items-start justify-between gap-3">
                  <h3 className="text-lg font-semibold text-stone-900" data-testid={`admin-pending-title-${property.id}`}>{property.title}</h3>
                  <Badge className="bg-amber-100 text-amber-700" data-testid={`admin-pending-status-${property.id}`}>pending</Badge>
                </div>
                <p className="mt-2 text-sm text-stone-600" data-testid={`admin-pending-location-${property.id}`}>{property.location}</p>
                <p className="mt-1 text-sm text-stone-600" data-testid={`admin-pending-owner-${property.id}`}>Owner: {property.owner_name}</p>
                <p className="mt-1 text-sm font-medium text-emerald-900" data-testid={`admin-pending-price-${property.id}`}>{formatIndianShortCurrency(property.price)}/month</p>
                <p className="mt-3 text-sm text-stone-700" data-testid={`admin-pending-description-${property.id}`}>{property.description}</p>
                <div className="mt-4 flex gap-2">
                  <Button className="rounded-sm bg-emerald-900 hover:bg-emerald-800" onClick={() => updateStatus(property.id, "approved")} data-testid={`admin-approve-button-${property.id}`}>
                    Approve
                  </Button>
                  <Button variant="outline" className="rounded-sm border-red-300 text-red-700 hover:bg-red-50" onClick={() => updateStatus(property.id, "rejected")} data-testid={`admin-reject-button-${property.id}`}>
                    Reject
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
};
