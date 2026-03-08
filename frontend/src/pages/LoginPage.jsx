import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/AuthContext";
import { toast } from "@/components/ui/sonner";

export const LoginPage = () => {
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);
    const result = await login(formData);
    setIsSubmitting(false);

    if (!result.success) {
      toast.error(result.message);
      return;
    }

    toast.success("Welcome back!");
    if (result.user.role === "owner") navigate("/owner");
    else if (result.user.role === "tenant") navigate("/tenant");
    else navigate("/admin");
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-14 md:px-8" data-testid="login-page">
      <div className="mx-auto max-w-lg rounded-sm border border-stone-200 bg-white p-8 shadow-sm">
        <p className="text-xs uppercase tracking-[0.24em] text-stone-500" data-testid="login-kicker">Account access</p>
        <h1 className="mt-3 text-4xl font-serif text-stone-900" data-testid="login-title">Sign in to HouseHunt</h1>
        <p className="mt-2 text-sm text-stone-600" data-testid="login-description">Manage listings, approvals, and booking requests from one dashboard.</p>

        <form className="mt-8 space-y-5" onSubmit={handleSubmit} data-testid="login-form">
          <div className="space-y-2">
            <label className="text-xs uppercase tracking-[0.18em] text-stone-500" htmlFor="email">Email</label>
            <Input
              id="email"
              type="email"
              required
              value={formData.email}
              onChange={(event) => setFormData((prev) => ({ ...prev, email: event.target.value }))}
              className="rounded-sm"
              data-testid="login-email-input"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs uppercase tracking-[0.18em] text-stone-500" htmlFor="password">Password</label>
            <Input
              id="password"
              type="password"
              required
              value={formData.password}
              onChange={(event) => setFormData((prev) => ({ ...prev, password: event.target.value }))}
              className="rounded-sm"
              data-testid="login-password-input"
            />
          </div>

          <Button type="submit" disabled={isSubmitting} className="w-full rounded-sm bg-emerald-900 text-white hover:bg-emerald-800" data-testid="login-submit-button">
            {isSubmitting ? "Signing in..." : "Sign In"}
          </Button>
        </form>

        <p className="mt-6 text-sm text-stone-600" data-testid="login-register-link-text">
          New to HouseHunt?{" "}
          <Link className="font-medium text-emerald-900 underline" to="/register" data-testid="go-to-register-link">
            Create your account
          </Link>
        </p>
        <p className="mt-2 text-xs text-stone-500" data-testid="admin-login-hint">
          Admin demo credentials: admin@househunt.com / admin123
        </p>
      </div>
    </main>
  );
};
