"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export interface CartItem {
  menuId: string;
  name: string;
  price: number;
  imageUrl: string;
  quantity: number;
  notes?: string;
}

interface CartContextValue {
  items: CartItem[];
  totalItems: number;
  totalAmount: number;
  hydrated: boolean;
  addItem: (item: Omit<CartItem, "quantity" | "notes">) => void;
  updateQty: (menuId: string, delta: number) => void;
  setItemNotes: (menuId: string, notes: string) => void;
  removeItem: (menuId: string) => void;
  clearCart: () => void;
  getQty: (menuId: string) => number;
}

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "manista_food_bali_cart_v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setItems(parsed);
        }
      }
    } catch {
      // ignore storage errors
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore
    }
  }, [items, hydrated]);

  const addItem = (item: Omit<CartItem, "quantity" | "notes">) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.menuId === item.menuId);
      if (existing) {
        return prev.map((i) =>
          i.menuId === item.menuId ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { ...item, quantity: 1, notes: "" }];
    });
  };

  const updateQty = (menuId: string, delta: number) => {
    setItems((prev) =>
      prev
        .map((i) =>
          i.menuId === menuId ? { ...i, quantity: i.quantity + delta } : i
        )
        .filter((i) => i.quantity > 0)
    );
  };

  const setItemNotes = (menuId: string, notes: string) => {
    setItems((prev) =>
      prev.map((i) => (i.menuId === menuId ? { ...i, notes } : i))
    );
  };

  const removeItem = (menuId: string) => {
    setItems((prev) => prev.filter((i) => i.menuId !== menuId));
  };

  const clearCart = () => {
    setItems([]);
  };

  const getQty = (menuId: string) => {
    return items.find((i) => i.menuId === menuId)?.quantity ?? 0;
  };

  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
  const totalAmount = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        totalItems,
        totalAmount,
        hydrated,
        addItem,
        updateQty,
        setItemNotes,
        removeItem,
        clearCart,
        getQty,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}

