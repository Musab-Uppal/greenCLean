import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyAdminToken, ADMIN_COOKIE_NAME } from "@/lib/adminAuth";
import { getOrders, updateOrderStatus, updateOrder, updateOrderServices, getOrderById, deleteOrder } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;

    if (!token || !verifyAdminToken(token)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const orders = await getOrders();
    return NextResponse.json({ orders });
  } catch (error) {
    console.error("Admin get orders error:", error);
    return NextResponse.json({ error: "Failed to fetch orders" }, { status: 500 });
  }
}

export async function PATCH(request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;

    if (!token || !verifyAdminToken(token)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { id, status, scheduled_date, address, phoneno, items } = body;

    if (!id) {
      return NextResponse.json({ error: "Order ID is required." }, { status: 400 });
    }

    const existingOrder = await getOrderById(id);
    if (!existingOrder) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    // Determine final status
    const finalStatus =
      status !== undefined
        ? String(status).toLowerCase().trim()
        : (existingOrder.status || "pending").toLowerCase().trim();

    // Restrict changing time to pending orders only
    if (scheduled_date !== undefined && finalStatus === "completed") {
      return NextResponse.json(
        {
          error:
            "Cannot change scheduled time for completed orders. Only pending orders can be rescheduled.",
        },
        { status: 400 }
      );
    }

    // Restrict modifying services to pending orders only
    if (items !== undefined && finalStatus === "completed") {
      return NextResponse.json(
        {
          error:
            "Cannot modify services for completed orders. Set status to Pending first.",
        },
        { status: 400 }
      );
    }

    if (items !== undefined) {
      if (!Array.isArray(items) || items.length === 0) {
        return NextResponse.json(
          { error: "An order must contain at least one service." },
          { status: 400 }
        );
      }
      await updateOrderServices(id, items);
    }

    if (status !== undefined) {
      const normalizedStatus = String(status).toLowerCase().trim();
      if (!["pending", "completed"].includes(normalizedStatus)) {
        return NextResponse.json(
          { error: "Invalid status. Order status must be either 'pending' or 'completed'." },
          { status: 400 }
        );
      }
      await updateOrderStatus(id, normalizedStatus);
    }

    if (scheduled_date !== undefined || address !== undefined || phoneno !== undefined) {
      await updateOrder(id, { scheduled_date, address, phoneno });
    }

    const updatedOrder = await getOrderById(id);

    return NextResponse.json({
      success: true,
      message: `Order #${id} updated successfully.`,
      order: updatedOrder,
    });
  } catch (error) {
    console.error("Admin patch order error:", error);
    return NextResponse.json({ error: "Failed to update order" }, { status: 500 });
  }
}

export async function DELETE(request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;

    if (!token || !verifyAdminToken(token)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    let id = searchParams.get("id");

    if (!id) {
      try {
        const body = await request.json();
        id = body?.id;
      } catch {
        // No body
      }
    }

    if (!id) {
      return NextResponse.json({ error: "Order ID is required." }, { status: 400 });
    }

    const orderId = Number(id);
    if (!orderId || isNaN(orderId)) {
      return NextResponse.json({ error: "Invalid Order ID." }, { status: 400 });
    }

    const existingOrder = await getOrderById(orderId);
    if (!existingOrder) {
      return NextResponse.json({ error: `Order #${orderId} not found.` }, { status: 404 });
    }

    await deleteOrder(orderId);

    return NextResponse.json({
      success: true,
      message: `Order #${orderId} deleted successfully.`,
      orderId,
    });
  } catch (error) {
    console.error("Admin delete order error:", error);
    return NextResponse.json({ error: "Failed to delete order" }, { status: 500 });
  }
}
