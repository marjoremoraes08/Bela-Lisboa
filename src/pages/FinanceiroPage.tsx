import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  CreditCard,
  DollarSign,
  Loader2,
  Search,
  Wallet,
  X,
} from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { useAuth } from '../contexts/AuthContext';
import { neon } from '../lib/neon';
import {
  calculateDailyClosing,
  calculatePaymentStatus,
  calculatePendingBalance,
  FORMAS_PAGAMENTO,
  formatBRL,
  validatePaymentAmount,
  type FormaPagamento,
  type StatusFinanceiro,
} from '../lib/financeiro-utils';

interface AtendimentoRow {
  id: string;
  data_hora_inicio: string;
  status: string;
  valor_previsto: number | string | null;
  valor_cobrado: number | string | null;
  clientes: { nome: string } | null;
  procedimentos: { nome: string } | null;
}

interface PagamentoRow {
  id: string;
  agendamento_id: string | null;
  valor: number | string;
  forma_pagamento: string;
  data_pagamento: string;
}

interface DespesaRow {
  id: string;
  valor: number | string;
  data_despesa: string;
}

interface AtendimentoFinanceiro {
  id: string;
  dataHora: string;
  clienteNome: string;
  procedimentoNome: string;
  valorPrevisto: number;
  valorCobrado: number;
  totalPago: number;
  saldoPendente: number;
  statusFinanceiro: StatusFinanceiro;
}

