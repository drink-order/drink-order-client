"use client";
import React, { useState } from "react";
import { FaClipboardCheck, FaCoffee, FaGlassMartiniAlt } from "react-icons/fa";
import { PiNotificationBold, PiHandWavingBold } from "react-icons/pi";
import { GiSandsOfTime } from "react-icons/gi";
import StaffManagement from './components/StaffManagement';
import ProductManagement from './components/ProductManagement';
import Overview from './components/Overview';
import ToppingManagement from './components/ToppingManagement';
import Profile from './components/Profile';

const ShopOwnerDashboard = () => {
  const [activeTab, setActiveTab] = useState("overview");

  const handleTabChange = (tab) => {
    setActiveTab(tab);
  };

  return (
    <div className="flex h-full">
      {/* Sidebar */}
      <div className="min-h-screen w-60 bg-gray-100 shadow-lg flex flex-col fixed">
        <div className="p-4">
          <h1 className="ml-2 text-lg text-black font-bold flex justify-left">
            <span className="mr-2 p-1">
              <FaCoffee />
            </span>
            NAME SHOP
          </h1>
        </div>
        <div className="flex-grow">
          <ul className="space-y-2 p-4">
            <li>
              <button
                className={`w-full flex items-center px-3 py-2 rounded-md ${
                  activeTab === "overview" ? "bg-primary text-secondary" : "text-gray-700 hover:text-secondary hover:bg-primary-soft"
                }`}
                onClick={() => handleTabChange("overview")}
              >
                <span className="mr-2">
                  <FaClipboardCheck />
                </span>
                Overview
              </button>
            </li>
            <li>
              <button
                className={`w-full flex items-center px-3 py-2 rounded-md ${
                  activeTab === "staff" ? "bg-primary text-secondary" : "text-gray-700 hover:text-secondary hover:bg-primary-soft"
                }`}
                onClick={() => handleTabChange("staff")}
              >
                <span className="mr-2">
                  <PiNotificationBold />
                </span>
                Staff Management
              </button>
            </li>
            <li>
              <button
                className={`w-full flex items-center px-3 py-2 rounded-md ${
                  activeTab === "product" ? "bg-primary text-secondary" : "text-gray-700 hover:text-secondary hover:bg-primary-soft"
                }`}
                onClick={() => handleTabChange("product")}
              >
                <span className="mr-2">
                  <GiSandsOfTime />
                </span>
                Product Management
              </button>
            </li>
            <li>
              <button
                className={`w-full flex items-center px-3 py-2 rounded-md ${
                  activeTab === "topping" ? "bg-primary text-secondary" : "text-gray-700 hover:text-secondary hover:bg-primary-soft"
                }`}
                onClick={() => handleTabChange("topping")}
              >
                <span className="mr-2">
                  <FaGlassMartiniAlt />
                </span>
                Topping Management
              </button>
            </li>
          </ul>
        </div>
        <button
          className={`p-4 flex items-center space-x-3 w-full text-left ${
            activeTab === "profile" ? "bg-primary text-secondary" : "text-gray-700 hover:text-secondary hover:bg-primary-soft"
          }`}
          onClick={() => handleTabChange("profile")}
        >
          <img src="./chillguy.jpg" alt="Profile" className="w-10 h-10 rounded-full" />
          <div>
            <p className="font-bold">Shop owner</p>
            <p className="text-sm">Owner</p>
          </div>
        </button>
      </div>

      {/* Main Content */}
      <div className="flex-grow bg-gray-100 p-4 ml-60 min-h-screen">
        <h1 className="text-lg text-black flex items-center">
          Hello Shop Owner{" "}
          <span className="ml-2 p-1">
            <PiHandWavingBold />
          </span>
          ,
        </h1>
        <div className="mt-4">
          {activeTab === "overview" && <div><Overview /></div>}
          {activeTab === "staff" && <div><StaffManagement /></div>}
          {activeTab === "product" && <div><ProductManagement /></div>}
          {activeTab === "topping" && <div><ToppingManagement /></div>}
          {activeTab === "profile" && <div><Profile /></div>}
        </div>
      </div>
    </div>
  );
};

export default ShopOwnerDashboard;