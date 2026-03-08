import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/AuthContext";
import { toast } from "@/components/ui/sonner";

export const RegisterPage = () => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    role: "tenant",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);
    const result = await register(formData);
    setIsSubmitting(false);

    if (!result.success) {
      toast.error(result.message);
      return;
    }

    toast.success("Account created successfully");
    navigate(result.user.role === "owner" ? "/owner" : "/tenant");
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-14 md:px-8" data-testid="register-page">
      <div className="mx-auto max-w-lg rounded-sm border border-stone-200 bg-white p-8 shadow-sm">
        <p className="text-xs uppercase tracking-[0.24em] text-stone-500" data-testid="register-kicker">Start your journey</p>
        <h1 className="mt-3 text-4xl font-serif text-stone-900" data-testid="register-title">Create your account</h1>
        <p className="mt-2 text-sm text-stone-600" data-testid="register-description">
          Join as a tenant to book homes, or owner to publish listings.
        </p>

        <form className="mt-8 space-y-5" onSubmit={handleSubmit} data-testid="register-form">
          <div className="space-y-2">
            <label className="text-xs uppercase tracking-[0.18em] text-stone-500" htmlFor="name">Full Name</label>
            <Input
              id="name"
              required
              value={formData.name}
              onChange={(event) => setFormData((prev) => ({ ...prev, name: event.target.value }))}
              className="rounded-sm"
              data-testid="register-name-input"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs uppercase tracking-[0.18em] text-stone-500" htmlFor="email">Email</label>
            <Input
              id="email"
              type="email"
              required
              value={formData.email}
              onChange={(event) => setFormData((prev) => ({ ...prev, email: event.target.value }))}
              className="rounded-sm"
              data-testid="register-email-input"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs uppercase tracking-[0.18em] text-stone-500" htmlFor="password">Password</label>
            <Input
              id="password"
              type="password"
              required
              minLength={6}
              value={formData.password}
              onChange={(event) => setFormData((prev) => ({ ...prev, password: event.target.value }))}
              className="rounded-sm"
              data-testid="register-password-input"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs uppercase tracking-[0.18em] text-stone-500" htmlFor="role">Role</label>
            <select
              id="role"
              value={formData.role}
              onChange={(event) => setFormData((prev) => ({ ...prev, role: event.target.value }))}
              className="h-10 w-full rounded-sm border border-stone-200 px-3 text-sm outline-none focus:border-emerald-900"
              data-testid="register-role-select"
            >
              <option value="tenant">Tenant</option>
              <option value="owner">Owner</option>
            </select>
          </div>

          <Button type="submit" disabled={isSubmitting} className="w-full rounded-sm bg-emerald-900 text-white hover:bg-emerald-800" data-testid="register-submit-button">
            {isSubmitting ? "Creating account..." : "Create Account"}
          </Button>
        </form>

        <p className="mt-6 text-sm text-stone-600" data-testid="register-login-link-text">
          Already have an account?{" "}
          <Link className="font-medium text-emerald-900 underline" to="/login" data-testid="go-to-login-link">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
};
