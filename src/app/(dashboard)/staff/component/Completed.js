"use client";
import React, { useState, useEffect } from "react";
import { PiEyesDuotone, PiCheckCircle } from "react-icons/pi";
import { MdVisibility, MdReceipt, MdCheckCircle } from "react-icons/md";
import { FiCheckCircle } from "react-icons/fi";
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
import { escapeHtml } from "../../components/escapeHtml";

const Completed = () => {
  const [orders, setOrders] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortOption, setSortOption] = useState("Newest");
  const [loading, setLoading] = useState(true); // true so the first paint shows the loading rows, not "no data"
  const [error, setError] = useState(null);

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
      } else if (sortType === "Order number ascending") {
        return (a.order_number || "").localeCompare(b.order_number || "");
      } else if (sortType === "Order number descending") {
        return (b.order_number || "").localeCompare(a.order_number || "");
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

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/orders?status=completed&limit=100`, {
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
      console.log("Fetched completed orders:", data);
      
      // Transform and sort orders - handle proper backend structure
      const transformedOrders = (data.orders || data)
        .filter(order => order.order_status === "completed")
        .map(order => ({
          ...order,
          formattedDate: formatDateTime(order.created_at),
          formattedTotal: `${parseFloat(order.total_price || 0).toFixed(2)}`,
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
          <strong>${escapeHtml(item.product_size?.product?.name || 'Unknown Product')}</strong><br>
          <small>Size: ${escapeHtml(item.product_size?.size === 'none' ? 'Standard' : (item.product_size?.size || 'Standard'))} | Quantity: ${escapeHtml(item.quantity)}</small><br>
          <small>Sugar Level: ${escapeHtml(sugarLevelLabels[item.sugar_level] || item.sugar_level || 'Regular')}</small><br>
          ${item.toppings?.length > 0 ? `<small>Toppings: ${escapeHtml(item.toppings.map(t => t.topping?.name).join(', '))}</small><br>` : ''}
          <small>Unit Price: ${parseFloat(item.unit_price || 0).toFixed(2)}</small>
        </div>
      `).join('') || '<p>No items found</p>';

      Swal.fire({
        titleText: `Order ${order.order_number || 'N/A'} - Completed`,
        html: `
          <div style="text-align: left;">
            <p><strong>Customer:</strong> ${escapeHtml(order.customer_name || order.user?.name || order.user?.username || 'Guest')}</p>
            <p><strong>Order Number:</strong> ${escapeHtml(order.order_number || 'N/A')}</p>
            <p><strong>Date:</strong> ${escapeHtml(formatDateTime(order.created_at))}</p>
            <p><strong>Status:</strong> <span style="background: #D1FAE5; color: #047857; padding: 2px 8px; border-radius: 12px; font-size: 12px;">✓ Completed</span></p>
            <p><strong>Total:</strong> ${parseFloat(order.total_price || 0).toFixed(2)}</p>
            <hr style="margin: 16px 0;">
            <h4>Order Items:</h4>
            ${itemsHtml}
            <hr style="margin: 16px 0;">
            <p style="color: #047857;"><strong>✓ This order has been completed and delivered.</strong></p>
          </div>
        `,
        width: '600px',
        confirmButtonText: 'Close',
        confirmButtonColor: '#10B981',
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

  const generateReceipt = async (orderId) => {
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

      // Calculate totals - handle backend structure properly
      const items = order.order_items || order.orderItems || [];
      const subtotal = items.reduce((sum, item) => sum + (parseFloat(item.unit_price) * item.quantity), 0);
      const tax = subtotal * 0.1; // 10% tax example
      const total = order.total_price || (subtotal + tax);

      // Generate receipt HTML
      const receiptHtml = `
        <div style="font-family: 'Courier New', monospace; max-width: 300px; margin: 0 auto; background: white; padding: 20px; border: 1px solid #ddd;">
          <div style="text-align: center; border-bottom: 2px dashed #333; padding-bottom: 10px; margin-bottom: 15px;">
            <h2 style="margin: 0; font-size: 18px;">COFFEE SHOP</h2>
            <p style="margin: 5px 0; font-size: 12px;">Thank you for your order!</p>
          </div>
          
          <div style="margin-bottom: 15px;">
            <p style="margin: 2px 0;"><strong>Order Number:</strong> ${escapeHtml(order.order_number || 'N/A')}</p>
            <p style="margin: 2px 0;"><strong>Date:</strong> ${escapeHtml(formatDateTime(order.created_at))}</p>
            <p style="margin: 2px 0;"><strong>Customer:</strong> ${escapeHtml(order.customer_name || order.user?.name || order.user?.username || 'Guest')}</p>
          </div>

          <div style="border-bottom: 1px dashed #333; padding-bottom: 10px; margin-bottom: 10px;">
            ${items.map(item => `
              <div style="margin-bottom: 8px;">
                <div style="display: flex; justify-content: space-between;">
                  <span style="font-weight: bold;">${escapeHtml(item.product_size?.product?.name || 'Unknown')}</span>
                  <span>${(parseFloat(item.unit_price) * item.quantity).toFixed(2)}</span>
                </div>
                <div style="font-size: 11px; color: #666;">
                  ${escapeHtml(item.product_size?.size === 'none' ? 'Standard' : (item.product_size?.size || 'Standard'))} x ${escapeHtml(item.quantity)}
                  <br>Sugar: ${escapeHtml(sugarLevelLabels[item.sugar_level] || item.sugar_level || 'Regular')}
                  ${item.toppings?.length > 0 ? `<br>+ ${escapeHtml(item.toppings.map(t => t.topping?.name).join(', '))}` : ''}
                </div>
              </div>
            `).join('') || '<p>No items</p>'}
          </div>

          <div style="margin-bottom: 15px;">
            <div style="display: flex; justify-content: space-between;">
              <span>Subtotal:</span>
              <span>${subtotal.toFixed(2)}</span>
            </div>
            <div style="display: flex; justify-content: space-between;">
              <span>Tax (10%):</span>
              <span>${tax.toFixed(2)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; font-weight: bold; border-top: 1px solid #333; padding-top: 5px; margin-top: 5px;">
              <span>TOTAL:</span>
              <span>${parseFloat(total).toFixed(2)}</span>
            </div>
          </div>

          <div style="text-align: center; border-top: 2px dashed #333; padding-top: 10px; font-size: 11px;">
            <p style="margin: 5px 0;">Status: COMPLETED ✓</p>
            <p style="margin: 5px 0;">Thank you for your business!</p>
            <p style="margin: 5px 0;">Please come again!</p>
          </div>
        </div>
      `;

      Swal.fire({
        title: 'Order Receipt',
        html: receiptHtml,
        width: '400px',
        showCancelButton: true,
        confirmButtonText: 'Print Receipt',
        cancelButtonText: 'Close',
        confirmButtonColor: '#10B981',
        cancelButtonColor: '#6B7280',
      }).then((result) => {
        if (result.isConfirmed) {
          // Create a new window for printing
          const printWindow = window.open('', '_blank');
          printWindow.document.write(`
            <html>
              <head><title>Order Receipt ${escapeHtml(order.order_number || 'N/A')}</title></head>
              <body style="margin: 0; padding: 20px;">
                ${receiptHtml}
                <script>window.print(); window.close();</script>
              </body>
            </html>
          `);
          printWindow.document.close();
        }
      });

    } catch (error) {
      console.error('Error generating receipt:', error);
      Swal.fire({
        title: 'Error!',
        text: 'Failed to generate receipt',
        icon: 'error',
        confirmButtonText: 'OK',
      });
    }
  };

  // Filter orders
  const filteredOrders = orders.filter((order) =>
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
    <OrderStatusBadge status="completed" icon={MdCheckCircle} />
  );

  const renderActions = (order) => (
    <div className="inline-flex items-center gap-2">
      <button onClick={() => viewOrderDetails(order.id)} className="btn-outline btn-sm" disabled={loading}>
        <MdVisibility className="h-4 w-4" />
        View
      </button>
      <button onClick={() => generateReceipt(order.id)} className="btn-secondary btn-sm" disabled={loading}>
        <MdReceipt className="h-4 w-4" />
        Receipt
      </button>
    </div>
  );

  return (
    <div>
      <PageHeader title="Completed orders" icon={FiCheckCircle} count={isFirstLoad ? undefined : filteredOrders.length}>
        <SearchInput
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search order or customer"
        />
        <SortSelect value={sortOption} onChange={handleSortChange} options={["Newest", "Oldest", "Order number ascending", "Order number descending", "Amount High-Low", "Amount Low-High"]} />
        <RefreshButton onClick={fetchOrders} loading={loading} />
      </PageHeader>

      {error ? (
        <ErrorState message={error} onRetry={fetchOrders} />
      ) : isFirstLoad ? (
        <TableSkeleton columns={7} />
      ) : filteredOrders.length === 0 ? (
        <EmptyState
          icon={FiCheckCircle}
          title={orders.length === 0 ? "No completed orders yet" : "No matching orders"}
          message={orders.length === 0 ? "Finished orders and their receipts will show up here." : "Try a different order number or customer name."}
        />
      ) : (
        <>
          {/* Table, large screens */}
          <TableCard className={`hidden lg:block ${loading ? "opacity-60" : ""}`}>
            <table className="data-table">
              <thead>
                <tr>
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
                      {order.order_number || 'N/A'}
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

export default Completed;