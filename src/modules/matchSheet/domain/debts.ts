/** Deuda de los equipos y cobros en la cancha (lógica pura). */
import type { CashPayment, oTeamDebt } from "../interfaces/MatchSheet.interfaces";
import { newEventId } from "./matchSheet";

/** "$25,00" (es-EC, dólares). Sin Intl, para que funcione igual en cualquier teléfono. */
export const formatMoney = (value: number): string => {
  const [whole, cents] = Math.abs(value).toFixed(2).split(".");
  const thousands = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${value < 0 ? "-" : ""}$${thousands},${cents}`;
};

/** Lee un monto escrito con coma o punto ("12,5" → 12.5). NaN si no es un número. */
export const parseMoney = (text: string): number => {
  const clean = text.trim().replace(/\s/g, "").replace(",", ".");
  return clean === "" ? NaN : Number(clean);
};

const round2 = (value: number) => Math.round(value * 100) / 100;

/** Deuda del equipo, solo si debe algo. */
export const debtOf = (debts: oTeamDebt[], teamId: string) =>
  debts.find((debt) => debt.team_id === teamId && debt.payments_value > 0.004);

/** Arma los cobros (uno por cargo) para lo que se paga ahora. */
export function buildPayments(
  calendarId: string,
  teamId: string,
  lines: { payments_id: string; value: number }[],
): CashPayment[] {
  const date = new Date().toISOString();
  return lines
    .filter((line) => line.value > 0)
    .map((line) => ({
      payment_client_id: newEventId(),
      payments_id: line.payments_id,
      team_id: teamId,
      calendar_id: calendarId,
      value: round2(line.value),
      payment_date: date,
    }));
}

/** Descuenta del total lo cobrado en el teléfono que aún no llega al servidor. */
export function applyPayments(debts: oTeamDebt[], payments: CashPayment[]): oTeamDebt[] {
  return debts
    .map((debt) => {
      const paid = payments
        .filter((payment) => payment.team_id === debt.team_id)
        .reduce((sum, payment) => sum + payment.value, 0);
      return { ...debt, payments_value: round2(Math.max(0, debt.payments_value - paid)) };
    })
    .filter((debt) => debt.payments_value > 0.004);
}