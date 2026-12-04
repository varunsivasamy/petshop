import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { api, PetSummary, Category, User, Order } from './services/api';
import { Navbar, AppRoute } from './components/Navbar';
import { PetCard } from './components/PetCard';
import { PetDetailModal } from './components/PetDetailModal';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { LoginPage } from './components/auth/LoginPage';
import { CustomerOrdersModal } from './components/CustomerOrdersModal';
import { OwnerDashboard } from './components/admin/OwnerDashboard';
import { Search, Sparkles, ShieldCheck, Heart, Award, Lock, ArrowLeft } from 'lucide-react';
import './style.css';

function parseRoute(pathname: string): AppRoute {
  if (pathname.startsWith('/pet-adoption/admin') || pathname.startsWith('/admin')) {
    return '/pet-adoption/admin';
  }
  if (pathname.startsWith('/pet-adoption/login') || pathname.startsWith('/login')) {
    return '/pet-adoption/login';
  }
  return '/pet-adoption';
}

export const App: React.FC = () => {
  // Authentication & Verification Gate State
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authChecking, setAuthChecking] = useState<boolean>(true);
  const [currentRoute, setCurrentRoute] = useState<AppRoute>(() =>
    parseRoute(window.location.pathname)
  );

  // Domain Catalog State
  const [pets, setPets] = useState<PetSummary[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  // Filter States
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [genderFilter, setGenderFilter] = useState<string>('all');
  const [sizeFilter, setSizeFilter] = useState<string>('all');
  const [availabilityFilter, setAvailabilityFilter] = useState<'all' | 'available' | 'adopted'>('all');
  const [priceMax, setPriceMax] = useState<number>(2000);

  // Cart & Modals State
  const [cart, setCart] = useState<PetSummary[]>([]);
  const [selectedPetId, setSelectedPetId] = useState<number | null>(null);
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState<boolean>(false);
  const [isOrdersOpen, setIsOrdersOpen] = useState<boolean>(false);

  const navigate = useCallback((route: AppRoute) => {
    if (window.location.pathname !== route) {
      window.history.pushState({}, '', route);
    }
    setCurrentRoute(route);
  }, []);

  // Listen for browser back/forward navigation
  useEffect(() => {
    const onPopState = () => {
      setCurrentRoute(parseRoute(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const loadInitialData = useCallback(async () => {
    setLoading(true);
    try {
      const [cats, petList, savedCart] = await Promise.all([
        api.listCategories(),
        api.listPets(),
        api.getCart(),
      ]);
      setCategories(cats);
      setPets(petList);
      setCart(savedCart);
    } catch (err) {
      console.error('Failed to load initial data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Verify stored JWT session on mount; only pass verified users into the app
  useEffect(() => {
    const token = localStorage.getItem('access_token');
    if (!token) {
      setAuthChecking(false);
      navigate('/pet-adoption/login');
      return;
    }

    api
      .getProfile()
      .then((user) => {
        if (user && user.is_verified) {
          setCurrentUser(user);
          if (
            window.location.pathname === '/' ||
            window.location.pathname === '/login' ||
            window.location.pathname === '/pet-adoption/login'
          ) {
            navigate(user.is_shop_owner ? '/pet-adoption/admin' : '/pet-adoption');
          } else if (window.location.pathname === '/admin') {
            navigate('/pet-adoption/admin');
          }
          loadInitialData();
        } else {
          api.logout();
          setCurrentUser(null);
          navigate('/pet-adoption/login');
        }
      })
      .catch(() => {
        api.logout();
        setCurrentUser(null);
        navigate('/pet-adoption/login');
      })
      .finally(() => {
        setAuthChecking(false);
      });
  }, [loadInitialData, navigate]);

  // Event Handlers
  const handleSelectPet = useCallback((pet: PetSummary) => {
    setSelectedPetId(pet.id);
  }, []);

  const handleClosePetDetail = useCallback(() => {
    setSelectedPetId(null);
  }, []);

  const handleAddToCart = useCallback((pet: PetSummary) => {
    setCart((prev) => {
      if (prev.some((p) => p.id === pet.id)) return prev;
      return [...prev, pet];
    });
    setIsCartOpen(true);
    api.addToCart(pet.id).catch(() => {
      setCart((prev) => prev.filter((p) => p.id !== pet.id));
    });
  }, []);

  const handleRemoveFromCart = useCallback((petId: number) => {
    setCart((prev) => prev.filter((p) => p.id !== petId));
    api.removeFromCart(petId).catch((err) => {
      console.error('Failed to remove item from saved cart:', err);
    });
  }, []);

  const handleOpenCheckout = useCallback(() => {
    setIsCartOpen(false);
    setIsCheckoutOpen(true);
  }, []);

  const handleOrderSuccess = useCallback(
    (_order: Order) => {
      setCart([]);
      loadInitialData();
    },
    [loadInitialData]
  );

  const handleAuthSuccess = useCallback(
    (user: User) => {
      setCurrentUser(user);
      navigate(user.is_shop_owner ? '/pet-adoption/admin' : '/pet-adoption');
      loadInitialData();
    },
    [loadInitialData, navigate]
  );

  const handleLogout = useCallback(() => {
    api.logout();
    setCurrentUser(null);
    setCart([]);
    setPets([]);
    setCategories([]);
    navigate('/pet-adoption/login');
  }, [navigate]);

  // Filter Pipeline
  const filteredPets = useMemo(() => {
    return pets.filter((pet) => {
      if (selectedCategorySlug !== 'all') {
        const cat = categories.find((c) => c.slug === selectedCategorySlug);
        if (cat && pet.category !== cat.id) return false;
      }
      if (availabilityFilter === 'available' && !pet.is_available) {
        return false;
      }
      if (availabilityFilter === 'adopted' && pet.is_available) {
        return false;
      }
      if (genderFilter !== 'all' && pet.gender !== genderFilter) {
        return false;
      }
      if (sizeFilter !== 'all' && pet.size !== sizeFilter) {
        return false;
      }
      if (parseFloat(pet.price) > priceMax) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = pet.name.toLowerCase().includes(q);
        const matchesCategory = pet.category_name?.toLowerCase().includes(q);
        const matchesBreed = pet.breed_name?.toLowerCase().includes(q);
        if (!matchesName && !matchesCategory && !matchesBreed) {
          return false;
        }
      }
      return true;
    });
  }, [pets, categories, selectedCategorySlug, availabilityFilter, genderFilter, sizeFilter, priceMax, searchQuery]);

  const getCategoryEmoji = (slug: string) => {
    switch (slug) {
      case 'dogs':
        return '🐶';
      case 'cats':
        return '🐱';
      case 'birds':
        return '🦜';
      case 'small-pets':
        return '🐰';
      case 'exotic-pets':
        return '🐢';
      default:
        return '🐾';
    }
  };

  // Boot loading state
  if (authChecking) {
    return (
      <div className="app-boot-screen">
        <div className="spinner-rose" />
        <p>Preparing PawHaven...</p>
      </div>
    );
  }

  // Dedicated Login / Register / Verification Gate
  if (!currentUser || !currentUser.is_verified || currentRoute === '/pet-adoption/login') {
    return <LoginPage onAuthSuccess={handleAuthSuccess} />;
  }

  const isAdminRoute = currentRoute === '/pet-adoption/admin';
  const canAccessAdmin = Boolean(currentUser.is_shop_owner);

  return (
    <div className="app-shell">
      <Navbar
        currentUser={currentUser}
        cartCount={cart.length}
        currentRoute={currentRoute}
        onNavigate={navigate}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenMyOrders={() => setIsOrdersOpen(true)}
        onLogout={handleLogout}
      />

      <main className="app-main">
        {isAdminRoute ? (
          canAccessAdmin ? (
            <OwnerDashboard categories={categories} onPetCreated={loadInitialData} />
          ) : (
            /* Role-Based Access Guard Screen for non-admin users attempting /admin */
            <div className="rbac-denied-card animate-fadeIn">
              <div className="rbac-denied-icon">
                <Lock className="w-8 h-8" />
              </div>
              <h2>Admin Access Required</h2>
              <p>
                This area is restricted to verified store administrators only. You are currently signed in as an adopter.
              </p>
              <button onClick={() => navigate('/pet-adoption')} className="rbac-back-btn">
                <ArrowLeft className="w-4 h-4" />
                <span>Return to Pet Adoption</span>
              </button>
            </div>
          )
        ) : (
          /* Customer E-Commerce Storefront */
          <div className="space-y-8 animate-fadeIn">
            {/* Hero Section */}
            <section className="hero-banner">
              <div className="hero-glow" />
              <div className="hero-content">
                <div className="hero-badge">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Ethical Breeding & Verified Adoptions</span>
                </div>
                <h1 className="hero-title">Find Your New Best Friend.</h1>
                <p className="hero-desc">
                  Welcome back, <strong>{currentUser.first_name || currentUser.username}</strong>. Every companion at PawHaven is veterinarian health-certified, vaccinated, and ready to brighten your home.
                </p>
                <div className="hero-highlights">
                  <span>
                    <ShieldCheck className="w-4 h-4 text-emerald-400" /> Complete Vet Health Check
                  </span>
                  <span>
                    <Award className="w-4 h-4 text-amber-400" /> Purebred Certification
                  </span>
                  <span>
                    <Heart className="w-4 h-4 text-rose-400" /> Free 30-Day Starter Kit
                  </span>
                </div>
              </div>
            </section>

            {/* Category Filter Chips */}
            <div className="category-strip">
              <button
                onClick={() => setSelectedCategorySlug('all')}
                className={`category-chip ${selectedCategorySlug === 'all' ? 'category-chip-active' : ''}`}
              >
                <span>🐾 All Companions</span>
                <span className="category-chip-count">{pets.length}</span>
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategorySlug(cat.slug)}
                  className={`category-chip ${selectedCategorySlug === cat.slug ? 'category-chip-active' : ''}`}
                >
                  <span>{getCategoryEmoji(cat.slug)}</span>
                  <span>{cat.name}</span>
                  <span className="category-chip-count">{cat.pet_count}</span>
                </button>
              ))}
            </div>

            {/* Search & Filter Bar */}
            <div className="filter-bar">
              <div className="filter-search-wrap">
                <Search className="w-4 h-4 filter-search-icon" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by pet name, breed, or personality..."
                  className="filter-search-input"
                />
              </div>

              <div className="filter-controls">
                <select
                  value={availabilityFilter}
                  onChange={(e) => setAvailabilityFilter(e.target.value as 'all' | 'available' | 'adopted')}
                  className="filter-select"
                >
                  <option value="all">All Statuses</option>
                  <option value="available">Available Now</option>
                  <option value="adopted">Adopted Stories</option>
                </select>

                <select
                  value={genderFilter}
                  onChange={(e) => setGenderFilter(e.target.value)}
                  className="filter-select"
                >
                  <option value="all">Any Gender</option>
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                </select>

                <select
                  value={sizeFilter}
                  onChange={(e) => setSizeFilter(e.target.value)}
                  className="filter-select"
                >
                  <option value="all">Any Size</option>
                  <option value="SMALL">Small Size</option>
                  <option value="MEDIUM">Medium Size</option>
                  <option value="LARGE">Large Size</option>
                </select>

                <div className="filter-price-box">
                  <span>Max Fee:</span>
                  <strong className="text-rose-500">${priceMax}</strong>
                  <input
                    type="range"
                    min="100"
                    max="2000"
                    step="50"
                    value={priceMax}
                    onChange={(e) => setPriceMax(Number(e.target.value))}
                    className="filter-range"
                  />
                </div>
              </div>
            </div>

            {/* Catalog Grid */}
            {loading ? (
              <div className="py-20 text-center">
                <div className="spinner-rose mx-auto mb-3" />
                <p className="text-xs font-bold text-slate-400">Loading adorable companions...</p>
              </div>
            ) : filteredPets.length === 0 ? (
              <div className="empty-catalog">
                <div className="empty-catalog-icon">🔍</div>
                <h3>No companions found</h3>
                <p>Try adjusting your filters or fee limit to discover more pets.</p>
                <button
                  onClick={() => {
                    setSelectedCategorySlug('all');
                    setAvailabilityFilter('all');
                    setSearchQuery('');
                    setGenderFilter('all');
                    setSizeFilter('all');
                    setPriceMax(2000);
                  }}
                  className="empty-reset-btn"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="pet-grid">
                {filteredPets.map((pet) => (
                  <PetCard
                    key={pet.id}
                    pet={pet}
                    onSelect={handleSelectPet}
                    onAddToCart={handleAddToCart}
                    isInCart={cart.some((c) => c.id === pet.id)}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Boutique Footer */}
      <footer className="app-footer">
        <div className="app-footer-inner">
          <div className="app-footer-top">
            <div className="flex items-center gap-2">
              <span className="text-2xl">🐾</span>
              <span className="text-lg font-black text-slate-900">PawHaven Boutique</span>
            </div>
            <div className="app-footer-links">
              <span>Adoption Guide</span>
              <span>Certified Veterinarians</span>
              <span>Pet Care Tips</span>
              <span>Customer Support</span>
            </div>
          </div>
          <div className="app-footer-bottom">
            <p>© 2026 PawHaven. Dedicated to loving homes and happy pets.</p>
            <p>100% Health Guarantee & Lifetime Adopter Support.</p>
          </div>
        </div>
      </footer>

      {/* Modals & Drawers */}
      <PetDetailModal
        petId={selectedPetId}
        onClose={handleClosePetDetail}
        onAddToCart={handleAddToCart}
        isInCart={cart.some((c) => c.id === selectedPetId)}
      />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cart}
        onRemoveItem={handleRemoveFromCart}
        onCheckout={handleOpenCheckout}
      />

      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        items={cart}
        onOrderSuccess={handleOrderSuccess}
      />

      <CustomerOrdersModal
        isOpen={isOrdersOpen}
        onClose={() => setIsOrdersOpen(false)}
      />
    </div>
  );
};
