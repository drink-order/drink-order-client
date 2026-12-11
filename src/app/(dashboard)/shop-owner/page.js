"use client";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../../context/AuthContext";
import { FaChartPie, FaGlassMartiniAlt, FaMugHot, FaQrcode, FaUsers } from "react-icons/fa";
import StaffManagement from './components/StaffManagement';
import ProductManagement from './components/ProductManagement';
import Overview from './components/Overview';
import ToppingManagement from './components/ToppingManagement';
import Profile from './components/Profile';
import InvitationManagement from '../admin/components/InvitationManagement';
import { DashboardShell } from "../components/DashboardUI";

const NAV_ITEMS = [
  { key: "overview", label: "Overview", icon: FaChartPie },
  { key: "staff", label: "Staff", icon: FaUsers },
  { key: "product", label: "Products", icon: FaMugHot },
  { key: "topping", label: "Toppings", icon: FaGlassMartiniAlt },
  { key: "invitations", label: "Tables & QR", icon: FaQrcode },
];

const DESCRIPTIONS = {
  overview: "How the shop is doing at a glance.",
  staff: "Add, edit and remove staff accounts.",
  product: "Manage drinks, sizes, prices and availability.",
  topping: "Manage the toppings customers can add.",
  invitations: "Create table invitations and QR codes for guests.",
  profile: "Your profile and account settings.",
};

const ShopOwnerDashboard = () => {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("overview");

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.push("/sign-in");
    } else if (user.role !== "shop_owner") {
      router.push("/");
    }
  }, [user, loading, router]);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
  };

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

  if (!user || user.role !== "shop_owner") {
    return null;
  }

  const userName = user.name || user.username;

  return (
    <DashboardShell
      brand="Shop Dashboard"
      brandSubtitle="Shop owner"
      navItems={NAV_ITEMS}
      activeTab={activeTab}
      onTabChange={handleTabChange}
      profile={{ name: userName, role: user.role.replace("_", " "), avatar: "/chillguy.jpg" }}
      greeting={`Hello, ${userName} 👋`}
      description={DESCRIPTIONS[activeTab]}
    >
      {activeTab === "overview" && <Overview />}
      {activeTab === "staff" && <StaffManagement />}
      {activeTab === "product" && <ProductManagement />}
      {activeTab === "topping" && <ToppingManagement />}
      {activeTab === "invitations" && <InvitationManagement />}
      {activeTab === "profile" && <Profile />}
    </DashboardShell>
  );
};

export default ShopOwnerDashboard;
