import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Plus,
  MessageCircle,
  Pencil,
  Trash2,
  X,
  Loader2,
  User,
} from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { neon } from '../lib/neon';
import { useAuth } from '../contexts/AuthContext';

interface Cliente {
  id: string;
  profissional_id: string;
  nome: string;
  telefone: string | null;
  whatsapp: string | null;
  email: string | null;
  data_nascimento: string | null;
  observacoes: string | null;
  ativo: boolean;
  ultimo_atendimento?: string | null;
}

interface ClienteForm {
  nome: string;
  telefone: string;
  whatsapp: string;
  email: string;
  data_nascimento: string;
  observacoes: string;
}

const emptyForm: ClienteForm = {
  nome: '',
  telefone: '',
  whatsapp: '',
  email: '',
  data_nascimento: '',
  observacoes: '',
};

function onlyDigits(value: string) {
  return value.replace(/\D/g, '');
}

function buildWhatsAppUrl(raw: string | null) {
  if (!raw) return null;
  const digits = onlyDigits(raw);
  if (!digits) return null;
  const withCountry = digits.startsWith('55') ? digits : `55${digits}`;
  return `https://wa.me/${withCountry}`;
}

export function ClientesPage() {
  const { user } = useAuth();
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [profissionalId, setProfissionalId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ClienteForm>(emptyForm);
  const [saving, setSaving] = useState(false);

  async function loadClientes() {
    if (!user) return;
    try {
      setLoading(true);
      const { data: profData } = await neon
        .from('profissionais')
        .select('id')
        .eq('auth_user_id', user.id)
        .maybeSingle();

      const profId = (profData as { id: string } | null)?.id ?? null;
      setProfissionalId(profId);

      const { data, error } = await neon
        .from('clientes')
        .select('*')
        .eq('ativo', true)
        .order('nome', { ascending: true });

      if (error) {
        setFeedback({ type: 'error', message: 'Erro ao carregar clientes.' });
        return;
      }

      setClientes((data as Cliente[]) ?? []);
    } catch {
      setFeedback({ type: 'error', message: 'Erro ao carregar clientes.' });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadClientes();
  }, [user]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return clientes;
    return clientes.filter(
      (c) =>
        c.nome.toLowerCase().includes(term) ||
        (c.telefone ?? '').toLowerCase().includes(term) ||
        (c.whatsapp ?? '').toLowerCase().includes(term)
    );
  }, [clientes, search]);

  function openNewModal() {
    setEditingId(null);
    setForm(emptyForm);
    setModalOpen(true);
  }

  function openEditModal(cliente: Cliente) {
    setEditingId(cliente.id);
    setForm({
      nome: cliente.nome,
      telefone: cliente.telefone ?? '',
      whatsapp: cliente.whatsapp ?? '',
      email: cliente.email ?? '',
      data_nascimento: cliente.data_nascimento ?? '',
      observacoes: cliente.observacoes ?? '',
    });
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form.nome.trim()) {
      setFeedback({
        type: 'error',
        message: 'O nome completo é obrigatório.',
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
      telefone: form.telefone.trim() || null,
      whatsapp: form.whatsapp.trim() || null,
      email: form.email.trim() || null,
      data_nascimento: form.data_nascimento || null,
      observacoes: form.observacoes.trim() || null,
      updated_at: new Date().toISOString(),
    };

    try {
      if (editingId) {
        const { error } = await neon
          .from('clientes')
          .update(payload)
          .eq('id', editingId);

        if (error) throw error;
        setFeedback({
          type: 'success',
          message: 'Cliente atualizado com sucesso!',
        });
      } else {
        const { error } = await neon.from('clientes').insert({
          ...payload,
          profissional_id: profissionalId,
          ativo: true,
        });

        if (error) throw error;
        setFeedback({
          type: 'success',
          message: 'Cliente cadastrado com sucesso!',
        });
      }

      setModalOpen(false);
      await loadClientes();
    } catch {
      setFeedback({
        type: 'error',
        message: 'Não foi possível salvar o cliente.',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleInactivate(cliente: Cliente) {
    const confirmed = window.confirm(
      `Deseja inativar o cliente "${cliente.nome}"? O histórico de atendimentos será preservado.`
    );
    if (!confirmed) return;

    try {
      const { error } = await neon
        .from('clientes')
        .update({
          ativo: false,
          deleted_at: new Date().toISOString(),
        })
        .eq('id', cliente.id);

      if (error) throw error;

      setFeedback({
        type: 'success',
        message: `Cliente "${cliente.nome}" inativado com sucesso.`,
      });
      await loadClientes();
    } catch {
      setFeedback({
        type: 'error',
        message: 'Não foi possível inativar o cliente.',
      });
    }
  }

  return (
    <AppShell>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-[#684627]">Clientes</h2>
          <p className="text-sm text-[#9B7D61]">
            Gerencie sua base de clientes com acesso rápido ao WhatsApp
          </p>
        </div>
        <button
          onClick={openNewModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#684627] hover:bg-[#684627]/90 text-[#FED8A6] text-sm font-semibold transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Novo Cliente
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

      {/* Busca */}
      <div className="mb-5 relative">
        <Search className="w-4 h-4 text-[#9B7D61] absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nome ou telefone..."
          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#DFC49B] bg-white text-sm text-[#684627] placeholder-[#9B7D61]/60 focus:outline-none focus:ring-2 focus:ring-[#DAA38F]"
        />
      </div>

      {/* Listagem */}
      {loading ? (
        <div className="flex items-center justify-center py-16 text-[#9B7D61]">
          <Loader2 className="w-6 h-6 animate-spin mr-2" />
          Carregando clientes...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#DFC49B]/60 p-10 text-center">
          <User className="w-8 h-8 text-[#9B7D61] mx-auto mb-2" />
          <p className="text-sm text-[#9B7D61]">
            {clientes.length === 0
              ? 'Nenhum cliente cadastrado ainda'
              : 'Nenhum cliente encontrado para a busca.'}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#DFC49B]/60 divide-y divide-[#DFC49B]/40 shadow-sm">
          {filtered.map((cliente) => {
            const waUrl = buildWhatsAppUrl(
              cliente.whatsapp || cliente.telefone
            );
            return (
              <div
                key={cliente.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-[#684627] truncate">
                    {cliente.nome}
                  </p>
                  <p className="text-xs text-[#9B7D61] mt-0.5">
                    {cliente.whatsapp || cliente.telefone || 'Sem telefone'}
                    {cliente.email ? ` • ${cliente.email}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {waUrl && (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FED8A6]/50 hover:bg-[#FED8A6] text-[#684627] text-xs font-medium transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      WhatsApp
                    </a>
                  )}
                  <button
                    onClick={() => openEditModal(cliente)}
                    aria-label={`Editar ${cliente.nome}`}
                    className="p-2 rounded-lg border border-[#DFC49B] text-[#684627] hover:bg-[#FED8A6]/35 transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleInactivate(cliente)}
                    aria-label={`Inativar ${cliente.nome}`}
                    className="p-2 rounded-lg border border-[#DAA38F] text-[#684627] hover:bg-[#DAA38F]/25 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Cadastro / Edição */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#684627]/40">
          <div className="w-full max-w-lg bg-white rounded-2xl border border-[#DFC49B] shadow-xl p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-bold text-[#684627]">
                {editingId ? 'Editar Cliente' : 'Novo Cliente'}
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
                  Nome completo *
                </label>
                <input
                  type="text"
                  required
                  value={form.nome}
                  onChange={(e) => setForm({ ...form, nome: e.target.value })}
                  placeholder="Nome do cliente"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DFC49B] text-sm text-[#684627] focus:outline-none focus:ring-2 focus:ring-[#DAA38F]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-[#684627] mb-1">
                    WhatsApp
                  </label>
                  <input
                    type="tel"
                    value={form.whatsapp}
                    onChange={(e) =>
                      setForm({ ...form, whatsapp: e.target.value })
                    }
                    placeholder="(11) 99999-9999"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DFC49B] text-sm text-[#684627] focus:outline-none focus:ring-2 focus:ring-[#DAA38F]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#684627] mb-1">
                    Telefone
                  </label>
                  <input
                    type="tel"
                    value={form.telefone}
                    onChange={(e) =>
                      setForm({ ...form, telefone: e.target.value })
                    }
                    placeholder="(11) 3333-3333"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DFC49B] text-sm text-[#684627] focus:outline-none focus:ring-2 focus:ring-[#DAA38F]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-[#684627] mb-1">
                    E-mail
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) =>
                      setForm({ ...form, email: e.target.value })
                    }
                    placeholder="cliente@email.com"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DFC49B] text-sm text-[#684627] focus:outline-none focus:ring-2 focus:ring-[#DAA38F]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#684627] mb-1">
                    Data de nascimento
                  </label>
                  <input
                    type="date"
                    value={form.data_nascimento}
                    onChange={(e) =>
                      setForm({ ...form, data_nascimento: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DFC49B] text-sm text-[#684627] focus:outline-none focus:ring-2 focus:ring-[#DAA38F]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#684627] mb-1">
                  Observações gerais
                </label>
                <textarea
                  rows={3}
                  value={form.observacoes}
                  onChange={(e) =>
                    setForm({ ...form, observacoes: e.target.value })
                  }
                  placeholder="Preferências, alergias a produtos, etc."
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DFC49B] text-sm text-[#684627] focus:outline-none focus:ring-2 focus:ring-[#DAA38F]"
                />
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

