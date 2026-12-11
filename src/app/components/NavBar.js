"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FaBeer, FaShoppingCart, FaBell, FaUser } from "react-icons/fa";
import { useNotificationContext } from "../context/NotificationContext";

const NavBar = () => {
  const pathname = usePathname();
  const { unreadCount } = useNotificationContext();

  const menuItems = [
    { 
      icon: FaBeer, 
      label: "Drinks", 
      link: "/",
      color: "from-blue-500 to-blue-600"
    },
    { 
      icon: FaShoppingCart, 
      label: "Order", 
      link: "/order",
      color: "from-green-500 to-green-600"
    },
    { 
      icon: FaBell, 
      label: "Notifications", 
      link: "/notification",
      color: "from-primary to-primary-dark"
    },
    { 
      icon: FaUser, 
      label: "Account", 
      link: "/account",
      color: "from-purple-500 to-purple-600"
    },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50" aria-label="Main">
      <div className="border-t border-gray-100 bg-white/95 shadow-[0_-4px_16px_rgba(0,0,0,0.06)] backdrop-blur">
        <div className="mx-auto flex h-16 max-w-lg items-center justify-around px-2">
          {menuItems.map((item, idx) => {
            const isActive = pathname === item.link;
            const Icon = item.icon;
            const showUnread = item.link === "/notification" && unreadCount > 0;
            
            return (
              <Link
                key={idx}
                href={item.link}
                aria-current={isActive ? "page" : undefined}
                aria-label={showUnread ? `Notifications, ${unreadCount} unread` : undefined}
                className="group flex-1 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <div className="flex flex-col items-center justify-center gap-1 py-1.5">
                  <div className={`relative flex h-8 w-14 items-center justify-center rounded-full transition-colors duration-200 ${
                    isActive 
                      ? 'bg-primary' 
                      : 'group-hover:bg-primary-soft'
                  }`}>
                    <Icon className={`h-5 w-5 transition-colors duration-200 ${
                      isActive 
                        ? 'text-secondary' 
                        : 'text-gray-500 group-hover:text-secondary'
                    }`} />
                    {showUnread && (
                      <span aria-hidden="true" className="absolute -top-1 right-0 min-w-4 rounded-full bg-secondary px-1 text-center text-[10px] leading-4 font-bold text-white">
                        {unreadCount > 99 ? "99+" : unreadCount}
                      </span>
                    )}
                  </div>
                  <span className={`text-[11px] leading-none transition-colors duration-200 ${
                    isActive 
                      ? 'font-bold text-secondary' 
                      : 'font-medium text-gray-500 group-hover:text-gray-700'
                  }`}>
                    {item.label}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
        
        {/* Bottom safe area for phones with a home bar */}
        <div className="pb-[env(safe-area-inset-bottom)]"></div>
      </div>
    </nav>
  );
};

export default NavBar;