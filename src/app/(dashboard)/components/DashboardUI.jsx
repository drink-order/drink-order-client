"use client";
import React from "react";
import { FaCoffee, FaUser } from "react-icons/fa";
import { HiSearch, HiRefresh, HiExclamationCircle } from "react-icons/hi";

/*
  Shared building blocks for the admin, shop owner and staff dashboards,
  so the three look like one app with the customer screens. They only
  handle layout and styling; each dashboard keeps its own data and logic.
*/

function ProfileAvatar({ avatar, size = "h-10 w-10" }) {
  return avatar ? (
    <img src={avatar} alt="" className={`${size} flex-shrink-0 rounded-full object-cover ring-2 ring-white`} />
  ) : (
    <span className={`${size} flex flex-shrink-0 items-center justify-center rounded-full bg-primary-soft text-secondary`}>
      <FaUser className="h-4 w-4" />
    </span>
  );
}

/**
 * Page frame with the side navigation.
 * On large screens the navigation is a fixed sidebar. On phones and
 * tablets it becomes a top bar with a row of tabs that scrolls sideways.
 *
 * @param {{
 *   brand?: string,
 *   brandSubtitle?: string,
 *   navItems?: Array<{ key: string, label: string, icon?: any }>,
 *   activeTab?: string,
 *   onTabChange?: (tab: string) => void,
 *   profile?: { name: string, role?: string, avatar?: string } | null,
 *   greeting?: string,
 *   description?: string,
 *   children?: any,
 * }} props
 */
export function DashboardShell({
  brand = "",
  brandSubtitle = "",
  navItems = [],
  activeTab = "",
  onTabChange = (_tab) => {},
  profile = null,
  greeting = "",
  description = "",
  children = null,
}) {
  const profileActive = activeTab === "profile";

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sidebar, large screens */}
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r border-gray-100 bg-white lg:flex">
        <div className="flex items-center gap-3 border-b border-gray-100 px-5 py-5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-secondary">
            <FaCoffee className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="truncate font-bold text-gray-900">{brand}</p>
            {brandSubtitle && <p className="truncate text-xs text-gray-500">{brandSubtitle}</p>}
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <ul className="space-y-1">
            {navItems.map(({ key, label, icon: Icon }) => (
              <li key={key}>
                <button
                  type="button"
                  onClick={() => onTabChange(key)}
                  className={`nav-item ${activeTab === key ? "nav-item-active" : ""}`}
                  aria-current={activeTab === key ? "page" : undefined}
                >
                  {Icon && <Icon className="h-5 w-5 flex-shrink-0" />}
                  <span className="truncate">{label}</span>
                </button>
              </li>
            ))}
          </ul>
        </nav>

        {profile && (
          <div className="border-t border-gray-100 p-3">
            <button
              type="button"
              onClick={() => onTabChange("profile")}
              className={`nav-item py-2 ${profileActive ? "nav-item-active" : ""}`}
              aria-current={profileActive ? "page" : undefined}
            >
              <ProfileAvatar avatar={profile.avatar} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{profile.name}</span>
                <span className="block truncate text-xs opacity-75">{profile.role}</span>
              </span>
            </button>
          </div>
        )}
      </aside>

      {/* Top bar, phones and tablets */}
      <header className="sticky top-0 z-20 border-b border-gray-100 bg-white lg:hidden">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-primary text-secondary">
              <FaCoffee className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-gray-900">{brand}</p>
              {brandSubtitle && <p className="truncate text-xs text-gray-500">{brandSubtitle}</p>}
            </div>
          </div>
          {profile && (
            <button
              type="button"
              onClick={() => onTabChange("profile")}
              className={`flex-shrink-0 rounded-full ${profileActive ? "ring-2 ring-primary ring-offset-2" : ""}`}
              aria-label="Profile"
            >
              <ProfileAvatar avatar={profile.avatar} size="h-9 w-9" />
            </button>
          )}
        </div>
        <nav className="flex gap-2 overflow-x-auto px-4 pb-3">
          {navItems.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => onTabChange(key)}
              className={`chip inline-flex items-center gap-1.5 ${activeTab === key ? "chip-active" : ""}`}
              aria-current={activeTab === key ? "page" : undefined}
            >
              {Icon && <Icon className="h-4 w-4" />}
              {label}
            </button>
          ))}
        </nav>
      </header>

      {/* Main content */}
      <main className="lg:pl-64">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {(greeting || description) && (
            <div className="mb-6">
              {greeting && <p className="text-sm font-medium text-primary-ink">{greeting}</p>}
              {description && <p className="mt-0.5 text-sm text-gray-500">{description}</p>}
            </div>
          )}
          {children}
        </div>
      </main>
    </div>
  );
}

/** Title, optional count and description, with a toolbar that wraps on small screens. */
export function PageHeader({ title, icon: Icon = null, count = undefined, description = "", children = null }) {
  return (
    <div className="mb-5 flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
      <div className="min-w-0">
        <h1 className="page-title flex items-center gap-2">
          {Icon && <Icon className="h-6 w-6 text-primary-ink" />}
          <span className="truncate">{title}</span>
          {typeof count === "number" && <span className="badge-neutral">{count}</span>}
        </h1>
        {description && <p className="mt-1 text-sm text-gray-500">{description}</p>}
      </div>
      {children && (
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">{children}</div>
      )}
    </div>
  );
}