function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function FinanceiroPage() {
  const { user } = useAuth();
  const [profissionalId, setProfissionalId] = useState<string | null>(null);
  const [atendimentos, setAtendimentos] = useState<AtendimentoRow[]>([]);
  const [pagamentos, setPagamentos] = useState<PagamentoRow[]>([]);
  const [despesas, setDespesas] = useState<DespesaRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filtros da listagem
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Todos' | StatusFinanceiro>('Todos');

  // Fechamento diário
  const [closingDate, setClosingDate] = useState(getTodayISO());
  const [closingSaving, setClosingSaving] = useState(false);
  const [closingFeedback, setClosingFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Modal de pagamento
  const [selectedAtendimento, setSelectedAtendimento] =
    useState<AtendimentoFinanceiro | null>(null);
  const [payValor, setPayValor] = useState('');
  const [payForma, setPayForma] = useState<FormaPagamento>('pix');
  const [payData, setPayData] = useState(getTodayISO());
  const [payObs, setPayObs] = useState('');
  const [payError, setPayError] = useState<string | null>(null);
  const [paySaving, setPaySaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (user) {
        const { data: profData } = await neon
          .from('profissionais')
          .select('id')
          .eq('auth_user_id', user.id)
          .maybeSingle();
        setProfissionalId((profData as { id: string } | null)?.id ?? null);
      }

      const [atendRes, pagRes, despRes] = await Promise.all([
        neon
          .from('agendamentos')
          .select(
            'id, data_hora_inicio, status, valor_previsto, valor_cobrado, clientes(nome), procedimentos(nome)'
          )
          .neq('status', 'cancelado')
          .order('data_hora_inicio', { ascending: false }),
        neon
          .from('pagamentos')
          .select('id, agendamento_id, valor, forma_pagamento, data_pagamento'),
        neon.from('despesas').select('id, valor, data_despesa'),
      ]);

      if (atendRes.error) throw atendRes.error;
      if (pagRes.error) throw pagRes.error;
      if (despRes.error) throw despRes.error;

      setAtendimentos((atendRes.data ?? []) as unknown as AtendimentoRow[]);
      setPagamentos((pagRes.data ?? []) as unknown as PagamentoRow[]);
      setDespesas((despRes.data ?? []) as unknown as DespesaRow[]);
    } catch {
      setError('Não foi possível carregar os dados financeiros.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const pagamentosPorAgendamento = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of pagamentos) {
      if (!p.agendamento_id) continue;
      map.set(
        p.agendamento_id,
        (map.get(p.agendamento_id) ?? 0) + Number(p.valor || 0)
      );
    }
    return map;
  }, [pagamentos]);

  const atendimentosFinanceiros = useMemo<AtendimentoFinanceiro[]>(() => {
    return atendimentos.map((a) => {
      const valorPrevisto = Number(a.valor_previsto ?? 0);
      const valorCobrado = Number(a.valor_cobrado ?? a.valor_previsto ?? 0);
      const totalPago = pagamentosPorAgendamento.get(a.id) ?? 0;
      const saldoPendente = calculatePendingBalance(valorCobrado, totalPago);
      const statusFinanceiro = calculatePaymentStatus(valorCobrado, totalPago);

      return {
        id: a.id,
        dataHora: a.data_hora_inicio,
        clienteNome: a.clientes?.nome ?? 'Cliente não identificado',
        procedimentoNome: a.procedimentos?.nome ?? 'Procedimento',
        valorPrevisto,
        valorCobrado,
        totalPago,
        saldoPendente,
        statusFinanceiro,
      };
    });
  }, [atendimentos, pagamentosPorAgendamento]);

  const filteredAtendimentos = useMemo(() => {
    const term = search.trim().toLowerCase();
    return atendimentosFinanceiros.filter((item) => {
      if (statusFilter !== 'Todos' && item.statusFinanceiro !== statusFilter) {
        return false;
      }
      if (!term) return true;
      return (
        item.clienteNome.toLowerCase().includes(term) ||
        item.procedimentoNome.toLowerCase().includes(term)
      );
    });
  }, [atendimentosFinanceiros, search, statusFilter]);

  const resumoGeral = useMemo(() => {
    return atendimentosFinanceiros.reduce(
      (acc, item) => {
        acc.totalCobrado += item.valorCobrado;
        acc.totalPago += item.totalPago;
        acc.totalPendente += item.saldoPendente;
        return acc;
      },
      { totalCobrado: 0, totalPago: 0, totalPendente: 0 }
    );
  }, [atendimentosFinanceiros]);

  const fechamentoConsolidado = useMemo(() => {
    const entradasDia = pagamentos
      .filter((p) => p.data_pagamento?.startsWith(closingDate))
      .map((p) => p.valor);
    const despesasDia = despesas
      .filter((d) => d.data_despesa?.startsWith(closingDate))
      .map((d) => d.valor);

    return calculateDailyClosing(entradasDia, despesasDia);
  }, [pagamentos, despesas, closingDate]);

  function openPaymentModal(item: AtendimentoFinanceiro) {
    setSelectedAtendimento(item);
    setPayValor(item.saldoPendente.toFixed(2));
    setPayForma('pix');
    setPayData(getTodayISO());
    setPayObs('');
    setPayError(null);
  }

  async function handleSavePayment(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedAtendimento) return;

    const numericValor = Number(payValor.replace(',', '.'));
    const validation = validatePaymentAmount(
      numericValor,
      selectedAtendimento.saldoPendente
    );

    if (!validation.valid) {
      setPayError(validation.error ?? 'Valor inválido.');
      return;
    }

    if (!profissionalId) {
      setPayError('Perfil profissional não encontrado.');
      return;
    }

    setPaySaving(true);
    setPayError(null);
    try {
      const { error: insertError } = await neon.from('pagamentos').insert({
        profissional_id: profissionalId,
        agendamento_id: selectedAtendimento.id,
        valor: numericValor,
        forma_pagamento: payForma,
        data_pagamento: payData,
        observacoes: payObs.trim() || null,
      });

      if (insertError) throw insertError;

      setSelectedAtendimento(null);
      await loadData();
    } catch {
      setPayError('Erro ao registrar pagamento. Tente novamente.');
    } finally {
      setPaySaving(false);
    }
  }

  async function handleRealizarFechamento() {
    if (!profissionalId) {
      setClosingFeedback({
        type: 'error',
        text: 'Perfil profissional não encontrado.',
      });
      return;
    }
    setClosingSaving(true);
    setClosingFeedback(null);
    try {
      const { error: insertError } = await neon
        .from('fechamentos_diarios')
        .upsert(
          {
            profissional_id: profissionalId,
            data_referencia: closingDate,
            total_entradas: fechamentoConsolidado.totalEntradas,
            total_despesas: fechamentoConsolidado.totalDespesas,
            saldo_liquido: fechamentoConsolidado.saldoLiquido,
          },
          { onConflict: 'profissional_id,data_referencia' }
        );

      if (insertError) throw insertError;

      setClosingFeedback({
        type: 'success',
        text: `Fechamento de ${new Date(`${closingDate}T12:00:00`).toLocaleDateString('pt-BR')} registrado com sucesso.`,
      });
    } catch {
      setClosingFeedback({
        type: 'error',
        text: 'Não foi possível registrar o fechamento diário.',
      });
    } finally {
      setClosingSaving(false);
    }
  }

  function getStatusBadge(status: StatusFinanceiro) {
    switch (status) {
      case 'Pago':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Parcial':
        return 'bg-[#FED8A6]/50 text-[#684627] border-[#DFC49B]';
      case 'Pendente':
      default:
        return 'bg-[#DAA38F]/25 text-[#684627] border-[#DAA38F]';
    }
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-[#684627]">Financeiro</h1>
            <p className="text-sm text-[#9B7D61]">
              Controle de recebimentos, pagamentos parciais e fechamento diário.
            </p>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-[#DAA38F]/20 border border-[#DAA38F] text-[#684627] text-sm">
            {error}
          </div>
        )}

        {/* Resumo Geral */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-[#DFC49B]/60 p-5 shadow-sm">
            <div className="flex items-center justify-between text-[#9B7D61] text-sm">
              <span>Total Cobrado</span>
              <DollarSign className="w-4 h-4 text-[#684627]" />
            </div>
            <p className="text-2xl font-bold text-[#684627] mt-2">
              {formatBRL(resumoGeral.totalCobrado)}
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-[#DFC49B]/60 p-5 shadow-sm">
            <div className="flex items-center justify-between text-[#9B7D61] text-sm">
              <span>Total Recebido</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-2xl font-bold text-emerald-700 mt-2">
              {formatBRL(resumoGeral.totalPago)}
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-[#DFC49B]/60 p-5 shadow-sm">
            <div className="flex items-center justify-between text-[#9B7D61] text-sm">
              <span>Saldo Pendente</span>
              <Wallet className="w-4 h-4 text-[#DAA38F]" />
            </div>
            <p className="text-2xl font-bold text-[#684627] mt-2">
              {formatBRL(resumoGeral.totalPendente)}
            </p>
          </div>
        </div>

        {/* Fechamento Financeiro Diário */}
        <div className="bg-white rounded-2xl border border-[#DFC49B]/60 p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#FED8A6]/40 text-[#684627] flex items-center justify-center">
                <CalendarCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-[#684627]">
                  Fechamento Financeiro Diário
                </h2>
                <p className="text-xs text-[#9B7D61]">
                  Consolidação automática de entradas e despesas da data selecionada.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <label
                htmlFor="closing-date"
                className="text-sm font-medium text-[#684627]"
              >
                Data:
              </label>
              <input
                id="closing-date"
                type="date"
                value={closingDate}
                onChange={(e) => {
                  setClosingDate(e.target.value);
                  setClosingFeedback(null);
                }}
                className="px-3 py-2 rounded-xl border border-[#DFC49B] bg-[#FFF9F2] text-sm text-[#684627] focus:outline-none focus:ring-2 focus:ring-[#DAA38F]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div className="p-4 rounded-xl bg-[#FFF9F2] border border-[#DFC49B]/50">
              <span className="text-xs text-[#9B7D61]">Entradas do Dia</span>
              <p className="text-lg font-bold text-emerald-700 mt-1">
                {formatBRL(fechamentoConsolidado.totalEntradas)}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#FFF9F2] border border-[#DFC49B]/50">
              <span className="text-xs text-[#9B7D61]">Despesas do Dia</span>
              <p className="text-lg font-bold text-[#684627] mt-1">
                {formatBRL(fechamentoConsolidado.totalDespesas)}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#FED8A6]/25 border border-[#DFC49B]">
              <span className="text-xs text-[#9B7D61]">Saldo Líquido do Dia</span>
              <p className="text-lg font-bold text-[#684627] mt-1">
                {formatBRL(fechamentoConsolidado.saldoLiquido)}
              </p>
            </div>
          </div>

          {closingFeedback && (
            <div
              className={`p-3 rounded-xl text-sm border ${
                closingFeedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-[#DAA38F]/20 border-[#DAA38F] text-[#684627]'
              }`}
            >
              {closingFeedback.text}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleRealizarFechamento}
              disabled={closingSaving || !closingDate}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#684627] text-[#FED8A6] text-sm font-medium hover:bg-[#57391e] transition-colors disabled:opacity-60"
            >
              {closingSaving && <Loader2 className="w-4 h-4 animate-spin" />}
              Realizar Fechamento do Dia
            </button>
          </div>
        </div>

        {/* Listagem de Atendimentos */}
        <div className="bg-white rounded-2xl border border-[#DFC49B]/60 p-6 shadow-sm space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-[#684627]">
              Atendimentos e Pagamentos
            </h2>

            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-[#9B7D61] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar cliente ou procedimento..."
                  className="pl-9 pr-3 py-2 rounded-xl border border-[#DFC49B] bg-[#FFF9F2] text-sm text-[#684627] placeholder-[#9B7D61]/60 focus:outline-none focus:ring-2 focus:ring-[#DAA38F]"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as 'Todos' | StatusFinanceiro)
                }
                className="px-3 py-2 rounded-xl border border-[#DFC49B] bg-[#FFF9F2] text-sm text-[#684627] focus:outline-none focus:ring-2 focus:ring-[#DAA38F]"
              >
                <option value="Todos">Todos os status</option>
                <option value="Pendente">Pendente</option>
                <option value="Parcial">Parcial</option>
                <option value="Pago">Pago</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="py-12 flex justify-center text-[#684627]">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
          ) : filteredAtendimentos.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#9B7D61]">
              Nenhum atendimento encontrado para os filtros selecionados.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#DFC49B]/60 text-xs uppercase text-[#9B7D61]">
                    <th className="py-3 pr-4">Cliente / Procedimento</th>
                    <th className="py-3 px-3">Previsto</th>
                    <th className="py-3 px-3">Cobrado</th>
                    <th className="py-3 px-3">Pago</th>
                    <th className="py-3 px-3">Pendente</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 pl-3 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DFC49B]/40 text-sm">
                  {filteredAtendimentos.map((item) => (
                    <tr key={item.id} className="hover:bg-[#FFF9F2]/60">
                      <td className="py-3.5 pr-4">
                        <p className="font-medium text-[#684627]">
                          {item.clienteNome}
                        </p>
                        <p className="text-xs text-[#9B7D61]">
                          {item.procedimentoNome} •{' '}
                          {new Date(item.dataHora).toLocaleDateString('pt-BR')}
                        </p>
                      </td>
                      <td className="py-3.5 px-3 text-[#9B7D61]">
                        {formatBRL(item.valorPrevisto)}
                      </td>
                      <td className="py-3.5 px-3 font-medium text-[#684627]">
                        {formatBRL(item.valorCobrado)}
                      </td>
                      <td className="py-3.5 px-3 text-emerald-700 font-medium">
                        {formatBRL(item.totalPago)}
                      </td>
                      <td className="py-3.5 px-3 font-semibold text-[#684627]">
                        {formatBRL(item.saldoPendente)}
                      </td>
                      <td className="py-3.5 px-3">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-full text-xs font-medium border ${getStatusBadge(
                            item.statusFinanceiro
                          )}`}
                        >
                          {item.statusFinanceiro}
                        </span>
                      </td>
                      <td className="py-3.5 pl-3 text-right">
                        {item.saldoPendente > 0 ? (
                          <button
                            type="button"
                            onClick={() => openPaymentModal(item)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#684627] text-[#FED8A6] text-xs font-medium hover:bg-[#57391e] transition-colors"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            Registrar Pagamento
                          </button>
                        ) : (
                          <span className="text-xs text-[#9B7D61]">Quitado</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Modal de Pagamento */}
      {selectedAtendimento && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl border border-[#DFC49B] shadow-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#684627]">
                Registrar Pagamento
              </h3>
              <button
                type="button"
                onClick={() => setSelectedAtendimento(null)}
                className="p-1 text-[#9B7D61] hover:text-[#684627]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-[#FFF9F2] border border-[#DFC49B]/60 text-sm">
              <p className="font-medium text-[#684627]">
                {selectedAtendimento.clienteNome}
              </p>
              <p className="text-xs text-[#9B7D61]">
                {selectedAtendimento.procedimentoNome} • Saldo pendente:{' '}
                <strong className="text-[#684627]">
                  {formatBRL(selectedAtendimento.saldoPendente)}
                </strong>
              </p>
            </div>

            {payError && (
              <div className="p-3 rounded-xl bg-[#DAA38F]/20 border border-[#DAA38F] text-sm text-[#684627]">
                {payError}
              </div>
            )}

            <form onSubmit={handleSavePayment} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#684627] mb-1">
                  Valor (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={payValor}
                  onChange={(e) => setPayValor(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#DFC49B] bg-[#FFF9F2] text-[#684627] focus:outline-none focus:ring-2 focus:ring-[#DAA38F]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-[#684627] mb-1">
                    Forma de Pagamento
                  </label>
                  <select
                    value={payForma}
                    onChange={(e) => setPayForma(e.target.value as FormaPagamento)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DFC49B] bg-[#FFF9F2] text-[#684627] focus:outline-none focus:ring-2 focus:ring-[#DAA38F]"
                  >
                    {FORMAS_PAGAMENTO.map((fp) => (
                      <option key={fp.value} value={fp.value}>
                        {fp.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#684627] mb-1">
                    Data
                  </label>
                  <input
                    type="date"
                    required
                    value={payData}
                    onChange={(e) => setPayData(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DFC49B] bg-[#FFF9F2] text-[#684627] focus:outline-none focus:ring-2 focus:ring-[#DAA38F]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#684627] mb-1">
                  Observações
                </label>
                <textarea
                  rows={2}
                  value={payObs}
                  onChange={(e) => setPayObs(e.target.value)}
                  placeholder="Ex.: Sinal de 50%, pagamento via PIX..."
                  className="w-full px-3 py-2 rounded-xl border border-[#DFC49B] bg-[#FFF9F2] text-[#684627] focus:outline-none focus:ring-2 focus:ring-[#DAA38F]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedAtendimento(null)}
                  className="px-4 py-2 rounded-xl border border-[#DFC49B] text-sm text-[#684627] hover:bg-[#FFF9F2]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={paySaving}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#684627] text-[#FED8A6] text-sm font-medium hover:bg-[#57391e] disabled:opacity-60"
                >
                  {paySaving && <Loader2 className="w-4 h-4 animate-spin" />}
                  Confirmar Pagamento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}

