import React from 'react';
import { User } from '../services/api';
import { ShoppingBag, ShieldCheck, LayoutDashboard, Store, LogOut, Heart } from 'lucide-react';

export type AppRoute = '/pet-adoption' | '/pet-adoption/admin' | '/pet-adoption/login';

interface NavbarProps {
  currentUser: User;
  cartCount: number;
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onOpenCart: () => void;
  onOpenMyOrders: () => void;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = React.memo(
  ({
    currentUser,
    cartCount,
    currentRoute,
    onNavigate,
    onOpenCart,
    onOpenMyOrders,
    onLogout,
  }) => {
    return (
      <header className="nav-header">
        <div className="nav-inner">
          {/* Brand Logo */}
          <div
            className="nav-brand group"
            onClick={() => onNavigate('/pet-adoption')}
          >
            <div className="nav-logo">🐾</div>
            <div>
              <span className="nav-brand-name">
                Paw<span className="text-rose-500">Haven</span>
              </span>
              <span className="nav-brand-sub">
                Pet Adoption Center
              </span>
            </div>
          </div>

          {/* Navigation & Role Controls */}
          <div className="nav-actions">
            {/* Role-Based Admin Panel Switcher (Only visible to verified Shop Owners / Admins) */}
            {currentUser.is_shop_owner && (
              <div className="nav-role-switch">
                <button
                  onClick={() => onNavigate('/pet-adoption')}
                  className={`nav-role-btn ${currentRoute === '/pet-adoption' ? 'nav-role-btn-active' : ''}`}
                >
                  <Store className="w-3.5 h-3.5" /> Adoptions
                </button>
                <button
                  onClick={() => onNavigate('/pet-adoption/admin')}
                  className={`nav-role-btn ${currentRoute === '/pet-adoption/admin' ? 'nav-role-btn-admin' : ''}`}
                >
                  <LayoutDashboard className="w-3.5 h-3.5" /> Admin Panel
                </button>
              </div>
            )}

            {/* Customer Orders Shortcut */}
            {!currentUser.is_shop_owner && (
              <button
                onClick={onOpenMyOrders}
                className="nav-orders-btn"
              >
                <Heart className="w-3.5 h-3.5 text-rose-500" /> My Adoptions
              </button>
            )}

            {/* Cart Button */}
            {currentRoute !== '/pet-adoption/admin' && (
              <button
                onClick={onOpenCart}
                className="nav-cart-btn"
                title="View Adoption Cart"
              >
                <ShoppingBag className="w-5 h-5" />
                {cartCount > 0 && (
                  <span className="nav-cart-badge animate-scaleUp">
                    {cartCount}
                  </span>
                )}
              </button>
            )}

            {/* Verified User Pill & Logout */}
            <div className="nav-user-box">
              <div className="nav-user-meta">
                <div className="nav-user-name-row">
                  <span className="nav-user-name">
                    {currentUser.first_name || currentUser.username}
                  </span>
                  {currentUser.is_verified && (
                    <span title="Verified Member" className="inline-flex">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    </span>
                  )}
                </div>
                <span className="nav-user-role">
                  {currentUser.is_shop_owner ? 'Store Admin' : 'Verified Adopter'}
                </span>
              </div>
              <button
                onClick={onLogout}
                className="nav-logout-btn"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>
    );
  }
);

Navbar.displayName = 'Navbar';
