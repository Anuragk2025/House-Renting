import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PROPERTY_TYPES } from "@/constants/appData";
import { apiClient, parseApiError } from "@/api/client";
import { toast } from "@/components/ui/sonner";

const emptyForm = {
  title: "",
  description: "",
  location: "",
  price: "",
  property_type: "Flat",
  bedrooms: "1",
  bathrooms: "1",
  amenities: "",
  image_url: "",
};

export const PropertyFormPage = () => {
  const { propertyId } = useParams();
  const navigate = useNavigate();
  const isEdit = useMemo(() => Boolean(propertyId), [propertyId]);

  const [formData, setFormData] = useState(emptyForm);
  const [isLoading, setIsLoading] = useState(isEdit);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const loadProperty = async () => {
      if (!isEdit) return;
      try {
        const response = await apiClient.get(`/properties/${propertyId}`);
        const property = response.data;
        setFormData({
          title: property.title,
          description: property.description,
          location: property.location,
          price: String(property.price),
          property_type: property.property_type,
          bedrooms: String(property.bedrooms),
          bathrooms: String(property.bathrooms),
          amenities: property.amenities.join(", "),
          image_url: property.image_url,
        });
      } catch (error) {
        toast.error(parseApiError(error));
        navigate("/owner");
      } finally {
        setIsLoading(false);
      }
    };
    loadProperty();
  }, [isEdit, propertyId, navigate]);

  const onChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);

    const payload = {
      ...formData,
      price: Number(formData.price),
      bedrooms: Number(formData.bedrooms),
      bathrooms: Number(formData.bathrooms),
      amenities: formData.amenities
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
    };

    try {
      if (isEdit) {
        await apiClient.put(`/properties/${propertyId}`, payload);
        toast.success("Property updated successfully");
      } else {
        await apiClient.post("/properties", payload);
        toast.success("Property submitted for approval");
      }
      navigate("/owner");
    } catch (error) {
      toast.error(parseApiError(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-14 md:px-8" data-testid="property-form-loading">
        <p className="text-sm text-stone-600">Loading property details...</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-14 md:px-8" data-testid="property-form-page">
      <div className="mx-auto max-w-3xl rounded-sm border border-stone-200 bg-white p-8 shadow-sm">
        <p className="text-xs uppercase tracking-[0.24em] text-stone-500" data-testid="property-form-kicker">Owner workflow</p>
        <h1 className="mt-3 text-4xl font-serif text-stone-900" data-testid="property-form-title">
          {isEdit ? "Edit listing" : "Create a new listing"}
        </h1>
        <p className="mt-2 text-sm text-stone-600" data-testid="property-form-description">
          Add complete property details to help tenants across Indian cities discover and book faster.
        </p>

        <form className="mt-8 grid gap-5" onSubmit={handleSubmit} data-testid="property-form">
          <div className="space-y-2">
            <label className="text-xs uppercase tracking-[0.18em] text-stone-500">Property title</label>
            <Input data-testid="property-form-title-input" required value={formData.title} onChange={(event) => onChange("title", event.target.value)} className="rounded-sm" />
          </div>

          <div className="space-y-2">
            <label className="text-xs uppercase tracking-[0.18em] text-stone-500">Description</label>
            <Textarea data-testid="property-form-description-input" required minLength={20} value={formData.description} onChange={(event) => onChange("description", event.target.value)} className="min-h-32 rounded-sm" />
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-xs uppercase tracking-[0.18em] text-stone-500">Location</label>
              <Input data-testid="property-form-location-input" required value={formData.location} onChange={(event) => onChange("location", event.target.value)} className="rounded-sm" placeholder="e.g. Bengaluru, Mumbai, Pune" />
            </div>
            <div className="space-y-2">
              <label className="text-xs uppercase tracking-[0.18em] text-stone-500">Monthly rent (INR)</label>
              <Input data-testid="property-form-price-input" required min="1" type="number" value={formData.price} onChange={(event) => onChange("price", event.target.value)} className="rounded-sm" placeholder="e.g. 45000" />
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            <div className="space-y-2">
              <label className="text-xs uppercase tracking-[0.18em] text-stone-500">Type</label>
              <select data-testid="property-form-type-select" value={formData.property_type} onChange={(event) => onChange("property_type", event.target.value)} className="h-10 w-full rounded-sm border border-stone-200 px-3 text-sm outline-none focus:border-emerald-900">
                {PROPERTY_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-xs uppercase tracking-[0.18em] text-stone-500">Bedrooms</label>
              <Input data-testid="property-form-bedrooms-input" required min="0" type="number" value={formData.bedrooms} onChange={(event) => onChange("bedrooms", event.target.value)} className="rounded-sm" />
            </div>
            <div className="space-y-2">
              <label className="text-xs uppercase tracking-[0.18em] text-stone-500">Bathrooms</label>
              <Input data-testid="property-form-bathrooms-input" required min="0" type="number" value={formData.bathrooms} onChange={(event) => onChange("bathrooms", event.target.value)} className="rounded-sm" />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs uppercase tracking-[0.18em] text-stone-500">Amenities (comma separated)</label>
            <Input data-testid="property-form-amenities-input" value={formData.amenities} onChange={(event) => onChange("amenities", event.target.value)} className="rounded-sm" placeholder="Lift, Power Backup, Security, Metro Nearby" />
          </div>

          <div className="space-y-2">
            <label className="text-xs uppercase tracking-[0.18em] text-stone-500">Image URL</label>
            <Input data-testid="property-form-image-url-input" required value={formData.image_url} onChange={(event) => onChange("image_url", event.target.value)} className="rounded-sm" placeholder="https://..." />
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Button type="submit" disabled={isSubmitting} className="rounded-sm bg-emerald-900 text-white hover:bg-emerald-800" data-testid="property-form-submit-button">
              {isSubmitting ? "Saving..." : isEdit ? "Update Listing" : "Submit Listing"}
            </Button>
            <Button type="button" variant="outline" className="rounded-sm" onClick={() => navigate("/owner")} data-testid="property-form-cancel-button">
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </main>
  );
};
