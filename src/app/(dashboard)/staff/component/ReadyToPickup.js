"use client";
import React, { useState, useEffect } from "react";
import { PiEyesDuotone, PiPackage } from "react-icons/pi";
import { MdVisibility, MdCheckCircle } from "react-icons/md";
import { FiPackage } from "react-icons/fi";
import Swal from "sweetalert2";
import {
  PageHeader,
  SearchInput,
  SortSelect,
  RefreshButton,
  TableCard,
  TableSkeleton,
  EmptyState,
  ErrorState,
  OrderStatusBadge,
} from "../../components/DashboardUI";

const ReadyToPickup = () => {
  const [orders, setOrders] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortOption, setSortOption] = useState("Newest");
  const [loading, setLoading] = useState(true); // true so the first paint shows the loading rows, not "no data"
  const [error, setError] = useState(null);

  const statusOptions = [
    { value: 'preparing', label: 'Preparing', color: 'bg-primary-soft text-secondary' },
    { value: 'ready_for_pickup', label: 'Ready for Pickup', color: 'bg-blue-100 text-blue-800' },
    { value: 'completed', label: 'Completed', color: 'bg-green-100 text-green-800' }
  ];

  // Sugar level display mapping
  const sugarLevelLabels = {
    '0%': 'No Sugar',
    '25%': 'Light Sweet',
    '50%': 'Half Sweet', 
    '75%': 'Less Sweet',
    '100%': 'Regular'
  };

  // Helper function to format date with time
  const formatDateTime = (dateString) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleString('en-US', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
    } catch (error) {
      return 'Invalid Date';
    }
  };

  // Helper function to sort orders
  const sortOrders = (ordersArray, sortType) => {
    return [...ordersArray].sort((a, b) => {
      if (sortType === "Newest") {
        return new Date(b.created_at) - new Date(a.created_at);
      } else if (sortType === "Oldest") {
        return new Date(a.created_at) - new Date(b.created_at);
      } else if (sortType === "ID Ascending") {
        return a.id - b.id;
      } else if (sortType === "ID Descending") {
        return b.id - a.id;
      } else if (sortType === "Amount High-Low") {
        return parseFloat(b.total_price) - parseFloat(a.total_price);
      } else if (sortType === "Amount Low-High") {
        return parseFloat(a.total_price) - parseFloat(b.total_price);
      }
      return 0;
    });
  };

  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError(null);

      const token = localStorage.getItem("auth_token");
      if (!token) {
        throw new Error("Authentication token not found. Please log in again.");
      }

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/orders?status=ready_for_pickup`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        credentials: "include",
        cache: "no-store",
      });

      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          throw new Error("You don't have permission to view orders");
        }
        throw new Error(`Failed to fetch orders: ${res.statusText}`);
      }

      const data = await res.json();
      console.log("Fetched ready orders:", data);
      
      // Transform and sort orders - handle proper backend structure
      const transformedOrders = (data.orders || data)
        .filter(order => order.order_status === "ready_for_pickup")
        .map(order => ({
          ...order,
          formattedDate: formatDateTime(order.created_at),
          formattedTotal: `$${parseFloat(order.total_price || 0).toFixed(2)}`,
          // Use correct relationship name from backend
          items: order.order_items || order.orderItems || [],
          customer_name: order.customer_name || order.user?.name || order.user?.username || 'Guest'
        }));

      const sortedOrders = sortOrders(transformedOrders, sortOption);
      setOrders(sortedOrders);
    } catch (error) {
      console.error("Error fetching orders:", error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [sortOption]);

  const handleSortChange = (e) => {
    const option = e.target.value;
    setSortOption(option);
    // Sort current orders with new option
    const sortedOrders = sortOrders(orders, option);
    setOrders(sortedOrders);
  };

  const updateOrderStatus = async (orderId, newStatus) => {
    try {
      setLoading(true);
      
      const token = localStorage.getItem("auth_token");
      if (!token) {
        throw new Error("Authentication token not found");
      }

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/orders/${orderId}/status`, {
        method: "PATCH",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Accept": "application/json",
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ 
          order_status: newStatus
        }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || 'Failed to update order status');
      }

      // Update local state
      setOrders(prevOrders => 
        prevOrders.map(order => 
          order.id === orderId 
            ? { ...order, order_status: newStatus }
            : order
        )
      );

      // Show success message
      const statusLabel = statusOptions.find(opt => opt.value === newStatus)?.label || newStatus;
      Swal.fire({
        title: 'Success!',
        text: `Order #${orderId} status updated to ${statusLabel}`,
        icon: 'success',
        timer: 2000,
        showConfirmButton: false,
      });

      // If moved to different status, remove from current view
      if (newStatus !== 'ready_for_pickup') {
        setOrders(prevOrders => prevOrders.filter(order => order.id !== orderId));
      }

    } catch (error) {
      console.error('Error updating order status:', error);
      Swal.fire({
        title: 'Error!',
        text: error.message,
        icon: 'error',
        confirmButtonText: 'OK',
      });
    } finally {
      setLoading(false);
    }
  };

  const markAsCompleted = async (orderId) => {
    try {
      const confirmed = await Swal.fire({
        title: 'Mark as Completed?',
        text: `Mark order #${orderId} as completed and delivered?`,
        icon: 'question',
        showCancelButton: true,
        confirmButtonColor: '#10B981',
        cancelButtonColor: '#6B7280',
        confirmButtonText: 'Yes, Complete Order',
        cancelButtonText: 'Cancel',
      });

      if (confirmed.isConfirmed) {
        await updateOrderStatus(orderId, 'completed');
      }
    } catch (error) {
      console.error('Error in markAsCompleted:', error);
    }
  };

  const viewOrderDetails = async (orderId) => {
    try {
      const token = localStorage.getItem("auth_token");
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/orders/${orderId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
        credentials: "include",
      });

      if (!res.ok) {
        throw new Error("Failed to fetch order details");
      }

      const data = await res.json();
      const order = data.order || data;

      // Format order items for display - handle backend structure properly
      const items = order.order_items || order.orderItems || [];
      const itemsHtml = items.map(item => `
        <div style="text-align: left; margin: 8px 0; padding: 8px; background: #f8f9fa; border-radius: 4px;">
          <strong>${item.product_size?.product?.name || 'Unknown Product'}</strong><br>
          <small>Size: ${item.product_size?.size === 'none' ? 'Standard' : (item.product_size?.size || 'Standard')} | Quantity: ${item.quantity}</small><br>
          <small>Sugar Level: ${sugarLevelLabels[item.sugar_level] || item.sugar_level || 'Regular'}</small><br>
          ${item.toppings?.length > 0 ? `<small>Toppings: ${item.toppings.map(t => t.topping?.name).join(', ')}</small><br>` : ''}
          <small>Unit Price: $${parseFloat(item.unit_price || 0).toFixed(2)}</small>
        </div>
      `).join('') || '<p>No items found</p>';

      Swal.fire({
        title: `Order #${order.id} Details`,
        html: `
          <div style="text-align: left;">
            <p><strong>Customer:</strong> ${order.customer_name || order.user?.name || order.user?.username || 'Guest'}</p>
            <p><strong>Order Number:</strong> ${order.order_number || 'N/A'}</p>
            <p><strong>Date:</strong> ${formatDateTime(order.created_at)}</p>
            <p><strong>Status:</strong> <span style="background: #DBEAFE; color: #1E40AF; padding: 2px 8px; border-radius: 12px; font-size: 12px;">Ready for Pickup</span></p>
            <p><strong>Total:</strong> $${parseFloat(order.total_price || 0).toFixed(2)}</p>
            <hr style="margin: 16px 0;">
            <h4>Order Items:</h4>
            ${itemsHtml}
            <hr style="margin: 16px 0;">
            <p style="color: #1E40AF;"><strong>📦 This order is ready for customer pickup!</strong></p>
          </div>
        `,
        width: '600px',
        showCancelButton: true,
        confirmButtonText: 'Mark as Completed',
        cancelButtonText: 'Close',
        confirmButtonColor: '#10B981',
        cancelButtonColor: '#6B7280',
      }).then((result) => {
        if (result.isConfirmed) {
          markAsCompleted(order.id);
        }
      });

    } catch (error) {
      console.error('Error fetching order details:', error);
      Swal.fire({
        title: 'Error!',
        text: 'Failed to load order details',
        icon: 'error',
        confirmButtonText: 'OK',
      });
    }
  };

  // Filter orders
  const filteredOrders = orders.filter((order) =>
    String(order.id).includes(searchTerm) ||
    order.order_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    order.customer_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    order.user?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    order.user?.username?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const isFirstLoad = loading && orders.length === 0;

  const renderItems = (order) => (
    <div className="max-w-[14rem] space-y-0.5">
      {order.items?.slice(0, 2).map((item, idx) => (
        <div key={idx} className="truncate text-xs text-gray-700">
          <span className="font-semibold text-gray-900">{item.quantity}×</span>{" "}
          {item.product_size?.product?.name || 'Unknown'}
        </div>
      ))}
      {order.items?.length > 2 && (
        <div className="text-xs font-medium text-primary-ink">+{order.items.length - 2} more</div>
      )}
    </div>
  );

  const renderStatus = (order) => (
    <OrderStatusBadge status="ready_for_pickup" icon={FiPackage} />
  );

  const renderActions = (order) => (
    <div className="inline-flex items-center gap-2">
      <button onClick={() => viewOrderDetails(order.id)} className="btn-outline btn-sm" disabled={loading}>
        <MdVisibility className="h-4 w-4" />
        View
      </button>
      <button onClick={() => markAsCompleted(order.id)} className="btn-success btn-sm" disabled={loading}>
        <MdCheckCircle className="h-4 w-4" />
        Complete
      </button>
    </div>
  );

  return (
    <div>
      <PageHeader title="Ready for pickup" icon={FiPackage} count={isFirstLoad ? undefined : filteredOrders.length}>
        <SearchInput
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search order or customer"
        />
        <SortSelect value={sortOption} onChange={handleSortChange} options={["Newest", "Oldest", "ID Ascending", "ID Descending", "Amount High-Low", "Amount Low-High"]} />
        <RefreshButton onClick={fetchOrders} loading={loading} />
      </PageHeader>

      {error ? (
        <ErrorState message={error} onRetry={fetchOrders} />
      ) : isFirstLoad ? (
        <TableSkeleton columns={8} />
      ) : filteredOrders.length === 0 ? (
        <EmptyState
          icon={FiPackage}
          title={orders.length === 0 ? "No orders waiting for pickup" : "No matching orders"}
          message={orders.length === 0 ? "Orders you mark as ready will show up here." : "Try a different order number or customer name."}
        />
      ) : (
        <>
          {/* Table, large screens */}
          <TableCard className={`hidden lg:block ${loading ? "opacity-60" : ""}`}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Order number</th>
                  <th>Customer</th>
                  <th>Date &amp; time</th>
                  <th>Items</th>
                  <th>Status</th>
                  <th className="text-right">Total</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((order) => (
                  <tr key={order.id}>
                    <td className="cell-id">#{order.id}</td>
                    <td className="cell-strong whitespace-nowrap">{order.order_number || 'N/A'}</td>
                    <td>
                      <div className="max-w-[10rem] truncate" title={order.customer_name}>{order.customer_name}</div>
                    </td>
                    <td className="whitespace-nowrap text-xs text-gray-600">{order.formattedDate}</td>
                    <td>{renderItems(order)}</td>
                    <td>{renderStatus(order)}</td>
                    <td className="cell-num cell-strong">{order.formattedTotal}</td>
                    <td className="cell-actions">{renderActions(order)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableCard>

          {/* Cards, phones and tablets */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:hidden">
            {filteredOrders.map((order) => (
              <div key={order.id} className="surface flex flex-col p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-gray-900">
                      #{order.id}
                      {order.order_number && <span className="ml-2 font-normal text-gray-500">{order.order_number}</span>}
                    </p>
                    <p className="truncate text-sm text-gray-600">{order.customer_name}</p>
                    <p className="text-xs text-gray-400">{order.formattedDate}</p>
                  </div>
                  <p className="text-lg font-bold tabular-nums text-gray-900">{order.formattedTotal}</p>
                </div>
                <div className="mt-3 rounded-xl bg-gray-50 p-3">{renderItems(order)}</div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-3">
                  {renderStatus(order)}
                  {renderActions(order)}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default ReadyToPickup;