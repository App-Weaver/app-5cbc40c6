import { redirect } from "next/navigation";
import { signUp } from "@/app/actions";
import { AuthForm } from "@/components/AuthForm";
import { getUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function SignUpPage() {
  if (await getUser()) redirect("/dashboard");
  return <AuthForm mode="sign-up" action={signUp} />;
}
