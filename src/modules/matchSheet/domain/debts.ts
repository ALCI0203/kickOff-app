/** Deuda de los equipos y cobros en la cancha (lógica pura). */
import type { CashPayment, TeamDebt } from "../interfaces/MatchSheet.interfaces";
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

export const debtOf = (debts: TeamDebt[], teamId: string) =>
  debts.find((debt) => debt.team_id === teamId && debt.total_pending > 0.004);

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

/** Descuenta lo cobrado de la deuda que se muestra en el teléfono. */
export function applyPayments(debts: TeamDebt[], payments: CashPayment[]): TeamDebt[] {
  return debts
    .map((debt) => {
      const items = debt.items.map((item) => {
        const paid = payments
          .filter((payment) => payment.payments_id === item.payments_id)
          .reduce((sum, payment) => sum + payment.value, 0);
        return { ...item, pending: round2(Math.max(0, item.pending - paid)) };
      });
      return { ...debt, items, total_pending: round2(items.reduce((sum, item) => sum + item.pending, 0)) };
    })
    .filter((debt) => debt.total_pending > 0.004);
}
