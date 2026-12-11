"use client";

import React, { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import SuccessAnimate from '../components/SuccessAnimate';
import CancelOrderButton from '../components/CancelOrderButton';
import { HiX } from 'react-icons/hi';
import { getSizeLabel } from '../../utils/cart';
import { handleGuestSessionResponse, unauthenticatedPath } from '../../utils/guestSession';
import { useAuth } from '../context/AuthContext';
import { useNotificationContext } from '../context/NotificationContext';

const orderSteps = [
  { status: "preparing", label: "Received / Preparing", heading: "Order received" },
  { status: "ready_for_pickup", label: "Ready for pickup", heading: "Ready for pickup" },
  { status: "completed", label: "Picked up", heading: "Order picked up" },
];

const isTerminalStatus = status => status === "completed" || status === "cancelled";

const OrderSucContent = () => {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { refreshData } = useNotificationContext(); // Use unified refresh
  const orderId = searchParams.get('orderId');
  const [loadedOrder, setOrder] = useState(null);
  const order = String(loadedOrder?.id) === orderId ? loadedOrder : null;
  const terminal = isTerminalStatus(order?.order_status);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace(unauthenticatedPath());
      return;
    }

    if (!orderId) {
      setError("Invalid order ID");
      setLoading(false);
      return;
    }
    if (terminal) return;

    const controller = new AbortController();
    let timer;
    let finished = false;
    setError(null);
    setLoading(true);

    const fetchOrderDetails = async () => {
      try {
        const token = localStorage.getItem("auth_token");
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/orders/${orderId}`, {
          headers: {
            Authorization: token ? `Bearer ${token}` : "",
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          credentials: "include",
          signal: controller.signal,
        });

        if (await handleGuestSessionResponse(response, token)) {
          finished = true;
          return;
        }
        if (!response.ok) {
          if (response.status === 404) throw new Error("Order not found");
          throw new Error("Failed to fetch order details");
        }

        const data = await response.json();
        if (controller.signal.aborted) return;
        finished = isTerminalStatus(data.order.order_status);
        setOrder(current => current?.id === data.order.id && isTerminalStatus(current.order_status)
          ? current
          : data.order);
        setError(null);
        if (finished) void refreshData();
      } catch (error) {
        if (!controller.signal.aborted) setError(error.message);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          if (!finished) timer = setTimeout(fetchOrderDetails, 15000);
        }
      }
    };

    void fetchOrderDetails();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [authLoading, orderId, user, router, terminal, refreshData]);

  const getStatusColor = (status) => {
    switch (status) {
      case 'preparing': return 'text-orange-600 bg-orange-50';
      case 'ready_for_pickup': return 'text-green-600 bg-green-50';
      case 'completed': return 'text-blue-600 bg-blue-50';
      case 'cancelled': return 'text-red-700 bg-red-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'preparing': return 'Your order is being prepared';
      case 'ready_for_pickup': return 'Your order is ready for pickup!';
      case 'completed': return 'Order completed';
      case 'cancelled': return 'This order was cancelled';
      default: return 'Processing your order';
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

  const calculateItemTotal = (item) => {
    const basePrice = parseFloat(item.unit_price) * item.quantity;
    const toppingsTotal = (item.toppings || []).reduce((sum, topping) => {
      return sum + (parseFloat(topping.price) * item.quantity);
    }, 0);
    return basePrice + toppingsTotal;
  };

  const getOrderItems = (order) => {
    return order.order_items || order.orderItems || [];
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

  if (authLoading || !user || (!order && (loading || !error))) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center pb-16">
        <div className="text-center" role="status" aria-live="polite">
          <div className="spinner h-12 w-12 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading order details...</p>
        </div>
      </div>
    );
  }

  if (!order && error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 pb-16">
        <div className="surface w-full max-w-sm p-6 text-center" role="alert">
          <div className="text-red-500 mb-4">
            <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 15.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <h3 className="section-title mb-1">Something went wrong</h3>
          <p className="text-sm text-gray-600 mb-5">{error}</p>
          <button
            onClick={() => router.push('/')}
            className="btn-primary w-full"
          >
            Go Back Home
          </button>
        </div>
      </div>
    );
  }

  const handleCancelled = (cancelledOrder) => {
    setOrder(current => current?.id === cancelledOrder.id ? cancelledOrder : current);
  };

  const orderItems = getOrderItems(order);
  const currentStep = orderSteps.findIndex(step => step.status === order.order_status);
  const cancelled = order.order_status === "cancelled";

  return (
    <div className="min-h-screen bg-gray-50 px-4 pt-6 pb-28">
      <div className="max-w-md mx-auto">
        {order.order_status === "preparing" && <SuccessAnimate />}
        
        <div className="surface p-5 mb-5">
          <div className="text-center mb-5">
            <div className={`mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full ${cancelled ? "bg-red-100" : "bg-primary"}`}>
              {cancelled ? <HiX className="h-8 w-8 text-red-700" aria-hidden="true" /> : <svg className="h-8 w-8 text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
              </svg>}
            </div>
            <h1 className="page-title text-xl mb-1">
              {cancelled ? "Order cancelled" : orderSteps[currentStep]?.heading || "Order status"}
            </h1>
            <p className="text-gray-500">{order.order_number}</p>
            {order.customer_name && (
              <p className="text-sm text-gray-500 mt-1">Customer: {order.customer_name}</p>
            )}
          </div>

          <div className={`rounded-2xl p-4 mb-5 text-center ${getStatusColor(order.order_status)}`}>
            <div className="flex items-center justify-center mb-2">
              {order.order_status === 'preparing' && (
                <div className="w-3 h-3 bg-orange-500 rounded-full animate-pulse mr-2"></div>
              )}
              {order.order_status === 'ready_for_pickup' && (
                <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              )}
              <span className="font-semibold">
                {getStatusText(order.order_status)}
              </span>
            </div>
            {order.order_status === 'preparing' && (
              <p className="text-sm opacity-80">We&apos;ll notify you when it&apos;s ready!</p>
            )}
          </div>

          {currentStep >= 0 && (
            <ol aria-label="Order progress" className="mb-5 grid grid-cols-3 gap-2 text-center text-xs">
              {orderSteps.map((step, index) => (
                <li
                  key={step.status}
                  aria-current={index === currentStep ? "step" : undefined}
                  className={index <= currentStep ? "font-semibold text-secondary" : "text-gray-500"}
                >
                  <div className={`mb-2 h-1 rounded-full ${index <= currentStep ? "bg-primary" : "bg-gray-200"}`} />
                  {step.label}
                </li>
              ))}
            </ol>
          )}

          <div className="space-y-3 mb-5">
            <h3 className="font-semibold text-gray-900">Your Order</h3>
            {orderItems.map((item, index) => {
              const product = item.product_size?.product || item.productSize?.product;
              const size = item.product_size?.size || item.productSize?.size;
              
              return (
                <div key={index} className="rounded-xl p-4 bg-gray-50">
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
                        
                        {item.sugar_level && (
                          <p>Sugar Level: <span className="font-medium">
                            {getSugarLevelDisplay(item.sugar_level)} ({item.sugar_level})
                          </span></p>
                        )}
                        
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

          <div className="border-t border-gray-100 pt-4">
            <div className="flex justify-between items-center mb-2">
              <span className="text-lg font-semibold text-gray-900">Total Amount</span>
              <span className="text-2xl font-bold text-secondary">
                ${parseFloat(order.total_price).toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between items-center text-sm text-gray-500">
              <span>Order Time:</span>
              <span>{formatDateTime(order.created_at)}</span>
            </div>
          </div>
        </div>

        <div className="space-y-3 mb-8">
          {order.order_status === "preparing" && <CancelOrderButton key={order.id} orderId={order.id} onCancelled={handleCancelled} />}
          {order.order_status === 'ready_for_pickup' && (
            <div className="bg-green-50 border border-green-200 rounded-2xl p-4 text-center">
              <div className="flex items-center justify-center mb-2">
                <svg className="w-6 h-6 text-green-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="text-green-800 font-semibold text-lg">
                  🎉 Ready for Pickup!
                </span>
              </div>
              <p className="text-green-600 text-sm">
                Please visit the counter to collect your order.
              </p>
            </div>
          )}

          <button
            onClick={() => {
              window.dispatchEvent(new CustomEvent('drinkDetailsClose'));
              router.push('/');
            }}
            className="btn-primary btn-lg w-full shadow-sm"
          >
            Order More Drinks
          </button>

          <button
            onClick={() => router.push('/order')}
            className="btn-outline btn-lg w-full"
          >
            View Order History
          </button>
        </div>
      </div>
    </div>
  );
};

const OrderSucPage = () => {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="spinner h-12 w-12 mx-auto mb-6"></div>
          <p className="text-gray-600">Loading order details...</p>
        </div>
      </div>
    }>
      <OrderSucContent />
    </Suspense>
  );
};

export default OrderSucPage;
