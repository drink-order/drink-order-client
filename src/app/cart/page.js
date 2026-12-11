"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { HiArrowLeft, HiTrash } from "react-icons/hi";
import CounterInput from "../components/CounterInput";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import useOrderLocation from "../../hooks/useOrderLocation";
import { getCartLineId, getCartLineTotal } from "../../utils/cart";
import { handleGuestSessionResponse, unauthenticatedPath } from "../../utils/guestSession";

export default function Cart() {
  const { user, loading: authLoading } = useAuth();
  const { cart, total, updateQuantity, removeFromCart, clearCart } = useCart();
  const { canOrder, loading: locationLoading, error: locationError, checkLocation } = useOrderLocation(user?.role, cart.length > 0);
  const router = useRouter();
  const isGuest = user?.role === "guest";
  const [pickupName, setPickupName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [existingOrder, setExistingOrder] = useState(null);

  useEffect(() => {
    if (!authLoading && !user) router.replace(unauthenticatedPath());
  }, [authLoading, user, router]);

  useEffect(() => {
    if (isGuest) setPickupName(localStorage.getItem("guest_pickup_name") || "");
  }, [isGuest]);

  const handlePickupName = (event) => {
    setPickupName(event.target.value);
    localStorage.setItem("guest_pickup_name", event.target.value);
  };

  const placeOrder = async (event) => {
    event.preventDefault();
    if (submitting || !user || !cart.length || !canOrder) return;
    setError("");
    setExistingOrder(null);

    const orderData = {
      items: cart.map(line => ({
        product_size_id: line.sizeId,
        quantity: line.quantity,
        sugar_level: line.sugarLevel,
        toppings: line.toppings.map(topping => ({ topping_id: topping.id })),
      })),
    };

    if (isGuest) {
      orderData.session_id = localStorage.getItem("session_id");
      orderData.table_number = localStorage.getItem("table_number");
      if (!orderData.session_id || !orderData.table_number) {
        setError("Session information is missing. Please refresh and try again.");
        return;
      }
      orderData.customer_name = pickupName.trim() || user.name || "Guest Customer";
    }

    setSubmitting(true);
    try {
      const token = localStorage.getItem("auth_token");
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/orders`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(orderData),
      });

      if (await handleGuestSessionResponse(response, token)) return;

      const data = await response.json();
      if (!response.ok) {
        if (response.status === 409) setExistingOrder(data.existing_order);
        throw new Error(data.message || "Failed to place your order. Please try again.");
      }

      clearCart();
      router.push(`/OrderSuc?orderId=${data.order.id}&status=${data.order.order_status}`);
    } catch (error) {
      setError(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading || !user) {
    return <div className="spinner mx-auto mt-16 h-10 w-10" role="status" aria-label="Loading cart" />;
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 pt-6 pb-28">
      <div className="mx-auto max-w-md space-y-4">
        <Link href="/" className="btn-ghost">
          <HiArrowLeft aria-hidden="true" /> Back to drinks
        </Link>
        <h1 className="page-title">Your cart</h1>

        {cart.length === 0 ? (
          <p className="surface p-5 text-gray-600">Your cart is empty.</p>
        ) : (
          <form onSubmit={placeOrder}>
            <fieldset disabled={submitting} className="min-w-0 space-y-4">
              <ul className="space-y-3">
                {cart.map(line => {
                  const id = getCartLineId(line);
                  return (
                    <li key={id} className="surface p-4">
                      <div className="flex items-start gap-3">
                        <Image
                          src={line.image || "/default-drink.jpg"}
                          alt=""
                          width={56}
                          height={56}
                          unoptimized
                          className="h-14 w-14 rounded-xl object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <h2 className="font-semibold text-gray-900">{line.title}</h2>
                          <p className="text-sm capitalize text-gray-600">{line.sizeLabel} · {line.sugarLevel} sugar</p>
                          {line.toppings.length > 0 && (
                            <p className="text-sm text-gray-600">{line.toppings.map(topping => topping.name).join(", ")}</p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(id)}
                          aria-label={`Remove ${line.title}`}
                          className="icon-btn"
                        >
                          <HiTrash className="h-5 w-5" aria-hidden="true" />
                        </button>
                      </div>
                      <div className="mt-3 flex items-center justify-between">
                        <CounterInput
                          value={line.quantity}
                          max={Number.MAX_SAFE_INTEGER}
                          onChange={quantity => updateQuantity(id, quantity)}
                        />
                        <span className="font-semibold text-secondary">${getCartLineTotal(line).toFixed(2)}</span>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {isGuest && (
                <div className="surface p-4">
                  <label htmlFor="pickup-name" className="field-label">Name for pickup <span className="font-normal text-gray-500">(optional)</span></label>
                  <input id="pickup-name" name="pickupName" className="field" type="text" maxLength={50} value={pickupName} onChange={handlePickupName} />
                </div>
              )}

              <div className="surface space-y-3 p-4">
                <div className="flex justify-between font-semibold text-gray-900">
                  <span>Total</span>
                  <span className="text-lg text-secondary">${total.toFixed(2)}</span>
                </div>
                {!canOrder && (
                  <div className="space-y-2 text-sm text-gray-600" aria-live="polite">
                    <p>{locationLoading ? "Checking your location…" : locationError || "Verify your location to place an order."}</p>
                    {!locationLoading && (
                      <button type="button" onClick={checkLocation} className="btn-outline">Check location</button>
                    )}
                  </div>
                )}
                {error && (
                  <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">
                    <p>{error}</p>
                    {existingOrder?.id && (
                      <Link
                        href={`/OrderSuc?orderId=${existingOrder.id}&status=${existingOrder.order_status}`}
                        className="mt-2 inline-block font-semibold underline"
                      >
                        View order {existingOrder.order_number}
                      </Link>
                    )}
                  </div>
                )}
                <button type="submit" disabled={!canOrder || submitting} className="btn-primary btn-lg w-full">
                  {submitting ? "Placing order…" : "Place order"}
                </button>
              </div>
            </fieldset>
          </form>
        )}
      </div>
    </main>
  );
}
