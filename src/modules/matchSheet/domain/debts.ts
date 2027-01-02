/** Deuda de los equipos y cobros en la cancha (lógica pura). */
import type { oTeamDebt } from "../interfaces/MatchSheet.interfaces";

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

/** Lo que falta pagar de un cargo: valor menos sus abonos. */
export const pendingOf = (charge: oTeamDebt) =>
  round2(
    Math.max(0, charge.payments_value - (charge.listDebtItems ?? []).reduce((sum, item) => sum + item.cash_payments_value, 0)),
  );

/** Cargos del equipo que todavía tienen algo pendiente. */
export const chargesOf = (debts: oTeamDebt[], teamId: string) =>
  debts.filter((charge) => charge.team_id === teamId && pendingOf(charge) > 0.004);

/** Deuda total del equipo (suma de lo pendiente de sus cargos). 0 si no debe. */
export const teamDebtTotal = (debts: oTeamDebt[], teamId: string) =>
  round2(chargesOf(debts, teamId).reduce((sum, charge) => sum + pendingOf(charge), 0));

/** Suma al cargo los abonos que el servidor ya aceptó, para ver la deuda al día sin volver a descargar. */
export function addPayments(
  debts: oTeamDebt[],
  paid: { payments_id: string; value: number; date: string; observation: string }[],
): oTeamDebt[] {
  return debts.map((charge) => {
    const mine = paid.filter((payment) => payment.payments_id === charge.payments_id);
    if (!mine.length) return charge;
    return {
      ...charge,
      listDebtItems: [
        ...(charge.listDebtItems ?? []),
        ...mine.map((payment) => ({
          payments_id: payment.payments_id,
          cash_payments_observations: payment.observation,
          cash_payments_date: payment.date,
          cash_payments_value: round2(payment.value),
          pending: "",
        })),
      ],
    };
  });
}