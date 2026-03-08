import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { apiClient, parseApiError } from "@/api/client";
import { toast } from "@/components/ui/sonner";

export const BookingDialog = ({ open, onOpenChange, property, onBooked }) => {
  const [message, setMessage] = useState("");
  const [preferredMoveIn, setPreferredMoveIn] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!property) return;

    setIsSaving(true);
    try {
      await apiClient.post("/bookings", {
        property_id: property.id,
        message,
        preferred_move_in: preferredMoveIn || null,
      });
      toast.success("Booking request submitted");
      setMessage("");
      setPreferredMoveIn("");
      onOpenChange(false);
      onBooked?.();
    } catch (error) {
      toast.error(parseApiError(error));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-sm border border-stone-200 bg-white p-6" data-testid="booking-dialog-content">
        <DialogHeader>
          <DialogTitle className="text-2xl text-stone-900" data-testid="booking-dialog-title">Request booking</DialogTitle>
          <DialogDescription data-testid="booking-dialog-description">
            {property ? `Send your request for ${property.title}` : "Send your booking request"}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4" data-testid="booking-form">
          <Textarea
            required
            minLength={5}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Write a short message to the owner"
            className="min-h-24 rounded-sm"
            data-testid="booking-message-input"
          />
          <Input
            type="date"
            value={preferredMoveIn}
            onChange={(event) => setPreferredMoveIn(event.target.value)}
            className="rounded-sm"
            data-testid="booking-preferred-date-input"
          />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} className="rounded-sm" data-testid="booking-cancel-button">
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving} className="rounded-sm bg-emerald-900 hover:bg-emerald-800" data-testid="booking-submit-button">
              {isSaving ? "Submitting..." : "Submit request"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
