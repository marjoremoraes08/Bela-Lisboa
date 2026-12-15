import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  CreditCard,
  DollarSign,
  Loader2,
  Scissors,
  TrendingUp,
} from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { neon } from '../lib/neon';
import { FORMAS_PAGAMENTO, formatBRL } from '../lib/financeiro-utils';

interface AgendamentoRelatorio {
  id: string;
  data_hora_inicio: string;
  status: string;
  valor_previsto: number | string | null;
  valor_cobrado: number | string | null;
  procedimentos: { nome: string } | null;
}

interface PagamentoRelatorio {
  id: string;
  valor: number | string;
  forma_pagamento: string;
  data_pagamento: string;
}

interface DespesaRelatorio {
  id: string;
  valor: number | string;
  data_despesa: string;
}

function getMonthBounds() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const lastDay = String(new Date(y, now.getMonth() + 1, 0).getDate()).padStart(2, '0');
  return {
    start: `${y}-${m}-01`,
    end: `${y}-${m}-${lastDay}`,
  };
}

export function RelatoriosPage() {
  const bounds = useMemo(() => getMonthBounds(), []);
  const [dataInicio, setDataInicio] = useState(bounds.start);
  const [dataFim, setDataFim] = useState(bounds.end);

  const [agendamentos, setAgendamentos] = useState<AgendamentoRelatorio[]>([]);
  const [pagamentos, setPagamentos] = useState<PagamentoRelatorio[]>([]);
  const [despesas, setDespesas] = useState<DespesaRelatorio[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [agRes, pagRes, despRes] = await Promise.all([
        neon
          .from('agendamentos')
          .select(
            'id, data_hora_inicio, status, valor_previsto, valor_cobrado, procedimentos(nome)'
          )
          .neq('status', 'cancelado'),
        neon
          .from('pagamentos')
          .select('id, valor, forma_pagamento, data_pagamento'),
        neon.from('despesas').select('id, valor, data_despesa'),
      ]);

      if (agRes.error) throw agRes.error;
      if (pagRes.error) throw pagRes.error;
      if (despRes.error) throw despRes.error;

      setAgendamentos((agRes.data ?? []) as unknown as AgendamentoRelatorio[]);
      setPagamentos((pagRes.data ?? []) as unknown as PagamentoRelatorio[]);
      setDespesas((despRes.data ?? []) as unknown as DespesaRelatorio[]);
    } catch {
      setError('Não foi possível carregar os dados dos relatórios.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const faturamento = useMemo(() => {
    let previsto = 0;
    let cobrado = 0;
    for (const ag of agendamentos) {
      const d = ag.data_hora_inicio?.slice(0, 10) ?? '';
      if (dataInicio && d < dataInicio) continue;
      if (dataFim && d > dataFim) continue;
      previsto += Number(ag.valor_previsto ?? 0);
      cobrado += Number(ag.valor_cobrado ?? ag.valor_previsto ?? 0);
    }
    return { previsto, cobrado };
  }, [agendamentos, dataInicio, dataFim]);

  const recebimentos = useMemo(() => {
    const porForma = new Map<string, number>();
    let total = 0;
    for (const p of pagamentos) {
      const d = p.data_pagamento?.slice(0, 10) ?? '';
      if (dataInicio && d < dataInicio) continue;
      if (dataFim && d > dataFim) continue;
      const val = Number(p.valor || 0);
      total += val;
      porForma.set(
        p.forma_pagamento,
        (porForma.get(p.forma_pagamento) ?? 0) + val
      );
    }
    return { total, porForma };
  }, [pagamentos, dataInicio, dataFim]);

  const totalDespesas = useMemo(() => {
    return despesas.reduce((sum, d) => {
      const dt = d.data_despesa?.slice(0, 10) ?? '';
      if (dataInicio && dt < dataInicio) return sum;
      if (dataFim && dt > dataFim) return sum;
      return sum + Number(d.valor || 0);
    }, 0);
  }, [despesas, dataInicio, dataFim]);

  const lucroLiquido = recebimentos.total - totalDespesas;

  const topProcedimentos = useMemo(() => {
    const map = new Map<string, { count: number; total: number }>();
    for (const ag of agendamentos) {
      const d = ag.data_hora_inicio?.slice(0, 10) ?? '';
      if (dataInicio && d < dataInicio) continue;
      if (dataFim && d > dataFim) continue;
      const nome = ag.procedimentos?.nome ?? 'Procedimento';
      const cur = map.get(nome) ?? { count: 0, total: 0 };
      cur.count += 1;
      cur.total += Number(ag.valor_cobrado ?? ag.valor_previsto ?? 0);
      map.set(nome, cur);
    }
    return Array.from(map.entries())
      .map(([nome, stats]) => ({ nome, ...stats }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [agendamentos, dataInicio, dataFim]);

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#684627]">Relatórios</h1>
            <p className="text-sm text-[#9B7D61]">
              Faturamento, recebimentos, despesas e procedimentos mais realizados.
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="block text-xs font-medium text-[#9B7D61] mb-1">
                Data Inicial
              </label>
              <input
                type="date"
                value={dataInicio}
                onChange={(e) => setDataInicio(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[#DFC49B] bg-white text-sm text-[#684627]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#9B7D61] mb-1">
                Data Final
              </label>
              <input
                type="date"
                value={dataFim}
                onChange={(e) => setDataFim(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[#DFC49B] bg-white text-sm text-[#684627]"
              />
            </div>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-[#DAA38F]/20 border border-[#DAA38F] text-[#684627] text-sm">
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-16 flex justify-center text-[#684627]">
            <Loader2 className="w-6 h-6 animate-spin" />
          </div>
        ) : (
          <>
            {/* Cards principais */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl border border-[#DFC49B]/60 p-5 shadow-sm">
                <div className="flex items-center justify-between text-[#9B7D61] text-xs">
                  <span>Faturamento Previsto</span>
                  <BarChart3 className="w-4 h-4 text-[#684627]" />
                </div>
                <p className="text-xl font-bold text-[#684627] mt-2">
                  {formatBRL(faturamento.previsto)}
                </p>
              </div>

              <div className="bg-white rounded-2xl border border-[#DFC49B]/60 p-5 shadow-sm">
                <div className="flex items-center justify-between text-[#9B7D61] text-xs">
                  <span>Faturamento Cobrado</span>
                  <DollarSign className="w-4 h-4 text-[#684627]" />
                </div>
                <p className="text-xl font-bold text-[#684627] mt-2">
                  {formatBRL(faturamento.cobrado)}
                </p>
              </div>

              <div className="bg-white rounded-2xl border border-[#DFC49B]/60 p-5 shadow-sm">
                <div className="flex items-center justify-between text-[#9B7D61] text-xs">
                  <span>Total Recebido</span>
                  <CreditCard className="w-4 h-4 text-emerald-600" />
                </div>
                <p className="text-xl font-bold text-emerald-700 mt-2">
                  {formatBRL(recebimentos.total)}
                </p>
              </div>

              <div className="bg-white rounded-2xl border border-[#DFC49B]/60 p-5 shadow-sm">
                <div className="flex items-center justify-between text-[#9B7D61] text-xs">
                  <span>Lucro Líquido</span>
                  <TrendingUp className="w-4 h-4 text-[#684627]" />
                </div>
                <p
                  className={`text-xl font-bold mt-2 ${
                    lucroLiquido >= 0 ? 'text-emerald-700' : 'text-red-600'
                  }`}
                >
                  {formatBRL(lucroLiquido)}
                </p>
                <p className="text-[11px] text-[#9B7D61] mt-1">
                  Despesas: {formatBRL(totalDespesas)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Recebimentos por forma */}
              <div className="bg-white rounded-2xl border border-[#DFC49B]/60 p-6 shadow-sm space-y-4">
                <h2 className="text-lg font-semibold text-[#684627]">
                  Recebimentos por Forma de Pagamento
                </h2>
                <div className="space-y-3">
                  {FORMAS_PAGAMENTO.map((fp) => {
                    const val = recebimentos.porForma.get(fp.value) ?? 0;
                    return (
                      <div
                        key={fp.value}
                        className="flex items-center justify-between py-2 border-b border-[#DFC49B]/30 last:border-0 text-sm"
                      >
                        <span className="text-[#684627]">{fp.label}</span>
                        <span className="font-semibold text-[#684627]">
                          {formatBRL(val)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Procedimentos mais realizados */}
              <div className="bg-white rounded-2xl border border-[#DFC49B]/60 p-6 shadow-sm space-y-4">
                <div className="flex items-center gap-2">
                  <Scissors className="w-4 h-4 text-[#684627]" />
                  <h2 className="text-lg font-semibold text-[#684627]">
                    Procedimentos Mais Realizados
                  </h2>
                </div>
                {topProcedimentos.length === 0 ? (
                  <p className="text-sm text-[#9B7D61]">
                    Nenhum procedimento registrado neste período.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {topProcedimentos.map((proc) => (
                      <div
                        key={proc.nome}
                        className="flex items-center justify-between py-2 border-b border-[#DFC49B]/30 last:border-0 text-sm"
                      >
                        <div>
                          <p className="font-medium text-[#684627]">
                            {proc.nome}
                          </p>
                          <p className="text-xs text-[#9B7D61]">
                            {proc.count}{' '}
                            {proc.count === 1 ? 'atendimento' : 'atendimentos'}
                          </p>
                        </div>
                        <span className="font-semibold text-[#684627]">
                          {formatBRL(proc.total)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}

