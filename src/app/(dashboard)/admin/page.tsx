"use client";
import React, { useState } from "react";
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
  const [activeTab, setActiveTab] = useState<string>("accounts");

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
  };

  return (
    <DashboardShell
      brand="Admin Dashboard"
      brandSubtitle="Drink Ordering System"
      navItems={NAV_ITEMS}
      activeTab={activeTab}
      onTabChange={handleTabChange}
      profile={{ name: "Admin", role: "Project Manager", avatar: "/chillguy.jpg" }}
      greeting="Hello Admin 👋"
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
