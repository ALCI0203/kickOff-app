import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Provider } from "react-redux";

import LogoLoader from "../components/common/LogoLoader";
import { setUnauthorizedHandler } from "../config/axios";
import { colors, darkColors } from "../config/theme";
import { useSlowNotice } from "../hooks/useSlowNotice";
import { clearSession, restoreSession } from "../modules/auth/services/session";
import { store, useAppSelector } from "../store";

/** Cabecera de las pantallas de detalle (con flecha para volver). */
const detailHeader = {
  headerShown: true,
  headerTintColor: colors.primary,
  headerTitleStyle: { color: colors.text },
  headerStyle: { backgroundColor: colors.surface },
};

function RootNavigator() {
  const status = useAppSelector((state) => state.auth.status);
  const slow = useSlowNotice(status === "checking");

  useEffect(() => {
    setUnauthorizedHandler(() => void clearSession());
    void restoreSession();
    return () => setUnauthorizedHandler(null);
  }, []);

  if (status === "checking") {
    return (
      <View style={styles.loading}>
        <LogoLoader
          delayMs={300}
          message={slow ? "Esto está tardando un poco más de lo normal…" : undefined}
        />
      </View>
    );
  }

  const signedIn = status === "authenticated";
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="match/[id]" options={{ ...detailHeader, title: "Partido" }} />
        <Stack.Screen name="lineup/[id]" options={{ ...detailHeader, title: "Alineación" }} />
        <Stack.Screen name="live/[id]" options={{ ...detailHeader, title: "En vivo" }} />
        <Stack.Screen name="close/[id]" options={{ ...detailHeader, title: "Acta del partido" }} />
        <Stack.Screen name="debt/[id]" options={{ ...detailHeader, title: "Deuda del equipo" }} />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="login" />
        <Stack.Screen name="forgot-password" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <Provider store={store}>
      <StatusBar style="dark" />
      <RootNavigator />
    </Provider>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: darkColors.background },
});
