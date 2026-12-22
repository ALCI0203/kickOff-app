import { useState } from "react";
import { useRouter } from "expo-router";

import ChampionshipPicker from "../modules/auth/components/ChampionshipPicker";
import LoginForm from "../modules/auth/components/LoginForm";
import type { oAuthIn, oListInit } from "../modules/auth/interfaces/Auth.interfaces";

interface LoginResult {
  credentials: oAuthIn;
  leagues: oListInit[];
}

export default function LoginScreen() {
  const router = useRouter();
  // La contraseña solo vive aquí, en memoria, hasta entrar al campeonato.
  const [result, setResult] = useState<LoginResult | null>(null);

  if (!result) {
    return (
      <LoginForm
        onSuccess={(credentials, leagues) => setResult({ credentials, leagues })}
        onForgotPassword={() => router.push("/forgot-password")}
      />
    );
  }
  return <ChampionshipPicker {...result} onBack={() => setResult(null)} />;
}
