"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import Image from "next/image";
import CategorySelector from "./components/CategorySelector";
import DrinkDetails from "./components/DrinkDetails";
import FloatingOrderButton from "./components/FloatingOrderButton";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "./context/AuthContext";
import { useProducts } from "./context/ProductsContext";
import { useCart } from "./context/CartContext";
import { useGuest } from "./context/GuestContext";
import { unauthenticatedPath } from "../utils/guestSession";

export default function Home() {
  const { user, loading } = useAuth();
  const { count, total } = useCart();
  const { guestSession, getTimeRemaining } = useGuest();
  const [timeRemaining, setTimeRemaining] = useState(null);
  const { products, categories, loading: productsLoading, error, lastFetch } = useProducts();
  const router = useRouter();
  const [selectedDrink, setSelectedDrink] = useState(null);
  const [activeCategory, setActiveCategory] = useState(0);
  const [scrollPosition, setScrollPosition] = useState(0);

  // ✅ ALL HOOKS MUST BE HERE - BEFORE ANY CONDITIONAL LOGIC

  // Memoize user name to prevent recalculation
  const userName = useMemo(() => {
    return user?.username || user?.name || "Customer";
  }, [user?.username, user?.name]);

  // All useCallback hooks BEFORE conditional returns
  const handleCardClick = useCallback((drink) => {
    setScrollPosition(window.scrollY);
    setSelectedDrink(drink);
    // Emit event to hide navbar
    window.dispatchEvent(new CustomEvent('drinkDetailsOpen'));
  }, []);

  const handleBack = useCallback(() => {
    setSelectedDrink(null);
    window.scrollTo(0, scrollPosition);
    // Emit event to show navbar
    window.dispatchEvent(new CustomEvent('drinkDetailsClose'));
  }, [scrollPosition]);

  const handleCategoryChange = useCallback((categoryIndex) => {
    setActiveCategory(categoryIndex);
  }, []);

  // Authentication check - redirect if not authenticated
  useEffect(() => {
    if (!loading && !user) {
      router.replace(unauthenticatedPath());
      return;
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (user?.role !== "guest" || !guestSession) return;
    const updateTime = () => setTimeRemaining(getTimeRemaining());
    updateTime();
    const timer = setInterval(updateTime, 15000);
    return () => clearInterval(timer);
  }, [user?.role, guestSession, getTimeRemaining]);

  // Role-based routing
  useEffect(() => {
    if (!user) return;
    
    const userRole = user?.role;

    if (userRole === "admin") {
      router.push("/admin");
    } else if (userRole === "shop_owner") {
      router.push("/shop-owner");
    } else if (userRole === "staff") {
      router.push("/staff");
    }
  }, [user?.role, router]);

  // ✅ NOW CONDITIONAL LOGIC CAN HAPPEN - AFTER ALL HOOKS

  // The menu is still loading until the first fetch has finished (successfully or not).
  // This also covers the first render, before the fetch has started.
  const menuLoading = productsLoading || (!lastFetch && !error);

  // Show loading spinner while checking authentication or loading products
  if (loading || (user && menuLoading)) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="text-center" role="status" aria-live="polite">
          <Image src="/logo-192.png" alt="" width={72} height={72} className="mx-auto mb-4" priority />
          <div className="spinner mx-auto h-10 w-10"></div>
          <p className="mt-4 text-gray-600 font-medium">
            {loading ? "Loading your experience..." : "Loading menu..."}
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  // Show error state if products failed to load
  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="surface w-full max-w-sm p-6 text-center" role="alert">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-2xl">
            ☕
          </div>
          <h3 className="section-title mb-1">We couldn&apos;t load the menu</h3>
          <p className="text-sm text-gray-600 mb-5">{error}</p>
          <button onClick={() => window.location.reload()} className="btn-primary w-full">
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-gray-100">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Image
              src="/logo-192.png"
              alt="One Cup"
              width={40}
              height={40}
              className="h-10 w-10 flex-shrink-0"
              priority
            />
            <div className="min-w-0">
              <p className="truncate text-base font-bold text-gray-900 sm:text-lg">
                Hello, {userName}! 👋
              </p>
              <p className="truncate text-xs text-gray-500 sm:text-sm">
                What would you like to drink today?
              </p>
            </div>
          </div>
          <Link
            href="/account"
            aria-label="Your account"
            className="relative flex-shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <Image
              src={"/user_icon.png"}
              alt="Profile"
              width={44}
              height={44}
              className="rounded-full border-2 border-primary shadow-sm transition-shadow duration-200 hover:shadow-md"
            />
            <span className="absolute -top-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-white bg-green-500"></span>
          </Link>
        </div>
        {user.role === "guest" && guestSession && timeRemaining && (
          <div className="mx-auto max-w-6xl px-4 pb-3 sm:px-6">
            <span className={`chip px-2.5 py-1 text-xs ${timeRemaining.totalMinutes < 10 ? "border-amber-300 bg-amber-50 text-amber-900" : ""}`}>
              Table {guestSession.tableNumber} · {timeRemaining.hours > 0 && `${timeRemaining.hours}h `}{timeRemaining.totalMinutes === 0 ? "<1" : timeRemaining.minutes}m left
            </span>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className={`flex-1 ${count > 0 ? "pb-40" : "pb-28"}`}>
        <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6">
          <CategorySelector
            drinks={products}
            categories={categories}
            onCardClick={handleCardClick}
            activeCategory={activeCategory}
            onCategoryChange={handleCategoryChange}
          />
        </div>

        {/* Full-Screen Drink Details */}
        {selectedDrink && (
          <div className="fixed inset-0 z-50 bg-white overflow-y-auto">
            <DrinkDetails drink={selectedDrink} onBack={handleBack} />
          </div>
        )}
      </main>
      
      {count > 0 && !selectedDrink && (
        <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-40 mx-auto max-w-md px-4 pb-2">
          <Link href="/cart" className="btn-primary w-full shadow-lg">
            View cart · {count} {count === 1 ? "item" : "items"} · ${total.toFixed(2)}
          </Link>
        </div>
      )}
      <FloatingOrderButton />
    </div>
  );
}