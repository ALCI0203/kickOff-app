import api from "../../../config/axios";
import endpoints from "../../../config/apiConfig";

/** Pide al backend que envíe el enlace para crear una contraseña nueva. */
export const sendResetEmailService = async (email: string) => {
  const response = await api.post<{ message?: string }>(`${endpoints.apiResetPassword}/resend-email`, null, {
    params: { email },
  });
  return response.data;
};