export function SearchInput({ value = "", onChange = (_e) => {}, placeholder = "Search...", className = "sm:w-64" }) {
  return (
    <div className={`relative w-full ${className}`}>
      <HiSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
      <input
        type="search"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="field pl-9"
      />
    </div>
  );
}

export function SortSelect({ value = "", onChange = (_e) => {}, options = [] }) {
  return (
    <select value={value} onChange={onChange} className="field w-full sm:w-auto" aria-label="Sort">
      {options.map((option) => (
        <option key={option} value={option}>
          Sort by: {option}
        </option>
      ))}
    </select>
  );
}

export function RefreshButton({ onClick = () => {}, loading = false, label = "Refresh" }) {
  return (
    <button type="button" onClick={onClick} disabled={loading} className="btn-outline w-full sm:w-auto" title="Refresh">
      <HiRefresh className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
      {label}
    </button>
  );
}

/** Card around a table. The table scrolls sideways inside it on narrow screens. */
export function TableCard({ children = null, className = "" }) {
  return (
    <div className={`table-card ${className}`}>
      <div className="table-scroll">{children}</div>
    </div>
  );
}

/** Placeholder rows shown while a table is loading. */
export function TableSkeleton({ columns = 5, rows = 5, className = "" }) {
  return (
    <TableCard className={className}>
      <table className="data-table" aria-busy="true">
        <thead>
          <tr>
            {Array.from({ length: columns }).map((_, i) => (
              <th key={i}>
                <span className="skeleton block h-3 w-16" />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, r) => (
            <tr key={r}>
              {Array.from({ length: columns }).map((_, c) => (
                <td key={c}>
                  <span className={`skeleton block h-4 ${c === 0 ? "w-10" : c % 2 ? "w-32" : "w-20"}`} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <span className="sr-only">Loading...</span>
    </TableCard>
  );
}

export function EmptyState({ icon: Icon = null, title = "", message = "", children = null }) {
  return (
    <div className="empty-state">
      {Icon && (
        <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-soft text-primary-ink">
          <Icon className="h-7 w-7" />
        </span>
      )}
      {title && <h3 className="section-title">{title}</h3>}
      {message && <p className="mt-1 max-w-sm text-sm text-gray-500">{message}</p>}
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}

export function ErrorState({ message = "", onRetry = null }) {
  return (
    <div className="surface flex flex-col items-start gap-3 border-red-100 bg-red-50 p-5 sm:flex-row sm:items-center">
      <HiExclamationCircle className="h-6 w-6 flex-shrink-0 text-red-500" />
      <p className="flex-1 text-sm text-red-700">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-danger btn-sm">
          <HiRefresh className="h-4 w-4" />
          Try again
        </button>
      )}
    </div>
  );
}

/** A date on one line with the time under it, muted. */
export function DateTimeCell({ value = null }) {
  if (!value) return <span className="text-gray-400">-</span>;
  const date = new Date(value);
  if (isNaN(date.getTime())) return <span className="text-gray-400">-</span>;
  return (
    <div className="whitespace-nowrap leading-tight">
      <div className="text-gray-800">{date.toLocaleDateString()}</div>
      <div className="text-xs text-gray-500">
        {date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
      </div>
    </div>
  );
}

const ROLE_BADGES = {
  admin: "badge-brand",
  shop_owner: "badge-warning",
  shopOwner: "badge-warning",
  staff: "badge-success",
};

export function RoleBadge({ role = "" }) {
  return (
    <span className={`${ROLE_BADGES[role] || "badge-neutral"} capitalize`}>
      {role ? String(role).replace("_", " ") : "unknown"}
    </span>
  );
}

const ORDER_STATUS = {
  pending: { label: "Pending", className: "badge-neutral" },
  preparing: { label: "Preparing", className: "badge-warning" },
  ready_for_pickup: { label: "Ready for pickup", className: "badge-info" },
  completed: { label: "Completed", className: "badge-success" },
  cancelled: { label: "Cancelled", className: "badge-danger" },
};

export function OrderStatusBadge({ status = "", icon: Icon = null }) {
  const info = ORDER_STATUS[status] || { label: status || "Unknown", className: "badge-neutral" };
  return (
    <span className={`${info.className} gap-1 whitespace-nowrap`}>
      {Icon && <Icon className="h-3.5 w-3.5" />}
      {info.label}
    </span>
  );
}

export function AvailabilityBadge({ available = false }) {
  return (
    <span className={available ? "badge-success" : "badge-danger"}>
      {available ? "Available" : "Unavailable"}
    </span>
  );
}

export function AvailabilityToggle({ available = false, name = "", onToggle = () => {}, disabled = false }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={available}
      aria-label={`Availability for ${name}`}
      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
      onClick={onToggle}
      disabled={disabled}
    >
      <span aria-hidden="true" className={`inline-flex h-4 w-7 items-center rounded-full ${available ? "bg-primary" : "bg-gray-400"}`}>
        <span className={`h-3 w-3 rounded-full bg-white transition-transform ${available ? "translate-x-3.5" : "translate-x-0.5"}`} />
      </span>
      <AvailabilityBadge available={available} />
    </button>
  );
}
