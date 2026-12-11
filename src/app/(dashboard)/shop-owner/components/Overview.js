"use client";
import React, { useState, useEffect } from "react";
import { FaUsers, FaMugHot, FaCheckCircle, FaDollarSign } from "react-icons/fa";
import { HiChartPie } from "react-icons/hi";
import { PageHeader, EmptyState, ErrorState, OrderStatusBadge } from "../../components/DashboardUI";

const Overview = () => {
  const [dashboardData, setDashboardData] = useState({
    staff_count: 0,
    products: { total: 0, available: 0 },
    orders: { completed: 0 },
    revenue: { total: 0 },
    popular_products: [],
    recent_orders: [],
    chart_data: { orders_by_date: [] }
  });
  const [timeFrame, setTimeFrame] = useState("day");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [singleDate, setSingleDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);

  // Helper function to get period label
  const getPeriodLabel = () => {
    switch(timeFrame) {
      case 'day': return 'Today';
      case 'week': return 'This week';
      case 'month': return 'This month';
      case 'year': return 'This year';
      case 'single': return `On ${singleDate}`;
      case 'custom': return `${startDate} to ${endDate}`;
      default: return '';
    }
  };

  useEffect(() => {
   const controller = new AbortController();
   const fetchDashboardData = async () => {
     try {
       setLoading(true);
       setError(null);

       const token = localStorage.getItem("auth_token");

       // Determine the actual period and dates to send to the backend
       let periodToSend = timeFrame;
       let startParam = startDate;
       let endParam = endDate;

       if (timeFrame === 'single' && singleDate) {
         // When 'single' is selected, treat it as a custom range for the backend
         periodToSend = 'custom';
         startParam = singleDate;
         endParam = singleDate;
       }

       let url = `${process.env.NEXT_PUBLIC_API_URL}/dashboard?period=${periodToSend}`;

       if (periodToSend === 'custom' && startParam && endParam) {
         url += `&start_date=${startParam}&end_date=${endParam}`;
       }
       // The 'else if' for singleDate is no longer needed here as it's handled by 'custom'

       const res = await fetch(url, {
         method: "GET",
         headers: {
           "Authorization": `Bearer ${token}`,
           "Accept": "application/json",
           "Content-Type": "application/json",
         },
         credentials: "include",
         signal: controller.signal,
       });

       if (!res.ok) {
         throw new Error(`Failed to fetch dashboard data: ${res.statusText}`);
       }

       const data = await res.json();
       if (!controller.signal.aborted) setDashboardData(data);
     } catch (error) {
       if (controller.signal.aborted) return;
       console.error("Error fetching dashboard data:", error);
       setError(error.message);
     } finally {
       if (!controller.signal.aborted) setLoading(false);
     }
   };

    // Only fetch if we have required dates for custom/single periods
    // This condition needs to be adjusted slightly to account for the new logic
    if (timeFrame === 'custom' && (!startDate || !endDate)) {
      return;
    }
    // If timeFrame is 'single', we still need singleDate
    if (timeFrame === 'single' && !singleDate) {
        return;
    }


    fetchDashboardData();
    return () => controller.abort();
  }, [timeFrame, startDate, endDate, singleDate, retryCount]);

  const periodLabel = timeFrame === 'all' ? 'All time' : getPeriodLabel();

  const dailyRevenue = dashboardData.chart_data.orders_by_date;
  const maxDailyRevenue = dailyRevenue.reduce((max, day) => Math.max(max, Number(day.revenue)), 0);
  const completedOrders = Number(dashboardData.orders.completed);
  const totalRevenue = Number(dashboardData.revenue.total || 0);
  const averageOrderValue = completedOrders > 0 ? totalRevenue / completedOrders : 0;

  const stats = [
    {
      label: "Staff",
      value: dashboardData.staff_count,
      note: "Team members",
      icon: FaUsers,
    },
    {
      label: "Products",
      value: dashboardData.products.total,
      note: `${dashboardData.products.available} available`,
      icon: FaMugHot,
    },
    {
      label: "Completed orders",
      value: dashboardData.orders.completed,
      note: periodLabel,
      icon: FaCheckCircle,
    },
    {
      label: "Revenue",
      value: `$${totalRevenue.toFixed(2)}`,
      note: periodLabel,
      icon: FaDollarSign,
      highlight: true,
    },
    {
      label: "Average order value",
      value: `$${averageOrderValue.toFixed(2)}`,
      note: periodLabel,
      icon: FaDollarSign,
    },
  ];

  return (
    <div>
      <PageHeader title="Overview" icon={HiChartPie}>
        <select
          value={timeFrame}
          onChange={(e) => setTimeFrame(e.target.value)}
          className="field w-full sm:w-auto"
          aria-label="Time period"
        >
          <option value="day">Today</option>
          <option value="week">This Week</option>
          <option value="month">This Month</option>
          <option value="year">This Year</option>
          <option value="all">All Time</option>
          <option value="single">Single Date</option>
          <option value="custom">Custom Range</option>
        </select>

        {/* Single Date Picker */}
        {timeFrame === 'single' && (
          <input
            type="date"
            value={singleDate}
            onChange={(e) => setSingleDate(e.target.value)}
            className="field w-full sm:w-auto"
            aria-label="Date"
          />
        )}

        {/* Custom Date Range Pickers */}
        {timeFrame === 'custom' && (
          <div className="flex w-full items-center gap-2 sm:w-auto">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="field"
              aria-label="Start date"
            />
            <span className="text-sm text-gray-400">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="field"
              aria-label="End date"
            />
          </div>
        )}
      </PageHeader>

      {/* Show message for incomplete custom/single selection */}
      {timeFrame === 'custom' && (!startDate || !endDate) && (
        <p className="mb-4 rounded-xl bg-primary-soft px-4 py-2.5 text-sm text-primary-ink">Please select both start and end dates.</p>
      )}
      {timeFrame === 'single' && !singleDate && (
        <p className="mb-4 rounded-xl bg-primary-soft px-4 py-2.5 text-sm text-primary-ink">Please select a date.</p>
      )}

      {error ? (
        <ErrorState message={`Error: ${error}`} onRetry={() => setRetryCount((count) => count + 1)} />
      ) : (
        <>
          {/* Main Stats Grid */}
          <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {stats.map(({ label, value, note, icon: Icon, highlight }) => (
              <div key={label} className={`stat-card ${highlight ? "border-primary-light bg-primary-soft" : ""}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="stat-label">{label}</p>
                    {loading ? (
                      <span className="skeleton mt-2 block h-7 w-20" />
                    ) : (
                      <p className={`stat-value ${highlight ? "text-secondary" : ""}`}>{value}</p>
                    )}
                  </div>
                  <span className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl ${highlight ? "bg-primary text-secondary" : "bg-primary-soft text-primary-ink"}`}>
                    <Icon className="h-5 w-5" />
                  </span>
                </div>
                <p className="mt-2 truncate text-xs text-gray-500">{note}</p>
              </div>
            ))}
          </div>

          <div className="surface mb-6 p-5">
            <h3 className="section-title mb-4">Daily revenue</h3>
            {loading ? (
              <span className="skeleton block h-44 w-full" />
            ) : dailyRevenue.length > 0 ? (
              <div className="overflow-x-auto">
                <div className="flex w-max min-w-full gap-3 pb-2">
                  {dailyRevenue.map(({ date, count, revenue }) => (
                    <div key={date} className="w-20 flex-none text-center text-xs tabular-nums text-gray-600">
                      <p className="font-medium text-secondary">${Number(revenue).toFixed(2)}</p>
                      <div className="mt-1 flex h-32 items-end border-b border-gray-200" aria-hidden="true">
                        <div
                          className="w-full rounded-t-md bg-primary"
                          style={{ height: `${maxDailyRevenue > 0 ? Number(revenue) / maxDailyRevenue * 100 : 0}%` }}
                        />
                      </div>
                      <time dateTime={date} className="mt-1 block">{date}</time>
                      <p>{count} {Number(count) === 1 ? "order" : "orders"}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <EmptyState title="No orders in this period" />
            )}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Popular Products */}
            <div className="surface p-5">
              <h3 className="section-title mb-4">Popular products</h3>
              {loading ? (
                <div className="space-y-3">
                  {[0, 1, 2, 3].map((n) => (
                    <span key={n} className="skeleton block h-5 w-full" />
                  ))}
                </div>
              ) : dashboardData.popular_products.length > 0 ? (
                <ol className="space-y-2">
                  {dashboardData.popular_products.map((product, index) => (
                    <li key={product.id} className="flex items-center justify-between gap-3 rounded-xl px-2 py-1.5 hover:bg-primary-soft">
                      <span className="flex min-w-0 items-center gap-3">
                        <span className={`flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold ${index === 0 ? "bg-primary text-secondary" : "bg-gray-100 text-gray-600"}`}>
                          {index + 1}
                        </span>
                        <span className="truncate font-medium text-gray-900">{product.name}</span>
                      </span>
                      <span className="whitespace-nowrap text-sm tabular-nums text-gray-500">{product.total_quantity} sold</span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="py-8 text-center text-sm text-gray-500">No sales in this period yet.</p>
              )}
            </div>

            {/* Recent Orders */}
            <div className="surface p-5">
              <h3 className="section-title mb-4">Recent orders</h3>
              {loading ? (
                <div className="space-y-3">
                  {[0, 1, 2, 3].map((n) => (
                    <span key={n} className="skeleton block h-9 w-full" />
                  ))}
                </div>
              ) : dashboardData.recent_orders.length > 0 ? (
                <ul className="divide-y divide-gray-100">
                  {dashboardData.recent_orders.map((order) => (
                    <li key={order.id} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <p className="font-medium text-gray-900">Order {order.order_number || 'N/A'}</p>
                        <p className="truncate text-sm text-gray-500">{order.customer_name || 'Guest'}</p>
                      </div>
                      <div className="flex flex-shrink-0 flex-col items-end gap-1">
                        <span className="font-semibold tabular-nums text-gray-900">${order.total_price}</span>
                        <OrderStatusBadge status={order.order_status} />
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="py-8 text-center text-sm text-gray-500">No recent orders.</p>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Overview;