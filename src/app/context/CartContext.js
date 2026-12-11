"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { getCartLineId, getCartTotal } from "../../utils/cart";

const CartContext = createContext();
const storageKey = "drink_cart";

export const CartProvider = ({ children }) => {
  const [savedCart, setSavedCart] = useState(null);
  const cart = savedCart || [];

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey));
      setSavedCart(Array.isArray(stored) ? stored : []);
    } catch {
      setSavedCart([]);
    }
  }, []);

  useEffect(() => {
    if (savedCart !== null) localStorage.setItem(storageKey, JSON.stringify(savedCart));
  }, [savedCart]);

  const addToCart = (line) => {
    const id = getCartLineId(line);
    setSavedCart(previous => {
      const current = previous || [];
      if (!current.some(item => getCartLineId(item) === id)) {
        return [...current, line];
      }

      return current.map(item => getCartLineId(item) === id
        ? { ...line, quantity: item.quantity + line.quantity }
        : item);
    });
  };

  const updateQuantity = (id, quantity) => {
    if (!Number.isSafeInteger(quantity) || quantity < 1) return;
    setSavedCart(current => (current || []).map(item => getCartLineId(item) === id ? { ...item, quantity } : item));
  };

  const removeFromCart = (id) => setSavedCart(current => (current || []).filter(item => getCartLineId(item) !== id));

  const clearCart = () => setSavedCart([]);

  const total = getCartTotal(cart);
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        cart,
        count,
        total,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        setCart: setSavedCart,
        calculateTotal: () => total,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
