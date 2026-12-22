import { useRouter } from "expo-router";

import ForgotPasswordForm from "../modules/auth/components/ForgotPasswordForm";

export default function ForgotPasswordScreen() {
  const router = useRouter();

  return <ForgotPasswordForm onBack={() => (router.canGoBack() ? router.back() : router.replace("/login"))} />;
}
