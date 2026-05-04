// "use server";

// import { createClient } from "@/utils/supabase/server";
// import { redirect } from "next/navigation";
// import { revalidatePath } from "next/cache";

// // iyzico sandbox config — canlıya geçerken .env.local'a taşıyın
// // const IYZICO_API_KEY = process.env.IYZICO_API_KEY || "sandbox-your-api-key";
// // const IYZICO_SECRET_KEY = process.env.IYZICO_SECRET_KEY || "sandbox-your-secret-key";
// // const IYZICO_BASE_URL = process.env.IYZICO_BASE_URL || "https://sandbox-api.iyzipay.com";

// export async function createCheckoutSession(formData: FormData) {
//   const supabase = await createClient();
//   const { data: { user } } = await supabase.auth.getUser();
//   if (!user) redirect("/login");

//   const order_id = formData.get("order_id") as string;

//   // Siparişi çek
//   const { data: order } = await supabase
//     .from("orders")
//     .select("*, requests(title), vendors(company_name, profile_id)")
//     .eq("id", order_id)
//     .eq("customer_id", user.id)
//     .single();

//   if (!order) throw new Error("Sipariş bulunamadı.");

//   const { data: profile } = await supabase
//     .from("profiles")
//     .select("full_name, email, phone")
//     .eq("id", user.id)
//     .single();

//   // iyzico Checkout Form isteği
//   const [firstName, ...lastParts] = (profile?.full_name || "Ad Soyad").split(" ");
//   const lastName = lastParts.join(" ") || "—";

//   const checkoutPayload = {
//     locale: "tr",
//     conversationId: order_id,
//     price: order.total_amount.toString(),
//     paidPrice: order.total_amount.toString(),
//     currency: "TRY",
//     basketId: order_id,
//     paymentGroup: "PRODUCT",
//     callbackUrl: `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/api/payment/callback`,
//     enabledInstallments: [1, 2, 3, 6, 9],
//     buyer: {
//       id: user.id,
//       name: firstName,
//       surname: lastName,
//       gsmNumber: profile?.phone || "+905000000000",
//       email: profile?.email || user.email,
//       identityNumber: "11111111111",
//       registrationAddress: "Türkiye",
//       ip: "85.34.78.112",
//       city: "Istanbul",
//       country: "Turkey",
//     },
//     shippingAddress: {
//       contactName: profile?.full_name || "Müşteri",
//       city: "Istanbul",
//       country: "Turkey",
//       address: order.shipping_address || "Türkiye",
//     },
//     billingAddress: {
//       contactName: profile?.full_name || "Müşteri",
//       city: "Istanbul",
//       country: "Turkey",
//       address: order.shipping_address || "Türkiye",
//     },
//     basketItems: [
//       {
//         id: order_id,
//         name: (order.requests as any)?.title || "Özel Mobilya Siparişi",
//         category1: "Mobilya",
//         itemType: "PHYSICAL",
//         price: order.total_amount.toString(),
//       },
//     ],
//   };

//   try {
//     // Dynamic import for iyzipay (CommonJS module)
//     const Iyzipay = (await import("iyzipay")).default;
//     const iyzipay = new Iyzipay({
//       apiKey: IYZICO_API_KEY,
//       secretKey: IYZICO_SECRET_KEY,
//       uri: IYZICO_BASE_URL,
//     });

//     const result = await new Promise<any>((resolve, reject) => {
//       iyzipay.checkoutFormInitialize.create(checkoutPayload, (err: any, result: any) => {
//         if (err) reject(err);
//         else resolve(result);
//       });
//     });

//     if (result.status !== "success") {
//       throw new Error(result.errorMessage || "Ödeme başlatılamadı.");
//     }

//     // Checkout token'ı siparişe kaydet
//     await supabase
//       .from("orders")
//       .update({ tracking_no: result.token })
//       .eq("id", order_id);

//     return { token: result.token, checkoutFormContent: result.checkoutFormContent };
//   } catch (error: any) {
//     console.error("[Payment] iyzico hatası:", error);
//     throw new Error("Ödeme sayfası açılamadı: " + error.message);
//   }
// }

// export async function handlePaymentCallback(token: string) {
//   const supabase = await createClient();

//   try {
//     const Iyzipay = (await import("iyzipay")).default;
//     const iyzipay = new Iyzipay({
//       apiKey: IYZICO_API_KEY,
//       secretKey: IYZICO_SECRET_KEY,
//       uri: IYZICO_BASE_URL,
//     });

//     const result = await new Promise<any>((resolve, reject) => {
//       iyzipay.checkoutForm.retrieve({ locale: "tr", token }, (err: any, result: any) => {
//         if (err) reject(err);
//         else resolve(result);
//       });
//     });

//     if (result.status === "success" && result.paymentStatus === "SUCCESS") {
//       // Siparişi güncelle
//       const { data: order } = await supabase
//         .from("orders")
//         .update({ escrow_status: "held", production_status: "not_started" })
//         .eq("tracking_no", token)
//         .select("id")
//         .single();

//       if (order) revalidatePath(`/dashboard/orders/${order.id}`);
//       return { success: true, orderId: order?.id };
//     }

//     return { success: false, message: result.errorMessage };
//   } catch (error: any) {
//     console.error("[Payment Callback] Hata:", error);
//     return { success: false, message: error.message };
//   }
// }
