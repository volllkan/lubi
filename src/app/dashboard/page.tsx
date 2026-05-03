import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";

export default async function DashboardController() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Get user role from metadata
  const role = user.user_metadata?.role;

  if (role === "vendor") {
    redirect("/dashboard/vendor");
  } else {
    redirect("/dashboard/customer");
  }
}
