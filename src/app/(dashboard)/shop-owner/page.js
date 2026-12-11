"use client";
import React, { useState } from "react";
import { FaChartPie, FaGlassMartiniAlt, FaMugHot, FaUsers } from "react-icons/fa";
import StaffManagement from './components/StaffManagement';
import ProductManagement from './components/ProductManagement';
import Overview from './components/Overview';
import ToppingManagement from './components/ToppingManagement';
import Profile from './components/Profile';
import { DashboardShell } from "../components/DashboardUI";

const NAV_ITEMS = [
  { key: "overview", label: "Overview", icon: FaChartPie },
  { key: "staff", label: "Staff", icon: FaUsers },
  { key: "product", label: "Products", icon: FaMugHot },
  { key: "topping", label: "Toppings", icon: FaGlassMartiniAlt },
];

const DESCRIPTIONS = {
  overview: "How the shop is doing at a glance.",
  staff: "Add, edit and remove staff accounts.",
  product: "Manage drinks, sizes, prices and availability.",
  topping: "Manage the toppings customers can add.",
  profile: "Your profile and account settings.",
};

const ShopOwnerDashboard = () => {
  const [activeTab, setActiveTab] = useState("overview");

  const handleTabChange = (tab) => {
    setActiveTab(tab);
  };

  return (
    <DashboardShell
      brand="Shop Dashboard"
      brandSubtitle="Shop owner"
      navItems={NAV_ITEMS}
      activeTab={activeTab}
      onTabChange={handleTabChange}
      profile={{ name: "Shop owner", role: "Owner", avatar: "/chillguy.jpg" }}
      greeting="Hello Shop Owner 👋"
      description={DESCRIPTIONS[activeTab]}
    >
      {activeTab === "overview" && <Overview />}
      {activeTab === "staff" && <StaffManagement />}
      {activeTab === "product" && <ProductManagement />}
      {activeTab === "topping" && <ToppingManagement />}
      {activeTab === "profile" && <Profile />}
    </DashboardShell>
  );
};

export default ShopOwnerDashboard;
