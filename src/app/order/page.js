"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../context/AuthContext";
import Swal from "sweetalert2";
import { useCart } from "../context/CartContext";
import { useProducts } from "../context/ProductsContext";
import CancelOrderButton from "../components/CancelOrderButton";
import { createCartLine, getSizeLabel } from "../../utils/cart";
import { handleGuestSessionResponse, unauthenticatedPath } from "../../utils/guestSession";

const Order = () => {
  const { user, loading: authLoading } = useAuth();
  const { addToCart } = useCart();
  const { refreshData: refreshProducts, loading: productsLoading } = useProducts();
  const [reordering, setReordering] = useState(false);
  const router = useRouter();
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace(unauthenticatedPath());
      return;
    }

    const userRole = user?.role;
    if (userRole === "admin") {
      router.push("/admin");
    } else if (userRole === "shop_owner") {
      router.push("/shop-owner");
    } else if (userRole === "staff") {
      router.push("/staff");
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    const fetchOrders = async () => {
      if (!user) return;

      try {
        setLoading(true);
        const token = localStorage.getItem("auth_token");
        
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/orders`, {
          headers: {
            Authorization: token ? `Bearer ${token}` : "",
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          credentials: "include",
        });

        if (await handleGuestSessionResponse(response, token)) return;
        if (!response.ok) {
          throw new Error('Failed to fetch orders');
        }

        const data = await response.json();
        console.log('Orders data:', data); // Debug log
        setOrders(data.orders || []);
      } catch (error) {
        console.error('Error fetching orders:', error);
        setError(error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, [user]);

  const handleOrderClick = (order) => {
    setSelectedOrder(order);
  };

  const handleBackToList = () => {
    setSelectedOrder(null);
  };

  const formatDateTime = (dateString) => {
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'preparing':
        return 'bg-orange-100 text-orange-800';
      case 'ready_for_pickup':
        return 'bg-green-100 text-green-800';
      case 'completed':
        return 'bg-blue-100 text-blue-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'preparing':
        return 'Preparing';
      case 'ready_for_pickup':
        return 'Ready for Pickup';
      case 'completed':
        return 'Completed';
      case 'cancelled':
        return 'Cancelled';
      default:
        return 'Unknown';
    }
  };

  const getSugarLevelDisplay = (sugarLevel) => {
    const levels = {
      '0%': 'No Sugar',
      '25%': 'Light Sweet',
      '50%': 'Half Sweet',
      '75%': 'Less Sweet',
      '100%': 'Regular'
    };
    return levels[sugarLevel] || 'Regular';
  };

  // Helper function to calculate item total price including toppings
  const calculateItemTotal = (item) => {
    const basePrice = parseFloat(item.unit_price) * item.quantity;
    const toppingsTotal = (item.toppings || []).reduce((sum, topping) => {
      return sum + (parseFloat(topping.price) * item.quantity);
    }, 0);
    return basePrice + toppingsTotal;
  };

  // Helper function to get order items (handle both possible API response formats)
  const getOrderItems = (order) => {
    return order.order_items || order.orderItems || [];
  };

  const handleCancelled = (order) => {
    setOrders(current => current.map(item => item.id === order.id ? order : item));
    setSelectedOrder(current => current?.id === order.id ? order : current);
  };

  const handleOrderAgain = async () => {
    if (reordering || productsLoading) return;
    setReordering(true);

    try {
      const { products, error } = await refreshProducts();
      if (error) throw new Error(error);

      const skipped = new Set();
      const lines = [];
      for (const item of getOrderItems(selectedOrder)) {
        const previousSize = item.product_size || item.productSize;
        const previousProduct = previousSize?.product;
        const sizeId = item.product_size_id ?? previousSize?.id;
        const product = products.find(product => String(product.id) === String(previousProduct?.id ?? previousSize?.product_id))
          || products.find(product => product.sizes.some(size => String(size.id) === String(sizeId)));
        const title = previousProduct?.name || product?.title || "A drink from this order";

        if (!product?.isAvailable) {
          skipped.add(`${title} (drink unavailable)`);
          continue;
        }

        const size = product.sizes.find(size => String(size.id) === String(sizeId));
        if (!size || size.is_available === false) {
          skipped.add(`${title} (${getSizeLabel(previousSize?.size) || "size"} unavailable)`);
          continue;
        }

        const toppings = (item.toppings || []).flatMap(previous => {
          const toppingId = previous.topping_id ?? previous.topping?.id;
          const current = product.toppings.find(entry => String(entry.topping?.id ?? entry.topping_id) === String(toppingId));
          if (current?.topping && current.topping.is_available !== false) return [current];

          skipped.add(`${previous.topping?.name || "A topping"} for ${title}`);
          return [];
        });

        lines.push(createCartLine(product, size, toppings, item.sugar_level || "100%", item.quantity));
      }

      if (skipped.size > 0) {
        await Swal.fire({
          title: "Some selections are unavailable",
          text: Array.from(skipped).join(", "),
          icon: "info",
          confirmButtonColor: "#5D4435",
        });
      }
      if (lines.length) {
        lines.forEach(addToCart);
        router.push("/cart");
      }
    } catch (error) {
      await Swal.fire({
        title: "Couldn’t load the current menu",
        text: error.message,
        icon: "error",
        confirmButtonColor: "#5D4435",
      });
    } finally {
      setReordering(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center" role="status" aria-live="polite">
          <div className="spinner mx-auto h-10 w-10 mb-4"></div>
          <p className="text-gray-600 font-medium">Loading your orders...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="surface w-full max-w-sm p-6 text-center" role="alert">
          <h3 className="section-title mb-1">We couldn&apos;t load your orders</h3>
          <p className="text-sm text-gray-600 mb-5">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="btn-primary w-full"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 pt-6 pb-28">
      <div className="max-w-md mx-auto">
        {!selectedOrder ? (
          // Order History List
          <div>
            <h1 className="page-title mb-5">Order History</h1>
            
            {orders.length === 0 ? (
              <div className="text-center py-6">
                <div className="surface p-8">
                  <svg className="w-14 h-14 text-primary mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                  </svg>
                  <h3 className="section-title mb-1">No Orders Yet</h3>
                  <p className="text-sm text-gray-500 mb-5">You haven&apos;t placed any orders yet.</p>
                  <button
                    onClick={() => {
                      window.dispatchEvent(new CustomEvent('drinkDetailsClose'));
                      router.push('/');
                    }}
                    className="btn-primary px-6"
                  >
                    Start Ordering
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {orders.map((order) => {
                  const orderItems = getOrderItems(order);
                  return (
                    <div
                      key={order.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => handleOrderClick(order)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleOrderClick(order);
                        }
                      }}
                      className="surface-hover p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h3 className="font-semibold text-gray-900">Order {order.order_number}</h3>
                          <p className="text-sm text-gray-500">{formatDateTime(order.created_at)}</p>
                        </div>
                        <span className={`badge ${getStatusColor(order.order_status)}`}>
                          {getStatusText(order.order_status)}
                        </span>
                      </div>
                      
                      <div className="border-t border-gray-100 pt-3">
                        <div className="flex justify-between items-center">
                          <div>
                            <p className="text-sm text-gray-600">
                              {orderItems.length} item{orderItems.length !== 1 ? 's' : ''}
                            </p>
                            <p className="text-sm text-gray-600">
                              {orderItems.slice(0, 2).map(item => {
                                const product = item.product_size?.product || item.productSize?.product;
                                return product?.name || 'Unknown Product';
                              }).join(', ')}
                              {orderItems.length > 2 && ` +${orderItems.length - 2} more`}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-secondary">${parseFloat(order.total_price).toFixed(2)}</p>
                            <p className="text-xs font-medium text-primary-ink">View Details →</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          // Order Details View
          <div>
            <div className="flex items-center mb-6">
              <button
                onClick={handleBackToList}
                aria-label="Back to order history"
                className="mr-3 flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-sm hover:bg-primary-soft transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <h1 className="page-title text-xl">Order Details</h1>
            </div>

            <div className="surface p-5 mb-5">
              {/* Order Header */}
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h2 className="text-lg font-semibold text-gray-800">Order {selectedOrder.order_number}</h2>
                  <p className="text-gray-600">{formatDateTime(selectedOrder.created_at)}</p>
                  {selectedOrder.customer_name && (
                    <p className="text-sm text-gray-500">Customer: {selectedOrder.customer_name}</p>
                  )}
                </div>
                <span className={`badge px-3 py-1 text-sm ${getStatusColor(selectedOrder.order_status)}`}>
                  {getStatusText(selectedOrder.order_status)}
                </span>
              </div>

              {/* Order Items */}
              <div className="space-y-3 mb-5">
                <h3 className="font-semibold text-gray-900">Items Ordered</h3>
                {getOrderItems(selectedOrder).map((item, index) => {
                  const product = item.product_size?.product || item.productSize?.product;
                  const size = item.product_size?.size || item.productSize?.size;
                  const itemTotal = calculateItemTotal(item);
                  
                  return (
                    <div key={index} className="rounded-xl bg-gray-50 p-4">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="flex justify-between items-start mb-2">
                            <h4 className="font-medium text-gray-800">
                              {product?.name || 'Unknown Product'}
                            </h4>
                            <span className="font-medium text-gray-800 ml-4">
                              {item.quantity > 1 ? `${item.quantity} x ` : ''}${parseFloat(item.unit_price).toFixed(2)}
                            </span>
                          </div>
                          <div className="text-sm text-gray-600 space-y-1">
                            <p>Size: <span className="font-medium capitalize">{getSizeLabel(size)}</span></p>
                            
                            {/* Sugar Level Display */}
                            {item.sugar_level && (
                              <p>Sugar Level: <span className="font-medium">
                                {getSugarLevelDisplay(item.sugar_level)} ({item.sugar_level})
                              </span></p>
                            )}
                                                        
                            {/* Toppings with Individual Prices */}
                            {item.toppings && item.toppings.length > 0 && (
                              <div>
                                <p className="font-medium text-gray-700">Add-ons:</p>
                                <div className="ml-2 space-y-1">
                                  {item.toppings.map((topping, tIndex) => (
                                    <p key={tIndex} className="text-xs">
                                      • {topping.topping?.name || 'Unknown Topping'} 
                                      <span className="text-gray-500"> (+${parseFloat(topping.price).toFixed(2)} each)</span>
                                      {item.quantity > 1 && (
                                        <span className="text-gray-500"> = ${(parseFloat(topping.price) * item.quantity).toFixed(2)}</span>
                                      )}
                                    </p>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Order Summary */}
              <div className="border-t border-gray-100 pt-4">
                <div className="flex justify-between items-center">
                  <span className="text-lg font-semibold text-gray-900">Total</span>
                  <span className="text-xl font-bold text-secondary">
                    ${parseFloat(selectedOrder.total_price).toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-3">
              {selectedOrder.order_status === 'ready_for_pickup' && (
                <div className="bg-green-50 border border-green-200 rounded-2xl p-4">
                  <div className="flex items-center">
                    <svg className="w-5 h-5 text-green-600 mr-2" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    <span className="text-green-800 font-semibold">Your order is ready for pickup!</span>
                  </div>
                </div>
              )}

              {selectedOrder.order_status === 'preparing' && (
                <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4">
                  <div className="flex items-center">
                    <svg className="w-5 h-5 text-orange-600 mr-2 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                    <span className="text-orange-800 font-semibold">Your order is being prepared...</span>
                  </div>
                </div>
              )}

              {selectedOrder.order_status === "preparing" && (
                <CancelOrderButton key={selectedOrder.id} orderId={selectedOrder.id} onCancelled={handleCancelled} />
              )}

              <button onClick={handleOrderAgain} disabled={reordering || productsLoading} className="btn-outline btn-lg w-full">
                {reordering ? "Checking availability…" : "Order again"}
              </button>

              <button
                onClick={() => {
                  window.dispatchEvent(new CustomEvent('drinkDetailsClose'));
                  router.push('/');
                }}
                className="btn-primary btn-lg w-full"
              >
                Order More Drinks
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Order;