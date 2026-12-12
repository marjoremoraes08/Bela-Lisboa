import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Wallet,
  CalendarCheck,
  Clock,
  Receipt,
  Loader2,
  ArrowRight,
} from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { neon } from '../lib/neon';

interface AgendamentoHoje {
  id: string;
  data_hora_inicio: string;
  status: string;
  clientes: { nome: string } | null;
  procedimentos: { nome: string } | null;
}

interface DashboardStats {
  faturamentoDia: number;
  faturamentoMes: number;
  agendamentosHoje: AgendamentoHoje[];
  pagamentosPendentes: number;
  despesasMes: number;
}

function formatBRL(value: number) {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats>({
    faturamentoDia: 0,
    faturamentoMes: 0,
    agendamentosHoje: [],
    pagamentosPendentes: 0,
    despesasMes: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    async function loadDashboard() {
      try {
        setLoading(true);
        setError(null);

        const now = new Date();
        const startOfDay = new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate(),
          0,
          0,
          0
        ).toISOString();
        const endOfDay = new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate(),
          23,
          59,
          59,
          999
        ).toISOString();
        const startOfMonth = new Date(
          now.getFullYear(),
          now.getMonth(),
          1,
          0,
          0,
          0
        ).toISOString();
        const startOfMonthDate = `${now.getFullYear()}-${String(
          now.getMonth() + 1
        ).padStart(2, '0')}-01`;

        const [
          pagamentosMesRes,
          agendamentosHojeRes,
          concluidosRes,
          todosPagamentosRes,
          despesasMesRes,
        ] = await Promise.all([
          neon
            .from('pagamentos')
            .select('valor, data_pagamento')
            .gte('data_pagamento', startOfMonth),
          neon
            .from('agendamentos')
            .select(
              'id, data_hora_inicio, status, clientes(nome), procedimentos(nome)'
            )
            .gte('data_hora_inicio', startOfDay)
            .lte('data_hora_inicio', endOfDay)
            .neq('status', 'cancelado')
            .order('data_hora_inicio', { ascending: true }),
          neon
            .from('agendamentos')
            .select('id, valor_previsto, valor_cobrado')
            .eq('status', 'concluido'),
          neon.from('pagamentos').select('agendamento_id, valor'),
          neon
            .from('despesas')
            .select('valor')
            .gte('data_despesa', startOfMonthDate),
        ]);

        if (!mounted) return;

        const pagamentosMes = (pagamentosMesRes.data ?? []) as Array<{
          valor: number | string;
          data_pagamento: string;
        }>;

        const faturamentoMes = pagamentosMes.reduce(
          (sum, p) => sum + Number(p.valor || 0),
          0
        );
        const faturamentoDia = pagamentosMes
          .filter(
            (p) => p.data_pagamento >= startOfDay && p.data_pagamento <= endOfDay
          )
          .reduce((sum, p) => sum + Number(p.valor || 0), 0);

        const pagosPorAgendamento = new Map<string, number>();
        for (const p of (todosPagamentosRes.data ?? []) as Array<{
          agendamento_id: string;
          valor: number | string;
        }>) {
          pagosPorAgendamento.set(
            p.agendamento_id,
            (pagosPorAgendamento.get(p.agendamento_id) ?? 0) +
              Number(p.valor || 0)
          );
        }

        const pagamentosPendentes = (
          (concluidosRes.data ?? []) as Array<{
            id: string;
            valor_previsto: number | string;
            valor_cobrado: number | string | null;
          }>
        ).reduce((sum, ag) => {
          const totalDevido = Number(
            ag.valor_cobrado ?? ag.valor_previsto ?? 0
          );
          const totalPago = pagosPorAgendamento.get(ag.id) ?? 0;
          const restante = Math.max(0, totalDevido - totalPago);
          return sum + restante;
        }, 0);

        const despesasMes = (
          (despesasMesRes.data ?? []) as Array<{ valor: number | string }>
        ).reduce((sum, d) => sum + Number(d.valor || 0), 0);

        setStats({
          faturamentoDia,
          faturamentoMes,
          agendamentosHoje:
            (agendamentosHojeRes.data as unknown as AgendamentoHoje[]) ?? [],
          pagamentosPendentes,
          despesasMes,
        });
      } catch {
        if (mounted) {
          setError('Não foi possível carregar os indicadores do Dashboard.');
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadDashboard();
    return () => {
      mounted = false;
    };
  }, []);

  const saldoLiquidoParcial = stats.faturamentoMes - stats.despesasMes;

  return (
    <AppShell>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-[#684627]">Dashboard</h2>
        <p className="text-sm text-[#9B7D61]">
          Resumo financeiro e agenda do dia em tempo real
        </p>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-[#DAA38F]/20 border border-[#DAA38F] text-sm text-[#684627]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16 text-[#9B7D61]">
          <Loader2 className="w-6 h-6 animate-spin mr-2" />
          Carregando indicadores...
        </div>
      ) : (
        <>
          {/* Cards de indicadores */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <div className="bg-white rounded-2xl border border-[#DFC49B]/60 p-5 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#9B7D61]">
                  Faturamento (Dia / Mês)
                </span>
                <div className="w-9 h-9 rounded-xl bg-[#FED8A6]/50 text-[#684627] flex items-center justify-center">
                  <Wallet className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-bold text-[#684627]">
                {formatBRL(stats.faturamentoDia)}
              </p>
              <p className="text-xs text-[#9B7D61] mt-1">
                No mês: {formatBRL(stats.faturamentoMes)}
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-[#DFC49B]/60 p-5 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#9B7D61]">
                  Agendamentos de Hoje
                </span>
                <div className="w-9 h-9 rounded-xl bg-[#DAA38F]/30 text-[#684627] flex items-center justify-center">
                  <CalendarCheck className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-bold text-[#684627]">
                {stats.agendamentosHoje.length}
              </p>
              <p className="text-xs text-[#9B7D61] mt-1">
                Atendimentos ativos para hoje
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-[#DFC49B]/60 p-5 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#9B7D61]">
                  Pagamentos Pendentes
                </span>
                <div className="w-9 h-9 rounded-xl bg-[#DFC49B]/40 text-[#684627] flex items-center justify-center">
                  <Clock className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-bold text-[#684627]">
                {formatBRL(stats.pagamentosPendentes)}
              </p>
              <p className="text-xs text-[#9B7D61] mt-1">
                Atendimentos concluídos a receber
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-[#DFC49B]/60 p-5 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#9B7D61]">
                  Despesas do Mês
                </span>
                <div className="w-9 h-9 rounded-xl bg-[#9B7D61]/20 text-[#684627] flex items-center justify-center">
                  <Receipt className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-bold text-[#684627]">
                {formatBRL(stats.despesasMes)}
              </p>
              <p className="text-xs text-[#9B7D61] mt-1">
                Saldo parcial: {formatBRL(saldoLiquidoParcial)}
              </p>
            </div>
          </div>

          {/* Lista resumida da Agenda de Hoje */}
          <div className="bg-white rounded-2xl border border-[#DFC49B]/60 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-[#684627]">
                Agenda de Hoje
              </h3>
              <Link
                to="/agenda"
                className="inline-flex items-center gap-1 text-sm font-medium text-[#684627] hover:underline"
              >
                Ver agenda completa
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {stats.agendamentosHoje.length === 0 ? (
              <p className="text-sm text-[#9B7D61] py-6 text-center">
                Nenhum agendamento registrado para hoje.
              </p>
            ) : (
              <div className="divide-y divide-[#DFC49B]/40">
                {stats.agendamentosHoje.map((ag) => (
                  <div
                    key={ag.id}
                    className="py-3 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="px-2.5 py-1 rounded-lg bg-[#FED8A6]/50 text-[#684627] text-xs font-semibold shrink-0">
                        {formatTime(ag.data_hora_inicio)}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#684627] truncate">
                          {ag.clientes?.nome || 'Cliente'}
                        </p>
                        <p className="text-xs text-[#9B7D61] truncate">
                          {ag.procedimentos?.nome || 'Procedimento'}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-[#DFC49B]/40 text-[#684627] capitalize shrink-0">
                      {ag.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </AppShell>
  );
}
