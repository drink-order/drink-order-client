"use client";

import { useState } from "react";
import Swal from "sweetalert2";
import { useNotificationContext } from "../context/NotificationContext";
import { handleGuestSessionResponse } from "../../utils/guestSession";

export default function CancelOrderButton({ orderId, onCancelled }) {
  const { refreshData } = useNotificationContext();
  const [cancelling, setCancelling] = useState(false);

  const cancelOrder = async () => {
    if (cancelling) return;
    setCancelling(true);

    try {
      const confirm = await Swal.fire({
        title: "Cancel this order?",
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Cancel order",
        cancelButtonText: "Keep order",
        confirmButtonColor: "#5D4435",
      });
      if (!confirm.isConfirmed) return;

      const token = localStorage.getItem("auth_token");
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/orders/${orderId}/cancel`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        credentials: "include",
      });

      if (await handleGuestSessionResponse(response, token)) return;

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to cancel your order.");

      onCancelled(data.order);
      void refreshData();
    } catch (error) {
      await Swal.fire({
        title: "Couldn’t cancel your order",
        text: error.message,
        icon: "error",
        confirmButtonColor: "#5D4435",
      });
    } finally {
      setCancelling(false);
    }
  };

  return (
    <button type="button" onClick={cancelOrder} disabled={cancelling} className="btn-outline w-full text-red-700">
      {cancelling ? "Cancelling…" : "Cancel order"}
    </button>
  );
}
