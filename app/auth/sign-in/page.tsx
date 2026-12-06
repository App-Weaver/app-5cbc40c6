import { redirect } from "next/navigation";
import { signIn } from "@/app/actions";
import { AuthForm } from "@/components/AuthForm";
import { getUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await getUser()) redirect("/dashboard");
  const { error } = await searchParams;
  return (
    <AuthForm
      mode="sign-in"
      action={signIn}
      initialError={error ? "Google sign-in didn't complete. Please try again." : undefined}
    />
  );
}
