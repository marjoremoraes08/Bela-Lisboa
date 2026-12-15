import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Edit2,
  Loader2,
  Plus,
  Receipt,
  X,
} from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { neon } from '../lib/neon';
import { CATEGORIAS_DESPESA, formatBRL } from '../lib/financeiro-utils';

interface Despesa {
  id: string;
  descricao: string;
  categoria: string;
  valor: number | string;
  data_despesa: string;
  status: 'pago' | 'pendente';
  observacoes: string | null;
}

function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function DespesasPage() {
  const [despesas, setDespesas] = useState<Despesa[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filtros
  const [dataInicio, setDataInicio] = useState('');
  const [dataFim, setDataFim] = useState('');
  const [categoriaFilter, setCategoriaFilter] = useState('Todas');

  // Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [descricao, setDescricao] = useState('');
  const [categoria, setCategoria] = useState<string>(CATEGORIAS_DESPESA[0]);
  const [valor, setValor] = useState('');
  const [dataDespesa, setDataDespesa] = useState(getTodayISO());
  const [status, setStatus] = useState<'pago' | 'pendente'>('pago');
  const [observacoes, setObservacoes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadDespesas = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: fetchError } = await neon
        .from('despesas')
        .select('id, descricao, categoria, valor, data_despesa, status, observacoes')
        .order('data_despesa', { ascending: false });

      if (fetchError) throw fetchError;
      setDespesas((data ?? []) as Despesa[]);
    } catch {
      setError('Não foi possível carregar as despesas.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDespesas();
  }, [loadDespesas]);

  const filteredDespesas = useMemo(() => {
    return despesas.filter((d) => {
      if (categoriaFilter !== 'Todas' && d.categoria !== categoriaFilter) {
        return false;
      }
      if (dataInicio && d.data_despesa < dataInicio) {
        return false;
      }
      if (dataFim && d.data_despesa > dataFim) {
        return false;
      }
      return true;
    });
  }, [despesas, categoriaFilter, dataInicio, dataFim]);

  const resumo = useMemo(() => {
    return filteredDespesas.reduce(
      (acc, d) => {
        const val = Number(d.valor || 0);
        acc.total += val;
        if (d.status === 'pago') {
          acc.pago += val;
        } else {
          acc.pendente += val;
        }
        return acc;
      },
      { total: 0, pago: 0, pendente: 0 }
    );
  }, [filteredDespesas]);

  function openNewModal() {
    setEditingId(null);
    setDescricao('');
    setCategoria(CATEGORIAS_DESPESA[0]);
    setValor('');
    setDataDespesa(getTodayISO());
    setStatus('pago');
    setObservacoes('');
    setFormError(null);
    setModalOpen(true);
  }

  function openEditModal(d: Despesa) {
    setEditingId(d.id);
    setDescricao(d.descricao);
    setCategoria(d.categoria);
    setValor(String(Number(d.valor || 0)));
    setDataDespesa(d.data_despesa);
    setStatus(d.status);
    setObservacoes(d.observacoes ?? '');
    setFormError(null);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    const numericValor = Number(valor.replace(',', '.'));
    if (!descricao.trim()) {
      setFormError('Informe a descrição da despesa.');
      return;
    }
    if (!Number.isFinite(numericValor) || numericValor <= 0) {
      setFormError('Informe um valor maior que zero.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        descricao: descricao.trim(),
        categoria,
        valor: numericValor,
        data_despesa: dataDespesa,
        status,
        observacoes: observacoes.trim() || null,
      };

      if (editingId) {
        const { error: updateError } = await neon
          .from('despesas')
          .update(payload)
          .eq('id', editingId);
        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await neon.from('despesas').insert(payload);
        if (insertError) throw insertError;
      }

      setModalOpen(false);
      await loadDespesas();
    } catch {
      setFormError('Erro ao salvar despesa. Tente novamente.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-[#684627]">Despesas</h1>
            <p className="text-sm text-[#9B7D61]">
              Controle de custos fixos, insumos e pagamentos do salão.
            </p>
          </div>

          <button
            type="button"
            onClick={openNewModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#684627] text-[#FED8A6] text-sm font-medium hover:bg-[#57391e] transition-colors"
          >
            <Plus className="w-4 h-4" />
            Nova Despesa
          </button>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-[#DAA38F]/20 border border-[#DAA38F] text-[#684627] text-sm">
            {error}
          </div>
        )}

        {/* Resumo */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-[#DFC49B]/60 p-5 shadow-sm">
            <div className="flex items-center justify-between text-[#9B7D61] text-sm">
              <span>Total no Período</span>
              <Receipt className="w-4 h-4 text-[#684627]" />
            </div>
            <p className="text-2xl font-bold text-[#684627] mt-2">
              {formatBRL(resumo.total)}
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-[#DFC49B]/60 p-5 shadow-sm">
            <div className="flex items-center justify-between text-[#9B7D61] text-sm">
              <span>Despesas Pagas</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-2xl font-bold text-emerald-700 mt-2">
              {formatBRL(resumo.pago)}
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-[#DFC49B]/60 p-5 shadow-sm">
            <div className="flex items-center justify-between text-[#9B7D61] text-sm">
              <span>Despesas Pendentes</span>
              <Clock className="w-4 h-4 text-[#DAA38F]" />
            </div>
            <p className="text-2xl font-bold text-[#684627] mt-2">
              {formatBRL(resumo.pendente)}
            </p>
          </div>
        </div>

        {/* Filtros e Tabela */}
        <div className="bg-white rounded-2xl border border-[#DFC49B]/60 p-6 shadow-sm space-y-4">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
              <div>
                <label className="block text-xs font-medium text-[#9B7D61] mb-1">
                  Data Inicial
                </label>
                <input
                  type="date"
                  value={dataInicio}
                  onChange={(e) => setDataInicio(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#DFC49B] bg-[#FFF9F2] text-sm text-[#684627]"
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
                  className="w-full px-3 py-2 rounded-xl border border-[#DFC49B] bg-[#FFF9F2] text-sm text-[#684627]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#9B7D61] mb-1">
                  Categoria
                </label>
                <select
                  value={categoriaFilter}
                  onChange={(e) => setCategoriaFilter(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#DFC49B] bg-[#FFF9F2] text-sm text-[#684627]"
                >
                  <option value="Todas">Todas</option>
                  {CATEGORIAS_DESPESA.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {(dataInicio || dataFim || categoriaFilter !== 'Todas') && (
              <button
                type="button"
                onClick={() => {
                  setDataInicio('');
                  setDataFim('');
                  setCategoriaFilter('Todas');
                }}
                className="px-3 py-2 rounded-xl border border-[#DFC49B] text-xs font-medium text-[#684627] hover:bg-[#FFF9F2]"
              >
                Limpar filtros
              </button>
            )}
          </div>

          {loading ? (
            <div className="py-12 flex justify-center text-[#684627]">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
          ) : filteredDespesas.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#9B7D61]">
              Nenhuma despesa encontrada para os filtros selecionados.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#DFC49B]/60 text-xs uppercase text-[#9B7D61]">
                    <th className="py-3 pr-4">Descrição</th>
                    <th className="py-3 px-3">Categoria</th>
                    <th className="py-3 px-3">Data</th>
                    <th className="py-3 px-3">Valor</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 pl-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DFC49B]/40 text-sm">
                  {filteredDespesas.map((d) => (
                    <tr key={d.id} className="hover:bg-[#FFF9F2]/60">
                      <td className="py-3.5 pr-4">
                        <p className="font-medium text-[#684627]">{d.descricao}</p>
                        {d.observacoes && (
                          <p className="text-xs text-[#9B7D61]">{d.observacoes}</p>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-[#9B7D61]">{d.categoria}</td>
                      <td className="py-3.5 px-3 text-[#684627]">
                        {new Date(`${d.data_despesa}T12:00:00`).toLocaleDateString(
                          'pt-BR'
                        )}
                      </td>
                      <td className="py-3.5 px-3 font-semibold text-[#684627]">
                        {formatBRL(d.valor)}
                      </td>
                      <td className="py-3.5 px-3">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-full text-xs font-medium border ${
                            d.status === 'pago'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-[#DAA38F]/25 text-[#684627] border-[#DAA38F]'
                          }`}
                        >
                          {d.status === 'pago' ? 'Pago' : 'Pendente'}
                        </span>
                      </td>
                      <td className="py-3.5 pl-3 text-right">
                        <button
                          type="button"
                          onClick={() => openEditModal(d)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#DFC49B] text-xs font-medium text-[#684627] hover:bg-[#FFF9F2]"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          Editar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Modal de Despesa */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl border border-[#DFC49B] shadow-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#684627]">
                {editingId ? 'Editar Despesa' : 'Nova Despesa'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-[#9B7D61] hover:text-[#684627]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-[#DAA38F]/20 border border-[#DAA38F] text-sm text-[#684627]">
                {formError}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#684627] mb-1">
                  Descrição
                </label>
                <input
                  type="text"
                  required
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  placeholder="Ex.: Compra de tinturas e oxidantes"
                  className="w-full px-3 py-2 rounded-xl border border-[#DFC49B] bg-[#FFF9F2] text-[#684627] focus:outline-none focus:ring-2 focus:ring-[#DAA38F]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-[#684627] mb-1">
                    Categoria
                  </label>
                  <select
                    value={categoria}
                    onChange={(e) => setCategoria(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DFC49B] bg-[#FFF9F2] text-[#684627] focus:outline-none focus:ring-2 focus:ring-[#DAA38F]"
                  >
                    {CATEGORIAS_DESPESA.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#684627] mb-1">
                    Valor (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={valor}
                    onChange={(e) => setValor(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DFC49B] bg-[#FFF9F2] text-[#684627] focus:outline-none focus:ring-2 focus:ring-[#DAA38F]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-[#684627] mb-1">
                    Data
                  </label>
                  <input
                    type="date"
                    required
                    value={dataDespesa}
                    onChange={(e) => setDataDespesa(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DFC49B] bg-[#FFF9F2] text-[#684627] focus:outline-none focus:ring-2 focus:ring-[#DAA38F]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#684627] mb-1">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) =>
                      setStatus(e.target.value as 'pago' | 'pendente')
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#DFC49B] bg-[#FFF9F2] text-[#684627] focus:outline-none focus:ring-2 focus:ring-[#DAA38F]"
                  >
                    <option value="pago">Pago</option>
                    <option value="pendente">Pendente</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#684627] mb-1">
                  Observações
                </label>
                <textarea
                  rows={2}
                  value={observacoes}
                  onChange={(e) => setObservacoes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#DFC49B] bg-[#FFF9F2] text-[#684627] focus:outline-none focus:ring-2 focus:ring-[#DAA38F]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#DFC49B] text-sm text-[#684627] hover:bg-[#FFF9F2]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#684627] text-[#FED8A6] text-sm font-medium hover:bg-[#57391e] disabled:opacity-60"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  Salvar Despesa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}

