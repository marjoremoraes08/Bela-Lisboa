export type StatusFinanceiro = 'Pendente' | 'Parcial' | 'Pago';

export type FormaPagamento =
  | 'dinheiro'
  | 'pix'
  | 'cartao_credito'
  | 'cartao_debito'
  | 'outro';

export const FORMAS_PAGAMENTO: Array<{ value: FormaPagamento; label: string }> = [
  { value: 'pix', label: 'PIX' },
  { value: 'dinheiro', label: 'Dinheiro' },
  { value: 'cartao_credito', label: 'Cartão de Crédito' },
  { value: 'cartao_debito', label: 'Cartão de Débito' },
  { value: 'outro', label: 'Outro' },
];

export const CATEGORIAS_DESPESA = [
  'Produtos e Insumos',
  'Aluguel e Condomínio',
  'Energia, Água e Internet',
  'Equipamentos e Manutenção',
  'Marketing',
  'Impostos e Taxas',
  'Outros',
] as const;

export function formatBRL(value: number | string | null | undefined): string {
  const numeric = Number(value ?? 0);
  const safe = Number.isFinite(numeric) ? numeric : 0;
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(safe);
}

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function calculatePendingBalance(
  valorCobrado: number,
  totalPago: number
): number {
  const cobrado = Number.isFinite(valorCobrado) ? valorCobrado : 0;
  const pago = Number.isFinite(totalPago) ? totalPago : 0;
  return Math.max(0, roundCurrency(cobrado - pago));
}

export function calculatePaymentStatus(
  valorCobrado: number,
  totalPago: number
): StatusFinanceiro {
  const cobrado = roundCurrency(Number.isFinite(valorCobrado) ? valorCobrado : 0);
  const pago = roundCurrency(Number.isFinite(totalPago) ? totalPago : 0);

  if (cobrado <= 0) {
    return 'Pago';
  }
  if (pago <= 0) {
    return 'Pendente';
  }
  if (pago + 0.005 >= cobrado) {
    return 'Pago';
  }
  return 'Parcial';
}

export function validatePaymentAmount(
  valor: number,
  saldoRestante: number
): { valid: boolean; error?: string } {
  if (!Number.isFinite(valor) || valor <= 0) {
    return {
      valid: false,
      error: 'O valor do pagamento deve ser maior que zero.',
    };
  }
  const restante = calculatePendingBalance(saldoRestante, 0);
  if (valor > restante + 0.005) {
    return {
      valid: false,
      error: `O valor não pode ultrapassar o saldo pendente (${formatBRL(restante)}).`,
    };
  }
  return { valid: true };
}

export function calculateDailyClosing(
  entradas: Array<number | string>,
  despesas: Array<number | string>
): {
  totalEntradas: number;
  totalDespesas: number;
  saldoLiquido: number;
} {
  const totalEntradas = roundCurrency(
    entradas.reduce<number>((sum, val) => sum + Number(val || 0), 0)
  );
  const totalDespesas = roundCurrency(
    despesas.reduce<number>((sum, val) => sum + Number(val || 0), 0)
  );
  const saldoLiquido = roundCurrency(totalEntradas - totalDespesas);

  return {
    totalEntradas,
    totalDespesas,
    saldoLiquido,
  };
}

