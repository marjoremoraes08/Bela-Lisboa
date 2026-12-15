import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  X,
  Loader2,
  CheckCircle2,
  XCircle,
  Clock,
  Trash2,
  MessageCircle,
} from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { neon } from '../lib/neon';
import { useAuth } from '../contexts/AuthContext';
import {
  calcularDataHoraFim,
  verificarConflitoHorario,
} from '../lib/agenda-utils';

type ViewMode = 'dia' | 'semana' | 'mes';

interface ClienteOption {
  id: string;
  nome: string;
}

interface ProcedimentoOption {
  id: string;
  nome: string;
  duracao_minutos: number;
  valor_padrao: number;
}

interface Agendamento {
  id: string;
  profissional_id: string;
  cliente_id: string;
  procedimento_id: string;
  data_hora_inicio: string;
  data_hora_fim: string;
  status: 'agendado' | 'confirmado' | 'concluido' | 'cancelado';
  valor_previsto: number;
  valor_cobrado: number | null;
  observacoes: string | null;
  clientes: {
    nome: string;
    whatsapp?: string | null;
    telefone?: string | null;
  } | null;
  procedimentos: { nome: string; duracao_minutos: number } | null;
}

function toLocalDateInput(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDateBR(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
  });
}

function formatBRL(value: number) {
  return Number(value).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export function AgendaPage() {
  const { user } = useAuth();
  const [view, setView] = useState<ViewMode>('dia');
  const [refDate, setRefDate] = useState<Date>(() => new Date());

  const [profissionalId, setProfissionalId] = useState<string | null>(null);
  const [agendamentos, setAgendamentos] = useState<Agendamento[]>([]);
  const [clientes, setClientes] = useState<ClienteOption[]>([]);
  const [procedimentos, setProcedimentos] = useState<ProcedimentoOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Modal Novo Agendamento
  const [novoOpen, setNovoOpen] = useState(false);
  const [clienteId, setClienteId] = useState('');
  const [procedimentoId, setProcedimentoId] = useState('');
  const [dataInput, setDataInput] = useState(() => toLocalDateInput(new Date()));
  const [horaInput, setHoraInput] = useState('09:00');
  const [obsInput, setObsInput] = useState('');
  const [saving, setSaving] = useState(false);

  // Modal Ação (Reagendar / Cancelar / Concluir)
  const [actionTarget, setActionTarget] = useState<Agendamento | null>(null);
  const [actionType, setActionType] = useState<
    'reagendar' | 'cancelar' | 'concluir' | null
  >(null);
  const [reagendarData, setReagendarData] = useState('');
  const [reagendarHora, setReagendarHora] = useState('');
  const [motivo, setMotivo] = useState('');
  const [valorCobrado, setValorCobrado] = useState('');

  async function loadData() {
    if (!user) return;
    try {
      setLoading(true);
      const { data: profData } = await neon
        .from('profissionais')
        .select('id')
        .eq('auth_user_id', user.id)
        .maybeSingle();

      setProfissionalId((profData as { id: string } | null)?.id ?? null);

      const [agRes, cliRes, procRes] = await Promise.all([
        neon
          .from('agendamentos')
          .select(
            '*, clientes(nome, whatsapp, telefone), procedimentos(nome, duracao_minutos)'
          )
          .order('data_hora_inicio', { ascending: true }),
        neon
          .from('clientes')
          .select('id, nome')
          .eq('ativo', true)
          .order('nome', { ascending: true }),
        neon
          .from('procedimentos')
          .select('id, nome, duracao_minutos, valor_padrao')
          .eq('ativo', true)
          .order('nome', { ascending: true }),
      ]);

      setAgendamentos((agRes.data as unknown as Agendamento[]) ?? []);
      setClientes((cliRes.data as ClienteOption[]) ?? []);
      setProcedimentos((procRes.data as ProcedimentoOption[]) ?? []);
    } catch {
      setFeedback({ type: 'error', message: 'Erro ao carregar a agenda.' });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [user]);

  const filteredAgendamentos = useMemo(() => {
    const start = new Date(refDate);
    const end = new Date(refDate);

    if (view === 'dia') {
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
    } else if (view === 'semana') {
      const day = start.getDay();
      start.setDate(start.getDate() - day);
      start.setHours(0, 0, 0, 0);
      end.setTime(start.getTime());
      end.setDate(end.getDate() + 6);
      end.setHours(23, 59, 59, 999);
    } else {
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
      end.setMonth(end.getMonth() + 1, 0);
      end.setHours(23, 59, 59, 999);
    }

    return agendamentos.filter((ag) => {
      const t = new Date(ag.data_hora_inicio).getTime();
      return t >= start.getTime() && t <= end.getTime();
    });
  }, [agendamentos, refDate, view]);

  function navigatePeriod(delta: number) {
    const next = new Date(refDate);
    if (view === 'dia') next.setDate(next.getDate() + delta);
    else if (view === 'semana') next.setDate(next.getDate() + delta * 7);
    else next.setMonth(next.getMonth() + delta);
    setRefDate(next);
  }

  async function handleCreateAgendamento(e: React.FormEvent) {
    e.preventDefault();
    if (!profissionalId) return;

    const proc = procedimentos.find((p) => p.id === procedimentoId);
    if (!clienteId) {
      setFeedback({
        type: 'error',
        message: 'Selecione um cliente.',
      });
      return;
    }

    const inicio = new Date(`${dataInput}T${horaInput}:00`);
    const fim = calcularDataHoraFim(inicio, proc?.duracao_minutos ?? 60);

    const conflito = verificarConflitoHorario(inicio, fim, agendamentos);
    if (conflito) {
      setFeedback({
        type: 'error',
        message: `Conflito de horário com ${
          conflito.clientes?.nome || 'outro atendimento'
        } (${formatTime(conflito.data_hora_inicio)} - ${formatTime(
          conflito.data_hora_fim
        )}).`,
      });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const { error } = await neon.from('agendamentos').insert({
        profissional_id: profissionalId,
        cliente_id: clienteId,
        procedimento_id: proc ? proc.id : null,
        data_hora_inicio: inicio.toISOString(),
        data_hora_fim: fim.toISOString(),
        status: 'agendado',
        valor_previsto: proc ? proc.valor_padrao : 0,
        observacoes: obsInput.trim() || null,
      });

      if (error) throw error;
      setNovoOpen(false);
      setObsInput('');
      setFeedback({
        type: 'success',
        message: 'Agendamento criado com sucesso!',
      });
      await loadData();
    } catch {
      setFeedback({
        type: 'error',
        message: 'Não foi possível criar o agendamento.',
      });
    } finally {
      setSaving(false);
    }
  }

  function openAction(
    ag: Agendamento,
    type: 'reagendar' | 'cancelar' | 'concluir'
  ) {
    setActionTarget(ag);
    setActionType(type);
    const d = new Date(ag.data_hora_inicio);
    setReagendarData(toLocalDateInput(d));
    setReagendarHora(
      `${String(d.getHours()).padStart(2, '0')}:${String(
        d.getMinutes()
      ).padStart(2, '0')}`
    );
    setMotivo('');
    setValorCobrado(String(ag.valor_cobrado ?? ag.valor_previsto));
  }

  async function handleConfirmAction(e: React.FormEvent) {
    e.preventDefault();
    if (!actionTarget || !actionType || !profissionalId) return;

    setSaving(true);
    setFeedback(null);

    try {
      if (actionType === 'reagendar') {
        const duracao = actionTarget.procedimentos?.duracao_minutos ?? 60;
        const novoInicio = new Date(`${reagendarData}T${reagendarHora}:00`);
        const novoFim = calcularDataHoraFim(novoInicio, duracao);

        const conflito = verificarConflitoHorario(
          novoInicio,
          novoFim,
          agendamentos,
          actionTarget.id
        );
        if (conflito) {
          setFeedback({
            type: 'error',
            message: 'O novo horário conflita com outro atendimento ativo.',
          });
          setSaving(false);
          return;
        }

        const { error } = await neon
          .from('agendamentos')
          .update({
            data_hora_inicio: novoInicio.toISOString(),
            data_hora_fim: novoFim.toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq('id', actionTarget.id);
        if (error) throw error;

        await neon.from('agendamento_historico').insert({
          agendamento_id: actionTarget.id,
          profissional_id: profissionalId,
          tipo_alteracao: 'reagendamento',
          data_hora_anterior: actionTarget.data_hora_inicio,
          data_hora_nova: novoInicio.toISOString(),
          motivo: motivo.trim() || 'Reagendamento',
        });

        setFeedback({
          type: 'success',
          message: 'Atendimento reagendado e histórico registrado!',
        });
      } else if (actionType === 'cancelar') {
        const { error } = await neon
          .from('agendamentos')
          .update({
            status: 'cancelado',
            updated_at: new Date().toISOString(),
          })
          .eq('id', actionTarget.id);
        if (error) throw error;

        await neon.from('agendamento_historico').insert({
          agendamento_id: actionTarget.id,
          profissional_id: profissionalId,
          tipo_alteracao: 'cancelamento',
          data_hora_anterior: actionTarget.data_hora_inicio,
          motivo: motivo.trim() || 'Cancelado pelo salão',
        });

        setFeedback({
          type: 'success',
          message: 'Agendamento cancelado com registro no histórico.',
        });
      } else if (actionType === 'concluir') {
        const valorFinal = Number(valorCobrado.replace(',', '.'));
        if (Number.isNaN(valorFinal) || valorFinal < 0) {
          setFeedback({
            type: 'error',
            message: 'Informe um valor cobrado válido.',
          });
          setSaving(false);
          return;
        }

        const { error } = await neon
          .from('agendamentos')
          .update({
            status: 'concluido',
            valor_cobrado: valorFinal,
            updated_at: new Date().toISOString(),
          })
          .eq('id', actionTarget.id);
        if (error) throw error;

        await neon.from('agendamento_historico').insert({
          agendamento_id: actionTarget.id,
          profissional_id: profissionalId,
          tipo_alteracao: 'conclusao',
          motivo: `Valor cobrado: ${formatBRL(valorFinal)}`,
        });

        setFeedback({
          type: 'success',
          message: 'Atendimento concluído!',
        });
      }

      setActionTarget(null);
      setActionType(null);
      await loadData();
    } catch {
      setFeedback({
        type: 'error',
        message: 'Erro ao atualizar o agendamento.',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-[#684627]">Agenda</h2>
          <p className="text-sm text-[#9B7D61]">
            Controle diário, semanal e mensal sem conflitos de horário
          </p>
        </div>
        <button
          onClick={() => setNovoOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#684627] hover:bg-[#684627]/90 text-[#FED8A6] text-sm font-semibold transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Novo Agendamento
        </button>
      </div>

      {feedback && (
        <div
          className={`fixed top-4 right-4 z-[60] max-w-sm w-full p-4 rounded-2xl border-2 shadow-lg flex items-start justify-between gap-3 text-sm ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
              : 'bg-red-50 border-red-500 text-red-800'
          }`}
        >
          <span className="font-medium">{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="shrink-0 opacity-70 hover:opacity-100 cursor-pointer"
            aria-label="Fechar notificação"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Controles de visualização e data */}
      <div className="bg-white rounded-2xl border border-[#DFC49B]/60 p-4 mb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="inline-flex rounded-xl bg-[#FFF9F2] p-1 border border-[#DFC49B]/50">
          {(['dia', 'semana', 'mes'] as ViewMode[]).map((m) => (
            <button
              key={m}
              onClick={() => setView(m)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer ${
                view === m
                  ? 'bg-[#684627] text-[#FED8A6]'
                  : 'text-[#684627] hover:bg-[#FED8A6]/35'
              }`}
            >
              {m === 'mes' ? 'Mês' : m}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => navigatePeriod(-1)}
            className="p-2 rounded-lg border border-[#DFC49B] text-[#684627] hover:bg-[#FED8A6]/35 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => setRefDate(new Date())}
            className="px-3 py-1.5 rounded-lg border border-[#DFC49B] text-xs font-semibold text-[#684627] hover:bg-[#FED8A6]/35 cursor-pointer"
          >
            Hoje
          </button>
          <span className="text-sm font-semibold text-[#684627] min-w-[120px] text-center">
            {refDate.toLocaleDateString('pt-BR', {
              day: view === 'dia' ? '2-digit' : undefined,
              month: 'short',
              year: 'numeric',
            })}
          </span>
          <button
            onClick={() => navigatePeriod(1)}
            className="p-2 rounded-lg border border-[#DFC49B] text-[#684627] hover:bg-[#FED8A6]/35 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Lista de agendamentos do período ou Calendário Mensal */}
      {loading ? (
        <div className="flex items-center justify-center py-16 text-[#9B7D61]">
          <Loader2 className="w-6 h-6 animate-spin mr-2" />
          Carregando agenda...
        </div>
      ) : view === 'mes' ? (
        <div className="bg-white rounded-2xl border border-[#DFC49B]/60 p-4 sm:p-6 shadow-sm">
          <div className="grid grid-cols-7 gap-2 text-center text-xs font-semibold text-[#9B7D61] mb-3">
            {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((dia) => (
              <div key={dia} className="py-1">
                {dia}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-2">
            {(() => {
              const year = refDate.getFullYear();
              const month = refDate.getMonth();
              const firstDayOfMonth = new Date(year, month, 1).getDay();
              const daysInMonth = new Date(year, month + 1, 0).getDate();
              const countsByDay = new Map<string, number>();

              for (const ag of filteredAgendamentos) {
                if (ag.status === 'cancelado') continue;
                const d = new Date(ag.data_hora_inicio);
                const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                countsByDay.set(key, (countsByDay.get(key) ?? 0) + 1);
              }

              const cells: React.ReactNode[] = [];
              for (let i = 0; i < firstDayOfMonth; i++) {
                cells.push(<div key={`empty-${i}`} className="h-20 sm:h-24 rounded-xl bg-[#FFF9F2]/40" />);
              }

              const today = new Date();
              for (let day = 1; day <= daysInMonth; day++) {
                const cellDate = new Date(year, month, day);
                const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                const count = countsByDay.get(key) ?? 0;
                const isToday =
                  today.getFullYear() === year &&
                  today.getMonth() === month &&
                  today.getDate() === day;

                cells.push(
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setRefDate(cellDate);
                      setView('dia');
                    }}
                    className={`h-20 sm:h-24 p-2 rounded-xl border text-left flex flex-col justify-between transition-colors cursor-pointer ${
                      count > 0
                        ? 'border-[#684627]/40 bg-[#FED8A6]/20 hover:bg-[#FED8A6]/40'
                        : 'border-[#DFC49B]/50 bg-white hover:bg-[#FFF9F2]'
                    } ${isToday ? 'ring-2 ring-[#684627]' : ''}`}
                  >
                    <span
                      className={`text-xs font-bold ${
                        isToday ? 'text-[#684627]' : 'text-[#9B7D61]'
                      }`}
                    >
                      {day}
                    </span>
                    {count > 0 && (
                      <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#684627] text-[#FED8A6] w-fit">
                        {count} {count === 1 ? 'cliente' : 'clientes'}
                      </span>
                    )}
                  </button>
                );
              }
              return cells;
            })()}
          </div>
        </div>
      ) : filteredAgendamentos.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#DFC49B]/60 p-10 text-center">
          <CalendarIcon className="w-8 h-8 text-[#9B7D61] mx-auto mb-2" />
          <p className="text-sm text-[#9B7D61]">
            Nenhum agendamento encontrado para este período.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredAgendamentos.map((ag) => (
            <div
              key={ag.id}
              className="bg-white rounded-2xl border border-[#DFC49B]/60 p-4 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                <div className="px-3 py-2 rounded-xl bg-[#FED8A6]/50 text-[#684627] text-center shrink-0">
                  <p className="text-xs font-bold">
                    {formatDateBR(ag.data_hora_inicio)}
                  </p>
                  <p className="text-xs">
                    {formatTime(ag.data_hora_inicio)} -{' '}
                    {formatTime(ag.data_hora_fim)}
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-[#684627]">
                    {ag.clientes?.nome || 'Cliente'}
                  </p>
                  <p className="text-xs text-[#9B7D61]">
                    {ag.procedimentos?.nome || 'Procedimento'} • Previsto:{' '}
                    {formatBRL(ag.valor_previsto)}
                    {ag.valor_cobrado != null
                      ? ` • Cobrado: ${formatBRL(ag.valor_cobrado)}`
                      : ''}
                  </p>
                  <span
                    className={`inline-block mt-1 text-[11px] font-medium px-2 py-0.5 rounded-full capitalize ${
                      ag.status === 'cancelado'
                        ? 'border border-red-500 bg-red-50 text-red-700'
                        : ag.status === 'concluido'
                          ? 'border border-emerald-500 bg-emerald-50 text-emerald-700'
                          : 'bg-[#DFC49B]/40 text-[#684627]'
                    }`}
                  >
                    {ag.status}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {ag.status !== 'cancelado' && ag.status !== 'concluido' && (
                  <>
                    <button
                      onClick={() => openAction(ag, 'concluir')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#684627] text-[#FED8A6] text-xs font-medium cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Concluir
                    </button>
                    <button
                      onClick={() => openAction(ag, 'reagendar')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#DFC49B] text-[#684627] text-xs font-medium hover:bg-[#FED8A6]/35 cursor-pointer"
                    >
                      <Clock className="w-3.5 h-3.5" />
                      Reagendar
                    </button>
                    <button
                      onClick={() => openAction(ag, 'cancelar')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#DAA38F] text-[#684627] text-xs font-medium hover:bg-[#DAA38F]/25 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Cancelar
                    </button>
                    {(() => {
                      const rawPhone =
                        ag.clientes?.whatsapp || ag.clientes?.telefone || '';
                      const digits = rawPhone.replace(/\D/g, '');
                      if (!digits) return null;
                      const phoneWithCountry = digits.startsWith('55')
                        ? digits
                        : `55${digits}`;
                      const dataStr = formatDateBR(ag.data_hora_inicio);
                      const horaStr = formatTime(ag.data_hora_inicio);
                      const procStr = ag.procedimentos?.nome
                        ? ` (${ag.procedimentos.nome})`
                        : '';
                      const msg = `Oi! \u{1F49C} Passando rapidinho pra lembrar do seu horário no Bela Lisboa no dia ${dataStr} às ${horaStr}${procStr}. Te espero!`;
                      const url = `https://wa.me/${phoneWithCountry}?text=${encodeURIComponent(msg)}`;
                      return (
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Enviar lembrete no WhatsApp"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-emerald-500 bg-emerald-50 text-emerald-700 text-xs font-medium hover:bg-emerald-100 transition-colors"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          WhatsApp
                        </a>
                      );
                    })()}
                  </>
                )}
                <button
                  type="button"
                  title="Remover agendamento"
                  onClick={async () => {
                    const { error } = await neon
                      .from('agendamentos')
                      .delete()
                      .eq('id', ag.id);
                    if (error) {
                      setFeedback({
                        type: 'error',
                        message: 'Não foi possível remover o agendamento.',
                      });
                      return;
                    }
                    setFeedback({
                      type: 'success',
                      message: 'Agendamento removido com sucesso.',
                    });
                    await loadData();
                  }}
                  className="inline-flex items-center justify-center p-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                  aria-label="Remover agendamento"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Novo Agendamento */}
      {novoOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#684627]/40">
          <div className="w-full max-w-md bg-white rounded-2xl border border-[#DFC49B] shadow-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-[#684627]">
                Novo Agendamento
              </h3>
              <button
                onClick={() => setNovoOpen(false)}
                className="p-1.5 rounded-lg text-[#9B7D61] hover:bg-[#FED8A6]/35 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateAgendamento} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#684627] mb-1">
                  Cliente *
                </label>
                <select
                  required
                  value={clienteId}
                  onChange={(e) => setClienteId(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DFC49B] text-sm text-[#684627] bg-white"
                >
                  <option value="">Selecione um cliente</option>
                  {clientes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nome}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#684627] mb-1">
                  Procedimento
                </label>
                <select
                  value={procedimentoId}
                  onChange={(e) => setProcedimentoId(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DFC49B] text-sm text-[#684627] bg-white"
                >
                  <option value="">Selecione um procedimento</option>
                  {procedimentos.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nome} ({p.duracao_minutos} min -{' '}
                      {formatBRL(p.valor_padrao)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-[#684627] mb-1">
                    Data *
                  </label>
                  <input
                    type="date"
                    required
                    value={dataInput}
                    onChange={(e) => setDataInput(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DFC49B] text-sm text-[#684627]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#684627] mb-1">
                    Horário *
                  </label>
                  <input
                    type="time"
                    required
                    value={horaInput}
                    onChange={(e) => setHoraInput(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DFC49B] text-sm text-[#684627]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#684627] mb-1">
                  Observações
                </label>
                <textarea
                  rows={2}
                  value={obsInput}
                  onChange={(e) => setObsInput(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DFC49B] text-sm text-[#684627]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setNovoOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#DFC49B] text-sm font-medium text-[#684627] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-xl bg-[#684627] text-[#FED8A6] text-sm font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Salvando...' : 'Agendar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Reagendar / Cancelar / Concluir */}
      {actionTarget && actionType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#684627]/40">
          <div className="w-full max-w-md bg-white rounded-2xl border border-[#DFC49B] shadow-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-[#684627] capitalize">
                {actionType} Atendimento
              </h3>
              <button
                onClick={() => {
                  setActionTarget(null);
                  setActionType(null);
                }}
                className="p-1.5 rounded-lg text-[#9B7D61] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmAction} className="space-y-4">
              {actionType === 'reagendar' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-[#684627] mb-1">
                      Nova Data
                    </label>
                    <input
                      type="date"
                      required
                      value={reagendarData}
                      onChange={(e) => setReagendarData(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-[#DFC49B] text-sm text-[#684627]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#684627] mb-1">
                      Novo Horário
                    </label>
                    <input
                      type="time"
                      required
                      value={reagendarHora}
                      onChange={(e) => setReagendarHora(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-[#DFC49B] text-sm text-[#684627]"
                    />
                  </div>
                </div>
              )}

              {actionType === 'concluir' && (
                <div>
                  <label className="block text-sm font-medium text-[#684627] mb-1">
                    Valor efetivamente cobrado (R$)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    required
                    value={valorCobrado}
                    onChange={(e) => setValorCobrado(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DFC49B] text-sm text-[#684627]"
                  />
                </div>
              )}

              {actionType !== 'concluir' && (
                <div>
                  <label className="block text-sm font-medium text-[#684627] mb-1">
                    Motivo
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={motivo}
                    onChange={(e) => setMotivo(e.target.value)}
                    placeholder="Informe o motivo para registro no histórico"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DFC49B] text-sm text-[#684627]"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setActionTarget(null);
                    setActionType(null);
                  }}
                  className="px-4 py-2 rounded-xl border border-[#DFC49B] text-sm font-medium text-[#684627] cursor-pointer"
                >
                  Voltar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-xl bg-[#684627] text-[#FED8A6] text-sm font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Salvando...' : 'Confirmar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}

