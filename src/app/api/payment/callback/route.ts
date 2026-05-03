import { handlePaymentCallback } from "@/app/actions/payments";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  const body = await request.formData();
  const token = body.get("token") as string;

  if (!token) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  const result = await handlePaymentCallback(token);

  if (result.success && result.orderId) {
    return NextResponse.redirect(new URL(`/dashboard/orders/${result.orderId}?payment=success`, request.url));
  }

  return NextResponse.redirect(new URL(`/dashboard?payment=failed&msg=${encodeURIComponent(result.message || "")}`, request.url));
}

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token");
  if (!token) return NextResponse.redirect(new URL("/dashboard", request.url));

  const result = await handlePaymentCallback(token);
  if (result.success && result.orderId) {
    return NextResponse.redirect(new URL(`/dashboard/orders/${result.orderId}?payment=success`, request.url));
  }
  return NextResponse.redirect(new URL("/dashboard?payment=failed", request.url));
}
