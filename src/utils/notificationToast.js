import { escapeHtml } from "../app/(dashboard)/components/escapeHtml.js";

const ICONS = {
  order: "🛍️",
  system: "⚙️",
  promotion: "🎉",
};

// Markup for the pop-up toast. The title and message come from the server,
// so they are escaped before going into innerHTML.
export function notificationToastHtml(notification) {
  const icon = ICONS[notification?.type] ?? "📢";

  return `
      <div class="flex items-start space-x-3">
        <div class="text-2xl flex-shrink-0">${icon}</div>
        <div class="flex-1 min-w-0">
          <h4 class="font-semibold text-gray-900 text-sm leading-tight">${escapeHtml(notification?.title)}</h4>
          <p class="text-gray-600 text-sm mt-1 leading-tight">${escapeHtml(notification?.message)}</p>
          <div class="flex space-x-2 mt-3">
            <button class="text-xs bg-primary text-secondary px-3 py-1 rounded hover:bg-primary-dark transition-colors" onclick="window.location.href='/notification'">
              View
            </button>
            <button class="text-xs bg-gray-300 text-gray-700 px-3 py-1 rounded hover:bg-gray-400 transition-colors" onclick="this.closest('.custom-notification-toast').remove()">
              Dismiss
            </button>
          </div>
        </div>
        <button class="text-gray-400 hover:text-gray-600 flex-shrink-0" onclick="this.closest('.custom-notification-toast').remove()">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
          </svg>
        </button>
      </div>
    `;
}
