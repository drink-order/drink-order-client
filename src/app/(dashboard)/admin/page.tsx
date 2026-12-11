"use client";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../../context/AuthContext";
import { FaQrcode, FaTags, FaUsers } from "react-icons/fa";
import CategoryList from './components/CategoryList';
import AccountManagement from './components/AccountManagement';
import InvitationManagement from './components/InvitationManagement';
import Profile from "../shop-owner/components/Profile";
import { DashboardShell } from "../components/DashboardUI";

const NAV_ITEMS = [
  { key: "accounts", label: "Accounts", icon: FaUsers },
  { key: "categories", label: "Categories", icon: FaTags },
  { key: "invitations", label: "Guest Access", icon: FaQrcode },
];

const DESCRIPTIONS: Record<string, string> = {
  accounts: "Manage who can sign in and what they can do.",
  categories: "Organise the drink menu into categories.",
  invitations: "Create table invitations and QR codes for guests.",
  profile: "Your profile and account settings.",
};

const AdminDashboard: React.FC = () => {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<string>("accounts");

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.push("/sign-in");
    } else if (user.role !== "admin") {
      router.push("/");
    }
  }, [user, loading, router]);

  const handleTabChange = (tab: string) => {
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

  if (!user || user.role !== "admin") {
    return null;
  }

  const userName = user.name || user.username;

  return (
    <DashboardShell
      brand="Admin Dashboard"
      brandSubtitle="Drink Ordering System"
      navItems={NAV_ITEMS}
      activeTab={activeTab}
      onTabChange={handleTabChange}
      profile={{ name: userName, role: user.role.replace("_", " "), avatar: "/chillguy.jpg" }}
      greeting={`Hello, ${userName} 👋`}
      description={DESCRIPTIONS[activeTab]}
    >
      {activeTab === "accounts" && <AccountManagement />}
      {activeTab === "categories" && <CategoryList />}
      {activeTab === "invitations" && <InvitationManagement />}
      {activeTab === "profile" && <Profile />}
    </DashboardShell>
  );
};

export default AdminDashboard;
