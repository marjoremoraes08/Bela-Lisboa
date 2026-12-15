import { describe, expect, it } from 'vitest';
import {
  calculateDailyClosing,
  calculatePaymentStatus,
  calculatePendingBalance,
  formatBRL,
  validatePaymentAmount,
} from '../lib/financeiro-utils';

describe('financeiro-utils', () => {
  describe('calculatePendingBalance', () => {
    it('calcula corretamente o saldo pendente', () => {
      expect(calculatePendingBalance(250, 100)).toBe(150);
      expect(calculatePendingBalance(199.9, 99.9)).toBe(100);
    });

    it('nunca retorna saldo negativo quando pago excede cobrado', () => {
      expect(calculatePendingBalance(100, 120)).toBe(0);
    });
  });

  describe('calculatePaymentStatus', () => {
    it('retorna Pendente quando nada foi pago', () => {
      expect(calculatePaymentStatus(200, 0)).toBe('Pendente');
    });

    it('retorna Parcial quando foi pago parcialmente', () => {
      expect(calculatePaymentStatus(200, 80)).toBe('Parcial');
    });

    it('retorna Pago quando o valor total foi quitado', () => {
      expect(calculatePaymentStatus(200, 200)).toBe('Pago');
      expect(calculatePaymentStatus(200, 210)).toBe('Pago');
    });
  });

  describe('validatePaymentAmount', () => {
    it('rejeita valores negativos ou zero', () => {
      expect(validatePaymentAmount(0, 100).valid).toBe(false);
      expect(validatePaymentAmount(-50, 100).valid).toBe(false);
    });

    it('rejeita valores maiores que o saldo restante', () => {
      expect(validatePaymentAmount(150, 100).valid).toBe(false);
    });

    it('aceita valores válidos dentro do saldo restante', () => {
      expect(validatePaymentAmount(50, 100).valid).toBe(true);
      expect(validatePaymentAmount(100, 100).valid).toBe(true);
    });
  });

  describe('calculateDailyClosing', () => {
    it('consolida entradas, despesas e saldo líquido do dia', () => {
      const result = calculateDailyClosing([150, 200.5, '49.50'], [80, '20.00']);
      expect(result.totalEntradas).toBe(400);
      expect(result.totalDespesas).toBe(100);
      expect(result.saldoLiquido).toBe(300);
    });
  });

  describe('formatBRL', () => {
    it('formata valores em Real brasileiro', () => {
      expect(formatBRL(1234.56)).toMatch(/R\$\s*1\.234,56/);
    });
  });
});

