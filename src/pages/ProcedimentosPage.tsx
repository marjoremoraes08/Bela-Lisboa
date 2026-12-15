import React, { useEffect, useState } from 'react';
import {
  Plus,
  Pencil,
  Scissors,
  Clock,
  X,
  Loader2,
  Power,
} from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { neon } from '../lib/neon';
import { useAuth } from '../contexts/AuthContext';

interface Procedimento {
  id: string;
  profissional_id: string;
  nome: string;
  descricao: string | null;
  duracao_minutos: number;
  valor_padrao: number;
  ativo: boolean;
}

interface ProcedimentoForm {
  nome: string;
  descricao: string;
  duracao_minutos: string;
  valor_padrao: string;
  ativo: boolean;
}

const emptyForm: ProcedimentoForm = {
  nome: '',
  descricao: '',
  duracao_minutos: '60',
  valor_padrao: '',
  ativo: true,
};

function formatBRL(value: number) {
  return Number(value).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export function ProcedimentosPage() {
  const { user } = useAuth();
  const [procedimentos, setProcedimentos] = useState<Procedimento[]>([]);
  const [profissionalId, setProfissionalId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ProcedimentoForm>(emptyForm);
  const [saving, setSaving] = useState(false);

  async function loadProcedimentos() {
    if (!user) return;
    try {
      setLoading(true);
      const { data: profData } = await neon
        .from('profissionais')
        .select('id')
        .eq('auth_user_id', user.id)
        .maybeSingle();

      setProfissionalId((profData as { id: string } | null)?.id ?? null);

      const { data, error } = await neon
        .from('procedimentos')
        .select('*')
        .order('ativo', { ascending: false })
        .order('nome', { ascending: true });

      if (error) throw error;
      setProcedimentos((data as Procedimento[]) ?? []);
    } catch {
      setFeedback({
        type: 'error',
        message: 'Erro ao carregar procedimentos.',
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProcedimentos();
  }, [user]);

  function openNewModal() {
    setEditingId(null);
    setForm(emptyForm);
    setModalOpen(true);
  }

  function openEditModal(proc: Procedimento) {
    setEditingId(proc.id);
    setForm({
      nome: proc.nome,
      descricao: proc.descricao ?? '',
      duracao_minutos: String(proc.duracao_minutos),
      valor_padrao: String(proc.valor_padrao),
      ativo: proc.ativo,
    });
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const duracao = Number(form.duracao_minutos);
    const valor = Number(form.valor_padrao.replace(',', '.'));

    if (!form.nome.trim() || duracao <= 0 || Number.isNaN(valor) || valor < 0) {
      setFeedback({
        type: 'error',
        message: 'Preencha nome, duração válida (> 0) e valor padrão (>= 0).',
      });
      return;
    }

    if (!profissionalId && !editingId) {
      setFeedback({
        type: 'error',
        message: 'Perfil profissional não encontrado.',
      });
      return;
    }

    setSaving(true);
    setFeedback(null);

    const payload = {
      nome: form.nome.trim(),
      descricao: form.descricao.trim() || null,
      duracao_minutos: duracao,
      valor_padrao: valor,
      ativo: form.ativo,
      updated_at: new Date().toISOString(),
    };

    try {
      if (editingId) {
        const { error } = await neon
          .from('procedimentos')
          .update(payload)
          .eq('id', editingId);
        if (error) throw error;
        setFeedback({
          type: 'success',
          message: 'Procedimento atualizado com sucesso!',
        });
      } else {
        const { error } = await neon.from('procedimentos').insert({
          ...payload,
          profissional_id: profissionalId,
        });
        if (error) throw error;
        setFeedback({
          type: 'success',
          message: 'Procedimento cadastrado com sucesso!',
        });
      }

      setModalOpen(false);
      await loadProcedimentos();
    } catch {
      setFeedback({
        type: 'error',
        message: 'Não foi possível salvar o procedimento.',
      });
    } finally {
      setSaving(false);
    }
  }

  async function toggleAtivo(proc: Procedimento) {
    try {
      const { error } = await neon
        .from('procedimentos')
        .update({
          ativo: !proc.ativo,
          updated_at: new Date().toISOString(),
        })
        .eq('id', proc.id);
      if (error) throw error;

      setFeedback({
        type: 'success',
        message: `Procedimento "${proc.nome}" ${
          proc.ativo ? 'inativado' : 'ativado'
        } com sucesso.`,
      });
      await loadProcedimentos();
    } catch {
      setFeedback({
        type: 'error',
        message: 'Erro ao alterar status do procedimento.',
      });
    }
  }

  return (
    <AppShell>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-[#684627]">Procedimentos</h2>
          <p className="text-sm text-[#9B7D61]">
            Cadastre os serviços, durações e valores padrão do salão
          </p>
        </div>
        <button
          onClick={openNewModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#684627] hover:bg-[#684627]/90 text-[#FED8A6] text-sm font-semibold transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Novo Procedimento
        </button>
      </div>

      {feedback && (
        <div
          className={`mb-5 p-3.5 rounded-xl border text-sm ${
            feedback.type === 'success'
              ? 'bg-[#FED8A6]/40 border-[#DFC49B] text-[#684627]'
              : 'bg-[#DAA38F]/20 border-[#DAA38F] text-[#684627]'
          }`}
        >
          {feedback.message}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16 text-[#9B7D61]">
          <Loader2 className="w-6 h-6 animate-spin mr-2" />
          Carregando procedimentos...
        </div>
      ) : procedimentos.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#DFC49B]/60 p-10 text-center">
          <Scissors className="w-8 h-8 text-[#9B7D61] mx-auto mb-2" />
          <p className="text-sm text-[#9B7D61]">
            Nenhum procedimento cadastrado ainda.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {procedimentos.map((proc) => (
            <div
              key={proc.id}
              className={`bg-white rounded-2xl border p-5 shadow-sm flex flex-col justify-between gap-4 ${
                proc.ativo
                  ? 'border-[#DFC49B]/60'
                  : 'border-[#DFC49B]/30 opacity-65'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold text-[#684627]">{proc.nome}</h3>
                  <span
                    className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${
                      proc.ativo
                        ? 'bg-[#FED8A6]/60 text-[#684627]'
                        : 'bg-[#DFC49B]/40 text-[#9B7D61]'
                    }`}
                  >
                    {proc.ativo ? 'Ativo' : 'Inativo'}
                  </span>
                </div>
                {proc.descricao && (
                  <p className="text-xs text-[#9B7D61] mt-1">
                    {proc.descricao}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[#DFC49B]/40">
                <div className="flex items-center gap-4 text-sm">
                  <span className="inline-flex items-center gap-1 text-[#9B7D61]">
                    <Clock className="w-3.5 h-3.5" />
                    {proc.duracao_minutos} min
                  </span>
                  <span className="font-bold text-[#684627]">
                    {formatBRL(proc.valor_padrao)}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => openEditModal(proc)}
                    aria-label={`Editar ${proc.nome}`}
                    className="p-2 rounded-lg border border-[#DFC49B] text-[#684627] hover:bg-[#FED8A6]/35 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => toggleAtivo(proc)}
                    aria-label={
                      proc.ativo
                        ? `Inativar ${proc.nome}`
                        : `Ativar ${proc.nome}`
                    }
                    className="p-2 rounded-lg border border-[#DAA38F] text-[#684627] hover:bg-[#DAA38F]/25 cursor-pointer"
                  >
                    <Power className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#684627]/40">
          <div className="w-full max-w-md bg-white rounded-2xl border border-[#DFC49B] shadow-xl p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-bold text-[#684627]">
                {editingId ? 'Editar Procedimento' : 'Novo Procedimento'}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-[#9B7D61] hover:bg-[#FED8A6]/35 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#684627] mb-1">
                  Nome do procedimento *
                </label>
                <input
                  type="text"
                  required
                  value={form.nome}
                  onChange={(e) => setForm({ ...form, nome: e.target.value })}
                  placeholder="Ex.: Escova modelada"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DFC49B] text-sm text-[#684627] focus:outline-none focus:ring-2 focus:ring-[#DAA38F]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#684627] mb-1">
                  Descrição
                </label>
                <textarea
                  rows={2}
                  value={form.descricao}
                  onChange={(e) =>
                    setForm({ ...form, descricao: e.target.value })
                  }
                  placeholder="Detalhes opcionais"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DFC49B] text-sm text-[#684627] focus:outline-none focus:ring-2 focus:ring-[#DAA38F]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-[#684627] mb-1">
                    Duração (min) *
                  </label>
                  <input
                    type="number"
                    min={5}
                    step={5}
                    required
                    value={form.duracao_minutos}
                    onChange={(e) =>
                      setForm({ ...form, duracao_minutos: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DFC49B] text-sm text-[#684627] focus:outline-none focus:ring-2 focus:ring-[#DAA38F]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#684627] mb-1">
                    Valor padrão (R$) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    required
                    value={form.valor_padrao}
                    onChange={(e) =>
                      setForm({ ...form, valor_padrao: e.target.value })
                    }
                    placeholder="120.00"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DFC49B] text-sm text-[#684627] focus:outline-none focus:ring-2 focus:ring-[#DAA38F]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#DFC49B] text-sm font-medium text-[#684627] hover:bg-[#FED8A6]/35 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-xl bg-[#684627] hover:bg-[#684627]/90 text-[#FED8A6] text-sm font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Salvando...' : 'Salvar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}

