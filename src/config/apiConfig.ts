const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL;

if (!API_BASE_URL) {
  throw new Error("Falta EXPO_PUBLIC_API_BASE_URL en el archivo .env");
}

const endpoints = {
  apiAuth: `${API_BASE_URL}/Auth`,
  apiCalendar: `${API_BASE_URL}/Calendar`,
  apiResetPassword: `${API_BASE_URL}/PasswordReset`,
} as const;

export default endpoints;
