"use client";

import React, { useState } from "react";
import useNotifications from "../../hooks/useNotifications";
import { useAuth } from "../context/AuthContext";

const Notification = () => {
  const { user } = useAuth();
  const [filter, setFilter] = useState('all');
  
  const { 
    notifications, 
    unreadCount, 
    markAsRead, 
    markAllAsRead,
    loading,
    error 
  } = useNotifications({
    pollingInterval: 30000,
    autoStart: !!user,
    onNewNotification: (notification) => {
      console.log('New notification:', notification);
    }
  });

  const filteredNotifications = notifications.filter(notification => {
    if (filter === 'unread') return !notification.read;
    if (filter === 'read') return notification.read;
    return true;
  });

  const formatTimeAgo = (timestamp) => {
    const now = new Date();
    const notificationTime = new Date(timestamp);
    const diffInMinutes = Math.floor((now - notificationTime) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    return `${Math.floor(diffInMinutes / 1440)}d ago`;
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'order': return '🛍️';
      case 'system': return '⚙️';
      case 'promotion': return '🎉';
      default: return '📢';
    }
  };

  // FIXED: Extract order ID from notification
  const getOrderDisplayText = (notification) => {
    if (notification.order_id) {
      return `Order #${notification.order_id}`;
    }
    
    // Fallback: extract order ID from message
    const orderIdMatch = notification.message.match(/#(\d+)/);
    if (orderIdMatch) {
      return `Order #${orderIdMatch[1]}`;
    }
    
    return null;
  };

  const handleNotificationClick = async (notification) => {
    if (!notification.read) {
      try {
        await markAsRead(notification.id);
      } catch (error) {
        console.error('Failed to mark notification as read:', error);
      }
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await markAllAsRead();
    } catch (error) {
      console.error('Failed to mark all as read:', error);
    }
  };

  if (loading && notifications.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 px-4 pt-6 pb-28">
        <div className="max-w-2xl mx-auto">
          <div className="surface p-6">
            <div className="animate-pulse">
              <div className="h-6 bg-gray-200 rounded w-1/3 mb-4"></div>
              <div className="space-y-3">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-20 bg-gray-100 rounded-xl"></div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 px-4 pt-6 pb-28">
        <div className="max-w-2xl mx-auto">
          <div className="surface p-6">
            <div className="text-center" role="alert">
              <div className="text-red-500 text-xl mb-2">⚠️</div>
              <h2 className="text-lg font-semibold text-gray-900 mb-2">
                Failed to load notifications
              </h2>
              <p className="text-gray-600 mb-4">{error}</p>
              <button 
                onClick={() => window.location.reload()}
                className="btn-primary px-6"
              >
                Try Again
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 pt-6 pb-28">
      <div className="max-w-2xl mx-auto">
        <div className="mb-4">
          <div className="flex items-center justify-between gap-3 mb-1">
            <h1 className="page-title">
              Notifications
            </h1>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllAsRead}
                className="btn px-3 text-primary-ink hover:bg-primary-soft"
              >
                Mark all as read
              </button>
            )}
          </div>
          
          <div className="text-sm text-gray-500 mb-4">
            {notifications.length} total notifications, {unreadCount} unread
          </div>

          <div className="flex gap-1 rounded-xl bg-white p-1 shadow-sm border border-gray-100" role="tablist">
            {[
              { key: 'all', label: 'All', count: notifications.length },
              { key: 'unread', label: 'Unread', count: unreadCount },
              { key: 'read', label: 'Read', count: notifications.length - unreadCount }
            ].map(tab => (
              <button
                key={tab.key}
                role="tab"
                aria-selected={filter === tab.key}
                onClick={() => setFilter(tab.key)}
                className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors ${
                  filter === tab.key
                    ? 'bg-primary text-secondary font-semibold'
                    : 'text-gray-600 hover:bg-primary-soft hover:text-gray-900'
                }`}
              >
                {tab.label} {tab.count > 0 && `(${tab.count})`}
              </button>
            ))}
          </div>
        </div>

        <div className="surface overflow-hidden">
          {filteredNotifications.length === 0 ? (
            <div className="p-8 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary-soft text-3xl">🔔</div>
              <h3 className="section-title mb-1">
                {filter === 'unread' ? 'No unread notifications' : 
                 filter === 'read' ? 'No read notifications' : 'No notifications yet'}
              </h3>
              <p className="text-sm text-gray-500">
                {filter === 'unread' ? 'All caught up! You have no unread notifications.' :
                 filter === 'read' ? 'No notifications have been read yet.' :
                 'You\'ll see your notifications here when you receive them.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {filteredNotifications.map((notification) => {
                const orderDisplayText = getOrderDisplayText(notification);
                
                return (
                  <div
                    key={notification.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => handleNotificationClick(notification)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleNotificationClick(notification);
                      }
                    }}
                    className={`p-4 sm:p-5 cursor-pointer transition-colors focus-visible:outline-none focus-visible:bg-primary-soft ${
                      !notification.read ? 'bg-primary-soft border-l-4 border-l-primary hover:bg-primary-light' : 'hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-white text-xl shadow-sm">
                        {getNotificationIcon(notification.type)}
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h3 className="text-base font-semibold text-gray-900 mb-1">
                              {notification.title}
                            </h3>
                            <p className="text-sm text-gray-700 mb-2">
                              {notification.message}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
                              <span>{formatTimeAgo(notification.created_at)}</span>
                              <span className="badge capitalize bg-gray-100 text-gray-600 font-medium">
                                {notification.type}
                              </span>
                              {/* FIXED: Show Order #ID instead of order number */}
                              {orderDisplayText && (
                                <span className="badge bg-primary-light text-secondary font-medium">
                                  {orderDisplayText}
                                </span>
                              )}
                            </div>
                          </div>
                          
                          {!notification.read && (
                            <span className="mt-1.5 ml-3 h-2.5 w-2.5 flex-shrink-0 rounded-full bg-primary" aria-label="Unread"></span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {loading && notifications.length > 0 && (
          <div className="text-center py-4">
            <div className="inline-flex items-center px-4 py-2 text-sm text-gray-600">
              <div className="spinner h-4 w-4 border-2 mr-2"></div>
              Loading more notifications...
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Notification;
