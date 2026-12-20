import { AuthGate } from "@/components/auth-gate";

export default function SignedInLayout({ children }: LayoutProps<"/">) {
  return <AuthGate>{children}</AuthGate>;
}
