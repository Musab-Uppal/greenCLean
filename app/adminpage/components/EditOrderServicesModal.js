"use client";

import React, { useState, useMemo } from "react";

export default function EditOrderServicesModal({
  order,
  items,
  setItems,
  services,
  categories,
  coupons,
  saving,
  onClose,
  onSave,
}) {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const filteredAvailableServices = useMemo(() => {
    const q = search.toLowerCase().trim();
    return (services || []).filter((s) => {
      const matchesCat =
        categoryFilter === "all" ||
        String(s.category_id) === String(categoryFilter);
      const matchesQuery =
        !q ||
        (s.name && s.name.toLowerCase().includes(q)) ||
        (s.category_name && s.category_name.toLowerCase().includes(q));
      return matchesCat && matchesQuery;
    });
  }, [services, search, categoryFilter]);

  const priceSummary = useMemo(() => {
    if (!order) return { subtotal: 0, discount: 0, finalTotal: 0 };
    const subtotal =
      Math.round(
        items.reduce((sum, it) => sum + (Number(it.price) || 0), 0) * 100
      ) / 100;

    let discount = 0;
    if (order.coupon_code) {
      const matchedCoupon = (coupons || []).find(
        (c) => c.code?.toUpperCase() === order.coupon_code.toUpperCase()
      );
      if (matchedCoupon) {
        if (matchedCoupon.discountType === "fixed") {
          discount = Math.min(Number(matchedCoupon.discountValue) || 0, subtotal);
        } else {
          discount =
            Math.round(
              ((subtotal * (Number(matchedCoupon.discountValue) || 0)) / 100) *
                100
            ) / 100;
        }
      } else if (order.discount_amount) {
        discount = Math.min(Number(order.discount_amount) || 0, subtotal);
      }
    }

    const finalTotal = Math.max(
      0,
      Math.round((subtotal - discount) * 100) / 100
    );
    return { subtotal, discount, finalTotal };
  }, [order, items, coupons]);

  if (!order) return null;

  const previousTotal = Number(order.total_amount ?? order.service_price ?? 0);
  const isPaidOnline =
    order.payment_method === "creditcard" && order.payment_status === "paid";

  const handleAddService = (svc) => {
    setItems((prev) => [
      ...prev,
      {
        key: `new-${svc.id}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        order_item_id: null,
        product_service_id: svc.id,
        service_name: svc.name,
        category_name: svc.category_name || "General",
        service_time: svc.time || "",
        price: Number(svc.price) || 0,
      },
    ]);
  };

  const handleRemoveItem = (keyToRemove) => {
    setItems((prev) => prev.filter((it) => it.key !== keyToRemove));
  };

  return (
    <div className="admin-modal-backdrop">
      <div className="admin-modal-window" style={{ maxWidth: "640px" }}>
        {/* Header */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            marginBottom: "16px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "10px",
                background: "rgba(16, 185, 129, 0.15)",
                border: "1px solid rgba(16, 185, 129, 0.35)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#34d399",
              }}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
              </svg>
            </div>
            <div>
              <h3
                style={{
                  margin: 0,
                  fontSize: "1.2rem",
                  fontWeight: 700,
                  color: "#f8fafc",
                }}
              >
                Edit Services — Order #{order.order_id}
              </h3>
              <span style={{ fontSize: "0.8rem", color: "#94a3b8" }}>
                Add or remove services; total price recalculates automatically
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            style={{
              background: "transparent",
              border: "none",
              color: "#64748b",
              cursor: "pointer",
              padding: "4px",
              borderRadius: "6px",
            }}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Order Info Summary */}
        <div
          style={{
            background: "rgba(2, 6, 23, 0.7)",
            border: "1px solid #1e293b",
            borderRadius: "10px",
            padding: "12px 14px",
            marginBottom: "14px",
            fontSize: "0.82rem",
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "10px",
          }}
        >
          <div>
            <span
              style={{
                color: "#64748b",
                fontSize: "0.72rem",
                textTransform: "uppercase",
                display: "block",
                fontWeight: 600,
              }}
            >
              Customer
            </span>
            <div
              style={{
                color: "#e2e8f0",
                fontWeight: 600,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {order.customer_email || "Customer"}
            </div>
            <div style={{ color: "#10b981", fontSize: "0.75rem", marginTop: "2px" }}>
              📞 {order.order_phone || "—"}
            </div>
          </div>
          <div>
            <span
              style={{
                color: "#64748b",
                fontSize: "0.72rem",
                textTransform: "uppercase",
                display: "block",
                fontWeight: 600,
              }}
            >
              Payment &amp; Status
            </span>
            <div style={{ color: "#e2e8f0", fontWeight: 600 }}>
              {order.payment_method === "creditcard"
                ? "💳 Stripe Card"
                : "💵 Pay Locally"}{" "}
              ({order.payment_status === "paid" ? "Paid" : "Pending"})
            </div>
            <div
              style={{
                color: "#fbbf24",
                fontSize: "0.75rem",
                fontWeight: 700,
                marginTop: "2px",
              }}
            >
              ● Status: Pending
            </div>
          </div>
        </div>

        {isPaidOnline && (
          <div
            style={{
              background: "rgba(245, 158, 11, 0.12)",
              border: "1px solid rgba(245, 158, 11, 0.35)",
              color: "#fbbf24",
              borderRadius: "8px",
              padding: "8px 12px",
              fontSize: "0.78rem",
              marginBottom: "14px",
            }}
          >
            Note: Customer already paid online via Stripe. Updating services here
            updates the admin order record and total, not the Stripe charge.
          </div>
        )}

        {/* Current Services in Order */}
        <div style={{ marginBottom: "16px" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "8px",
            }}
          >
            <label
              style={{
                fontSize: "0.82rem",
                fontWeight: 700,
                color: "#cbd5e1",
                textTransform: "uppercase",
                letterSpacing: "0.4px",
              }}
            >
              Order Services ({items.length})
            </label>
            {items.length === 0 && (
              <span style={{ fontSize: "0.76rem", color: "#f87171", fontWeight: 600 }}>
                Add at least 1 service to save
              </span>
            )}
          </div>

          <div
            style={{
              background: "rgba(2, 6, 23, 0.6)",
              border: "1px solid #1e293b",
              borderRadius: "10px",
              padding: "8px",
              maxHeight: "190px",
              overflowY: "auto",
              display: "flex",
              flexDirection: "column",
              gap: "6px",
            }}
          >
            {items.length === 0 ? (
              <div
                style={{
                  padding: "16px",
                  textAlign: "center",
                  color: "#64748b",
                  fontSize: "0.82rem",
                }}
              >
                No services selected. Use the catalog below to add services.
              </div>
            ) : (
              items.map((item) => (
                <div
                  key={item.key}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "10px",
                    padding: "8px 10px",
                    background: "rgba(15, 23, 42, 0.9)",
                    border: "1px solid #334155",
                    borderRadius: "8px",
                  }}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        fontWeight: 600,
                        fontSize: "0.86rem",
                        color: "#f8fafc",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {item.service_name}
                    </div>
                    <div style={{ fontSize: "0.74rem", color: "#94a3b8" }}>
                      {item.category_name}
                      {item.service_time ? ` · ${item.service_time}` : ""}
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      flexShrink: 0,
                    }}
                  >
                    <span
                      style={{
                        fontWeight: 700,
                        color: "#10b981",
                        fontSize: "0.88rem",
                      }}
                    >
                      £{Number(item.price || 0).toFixed(2)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(item.key)}
                      title="Remove service from order"
                      style={{
                        background: "rgba(239, 68, 68, 0.12)",
                        border: "1px solid rgba(239, 68, 68, 0.35)",
                        color: "#f87171",
                        borderRadius: "6px",
                        padding: "4px 8px",
                        fontSize: "0.74rem",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Add Service from Catalog */}
        <div style={{ marginBottom: "16px" }}>
          <label
            style={{
              display: "block",
              fontSize: "0.82rem",
              fontWeight: 700,
              color: "#cbd5e1",
              textTransform: "uppercase",
              letterSpacing: "0.4px",
              marginBottom: "8px",
            }}
          >
            Add Service from Catalog
          </label>

          <div
            style={{
              display: "flex",
              gap: "8px",
              marginBottom: "8px",
              flexWrap: "wrap",
            }}
          >
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search services..."
              style={{
                flex: 1,
                minWidth: "180px",
                padding: "8px 12px",
                background: "#020617",
                border: "1px solid #334155",
                borderRadius: "8px",
                color: "#f8fafc",
                fontSize: "0.84rem",
                outline: "none",
              }}
            />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              style={{
                padding: "8px 10px",
                background: "#020617",
                border: "1px solid #334155",
                borderRadius: "8px",
                color: "#f8fafc",
                fontSize: "0.84rem",
                cursor: "pointer",
                outline: "none",
              }}
            >
              <option value="all">All Categories</option>
              {(categories || []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div
            style={{
              background: "rgba(2, 6, 23, 0.5)",
              border: "1px solid #1e293b",
              borderRadius: "10px",
              padding: "6px",
              maxHeight: "180px",
              overflowY: "auto",
              display: "flex",
              flexDirection: "column",
              gap: "5px",
            }}
          >
            {filteredAvailableServices.length === 0 ? (
              <div
                style={{
                  padding: "14px",
                  textAlign: "center",
                  color: "#64748b",
                  fontSize: "0.82rem",
                }}
              >
                No matching services found.
              </div>
            ) : (
              filteredAvailableServices.map((svc) => (
                <div
                  key={svc.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "10px",
                    padding: "7px 10px",
                    background: "rgba(15, 23, 42, 0.65)",
                    border: "1px solid #1e293b",
                    borderRadius: "7px",
                  }}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        fontSize: "0.83rem",
                        fontWeight: 600,
                        color: "#e2e8f0",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {svc.name}
                    </div>
                    <div style={{ fontSize: "0.72rem", color: "#64748b" }}>
                      {svc.category_name}
                      {svc.time ? ` · ${svc.time}` : ""}
                    </div>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      flexShrink: 0,
                    }}
                  >
                    <span
                      style={{
                        fontSize: "0.84rem",
                        fontWeight: 600,
                        color: "#cbd5e1",
                      }}
                    >
                      £{Number(svc.price || 0).toFixed(2)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleAddService(svc)}
                      style={{
                        background: "rgba(16, 185, 129, 0.15)",
                        border: "1px solid rgba(16, 185, 129, 0.4)",
                        color: "#34d399",
                        borderRadius: "6px",
                        padding: "4px 10px",
                        fontSize: "0.76rem",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      + Add
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Price Recalculation Summary */}
        <div
          style={{
            background: "rgba(16, 185, 129, 0.08)",
            border: "1px solid rgba(16, 185, 129, 0.25)",
            borderRadius: "10px",
            padding: "12px 14px",
            marginBottom: "18px",
            display: "flex",
            flexDirection: "column",
            gap: "6px",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: "0.82rem",
              color: "#94a3b8",
            }}
          >
            <span>Services Subtotal ({items.length} item{items.length === 1 ? "" : "s"})</span>
            <span>£{priceSummary.subtotal.toFixed(2)}</span>
          </div>

          {order.coupon_code && (
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: "0.82rem",
                color: "#38bdf8",
              }}
            >
              <span>Coupon ({order.coupon_code})</span>
              <span>-£{priceSummary.discount.toFixed(2)}</span>
            </div>
          )}

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "baseline",
              paddingTop: "6px",
              borderTop: "1px solid rgba(16, 185, 129, 0.2)",
            }}
          >
            <span style={{ fontWeight: 700, fontSize: "0.92rem", color: "#f8fafc" }}>
              Recalculated Final Price
            </span>
            <div style={{ textAlign: "right" }}>
              <span
                style={{
                  fontWeight: 800,
                  fontSize: "1.15rem",
                  color: "#10b981",
                }}
              >
                £{priceSummary.finalTotal.toFixed(2)}
              </span>
              {Math.abs(priceSummary.finalTotal - previousTotal) > 0.001 && (
                <span
                  style={{
                    marginLeft: "8px",
                    fontSize: "0.75rem",
                    color: "#94a3b8",
                    textDecoration: "line-through",
                  }}
                >
                  £{previousTotal.toFixed(2)}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "10px",
            paddingTop: "14px",
            borderTop: "1px solid #1e293b",
          }}
        >
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            style={{
              background: "transparent",
              border: "1px solid #475569",
              color: "#cbd5e1",
              padding: "9px 16px",
              borderRadius: "8px",
              fontSize: "0.82rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={onSave}
            disabled={saving || items.length === 0}
            style={{
              background:
                saving || items.length === 0
                  ? "#334155"
                  : "linear-gradient(135deg, #059669, #10b981)",
              border: "none",
              color: saving || items.length === 0 ? "#94a3b8" : "#ffffff",
              padding: "9px 18px",
              borderRadius: "8px",
              fontSize: "0.85rem",
              fontWeight: 700,
              cursor: saving || items.length === 0 ? "not-allowed" : "pointer",
              boxShadow:
                saving || items.length === 0
                  ? "none"
                  : "0 4px 14px rgba(16, 185, 129, 0.35)",
            }}
          >
            {saving ? "Saving..." : "Save Services & Price"}
          </button>
        </div>
      </div>
    </div>
  );
}
