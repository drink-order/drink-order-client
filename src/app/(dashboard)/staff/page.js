"use client";

import React, { useEffect, useState, Suspense } from "react";
import { FaClipboardCheck } from "react-icons/fa";
import { PiCookingPot } from "react-icons/pi";
import { FiPackage } from "react-icons/fi";
import { useAuth } from "../../context/AuthContext";
import { useRouter } from "next/navigation";
import ReceivedOrder from "./component/ReceivedOrder";
import ReadyToPickup from "./component/ReadyToPickup";
import Completed from "./component/Completed";
import Profile from "../../components/UserProfile";
import SignOutButton from "../../components/Signout";
import { DashboardShell, TableSkeleton } from "../components/DashboardUI";

const NAV_ITEMS = [
  { key: "received", label: "Preparing", icon: PiCookingPot },
  { key: "ready", label: "Ready for Pickup", icon: FiPackage },
  { key: "completed", label: "Completed", icon: FaClipboardCheck },
];

const DESCRIPTIONS = {
  received: "Manage orders that are currently being prepared.",
  ready: "Handle orders ready for customer pickup.",
  completed: "View completed order history and print receipts.",
  profile: "Manage your profile settings and account information.",
};

export default function StaffDashboard() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("received");

  // Authentication and role check
  useEffect(() => {
    if (!loading && !user) {
      router.push("/sign-in");
      return;
    }

    if (user && user.role !== "staff") {
      // Redirect to appropriate dashboard based on role
      if (user.role === "admin") {
        router.push("/admin");
      } else if (user.role === "shop_owner") {
        router.push("/shop-owner");
      } else {
        router.push("/");
      }
    }
  }, [user, loading, router]);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
  };

  // Show loading while checking authentication
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="spinner h-12 w-12 mx-auto"></div>
          <p className="mt-5 text-gray-600 font-medium">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  // Don't render if no user or wrong role
  if (!user || user.role !== "staff") {
    return null;
  }

  const userName = user?.username || user?.name || "Staff";

  return (
    <DashboardShell
      brand="Coffee Shop"
      brandSubtitle="Staff dashboard"
      navItems={NAV_ITEMS}
      activeTab={activeTab}
      onTabChange={handleTabChange}
      profile={{ name: userName, role: "Staff member" }}
      greeting={`Hello, ${userName} 👋`}
      description={DESCRIPTIONS[activeTab]}
    >
      <Suspense fallback={<TableSkeleton columns={7} />}>
        {activeTab === "received" && <ReceivedOrder />}
        {activeTab === "ready" && <ReadyToPickup />}
        {activeTab === "completed" && <Completed />}
        {activeTab === "profile" && (
          <div className="mx-auto max-w-4xl space-y-6">
            <Profile />
            <div className="surface p-5 sm:p-6">
              <h3 className="section-title mb-4">Account actions</h3>
              <SignOutButton />
            </div>
          </div>
        )}
      </Suspense>
    </DashboardShell>
  );
}
