import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Heart, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { useFavorites } from "@/context/FavoritesContext";

const NavLinks = ({ onClick }) => {
  const { user } = useAuth();

  return (
    <>
      <Link data-testid="nav-home-link" to="/" onClick={onClick} className="nav-link-underline text-sm font-medium text-stone-700 hover:text-emerald-900">
        Explore Homes
      </Link>
      {user?.role === "owner" && (
        <>
          <Link data-testid="nav-owner-dashboard-link" to="/owner" onClick={onClick} className="nav-link-underline text-sm font-medium text-stone-700 hover:text-emerald-900">
            Owner Dashboard
          </Link>
          <Link data-testid="nav-list-property-link" to="/list-property" onClick={onClick} className="nav-link-underline text-sm font-medium text-stone-700 hover:text-emerald-900">
            List Property
          </Link>
        </>
      )}
      {user?.role === "tenant" && (
        <Link data-testid="nav-tenant-dashboard-link" to="/tenant" onClick={onClick} className="nav-link-underline text-sm font-medium text-stone-700 hover:text-emerald-900">
          My Requests
        </Link>
      )}
      {user?.role === "admin" && (
        <>
          <Link data-testid="nav-admin-dashboard-link" to="/admin" onClick={onClick} className="nav-link-underline text-sm font-medium text-stone-700 hover:text-emerald-900">
            Admin Dashboard
          </Link>
          <Link data-testid="nav-owner-dashboard-admin-link" to="/owner" onClick={onClick} className="nav-link-underline text-sm font-medium text-stone-700 hover:text-emerald-900">
            Owner View
          </Link>
        </>
      )}
    </>
  );
};

export const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { isAuthenticated, user, logout } = useAuth();
  const { favoriteIds } = useFavorites();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setIsOpen(false);
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-50 border-b border-white/40 bg-white/70 backdrop-blur-xl" data-testid="site-header">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 md:px-8">
        <Link to="/" className="flex items-center gap-2" data-testid="brand-logo-link">
          <span className="text-xl font-serif tracking-tight text-emerald-900">HouseHunt</span>
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          <NavLinks />
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <div className="flex items-center gap-2 rounded-sm border border-stone-200 px-3 py-2" data-testid="favorites-count-chip">
            <Heart className="h-4 w-4 text-amber-600" />
            <span className="text-sm text-stone-700" data-testid="favorites-count-value">{favoriteIds.length} saved</span>
          </div>
          {!isAuthenticated ? (
            <>
              <Button data-testid="nav-login-button" variant="outline" className="rounded-sm border-emerald-900 text-emerald-900 hover:bg-emerald-50" onClick={() => navigate("/login")}>Login</Button>
              <Button data-testid="nav-register-button" className="rounded-sm bg-emerald-900 text-white hover:bg-emerald-800" onClick={() => navigate("/register")}>Create Account</Button>
            </>
          ) : (
            <>
              <span className="text-sm text-stone-700" data-testid="nav-user-role-label">
                {user.name} · {user.role}
              </span>
              <Button data-testid="nav-logout-button" variant="outline" className="rounded-sm border-stone-300 text-stone-700" onClick={handleLogout}>Logout</Button>
            </>
          )}
        </div>

        <button
          type="button"
          className="inline-flex rounded-sm border border-stone-200 p-2 md:hidden"
          data-testid="mobile-menu-toggle-button"
          onClick={() => setIsOpen((prev) => !prev)}
        >
          {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {isOpen && (
        <div className="border-t border-stone-200 bg-white px-4 py-4 md:hidden" data-testid="mobile-menu-panel">
          <div className="flex flex-col gap-4">
            <NavLinks onClick={() => setIsOpen(false)} />
            {!isAuthenticated ? (
              <>
                <Button data-testid="mobile-login-button" variant="outline" className="rounded-sm border-emerald-900 text-emerald-900" onClick={() => { setIsOpen(false); navigate("/login"); }}>Login</Button>
                <Button data-testid="mobile-register-button" className="rounded-sm bg-emerald-900 text-white" onClick={() => { setIsOpen(false); navigate("/register"); }}>Create Account</Button>
              </>
            ) : (
              <>
                <p className="text-sm text-stone-700" data-testid="mobile-user-role-label">{user.name} · {user.role}</p>
                <Button data-testid="mobile-logout-button" variant="outline" className="rounded-sm" onClick={handleLogout}>Logout</Button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
