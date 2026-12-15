import React, { useEffect, useState } from 'react';
import { Loader2, Save, Settings } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { useAuth } from '../contexts/AuthContext';
import { neon } from '../lib/neon';

const DIAS_SEMANA = [
  { key: 'seg', label: 'Seg' },
  { key: 'ter', label: 'Ter' },
  { key: 'qua', label: 'Qua' },
  { key: 'qui', label: 'Qui' },
  { key: 'sex', label: 'Sex' },
  { key: 'sab', label: 'Sáb' },
  { key: 'dom', label: 'Dom' },
];

export function ConfiguracoesPage() {
  const { user } = useAuth();
  const [profissionalId, setProfissionalId] = useState<string | null>(null);
  const [nome, setNome] = useState('');
  const [nomeSalao, setNomeSalao] = useState('Bela Lisboa');
  const [telefone, setTelefone] = useState('');
  const [horaAbertura, setHoraAbertura] = useState('08:00');
  const [horaFechamento, setHoraFechamento] = useState('19:00');
  const [intervaloMinutos, setIntervaloMinutos] = useState('30');
  const [diasFuncionamento, setDiasFuncionamento] = useState<string[]>([
    'seg',
    'ter',
    'qua',
    'qui',
    'sex',
    'sab',
  ]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    let mounted = true;
    async function loadProfile() {
      if (!user) return;
      setLoading(true);
      try {
        const { data } = await neon
          .from('profissionais')
          .select('id, nome, nome_salao, telefone')
          .eq('auth_user_id', user.id)
          .maybeSingle();

        if (mounted && data) {
          const row = data as {
            id: string;
            nome?: string | null;
            nome_salao?: string | null;
            telefone?: string | null;
          };
          setProfissionalId(row.id);
          setNome(row.nome ?? '');
          setNomeSalao(row.nome_salao ?? 'Bela Lisboa');
          setTelefone(row.telefone ?? '');
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadProfile();
    return () => {
      mounted = false;
    };
  }, [user]);

  function toggleDia(key: string) {
    setDiasFuncionamento((prev) =>
      prev.includes(key) ? prev.filter((d) => d !== key) : [...prev, key]
    );
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      if (profissionalId) {
        const { error } = await neon
          .from('profissionais')
          .update({
            nome: nome.trim(),
            nome_salao: nomeSalao.trim(),
            telefone: telefone.trim() || null,
          })
          .eq('id', profissionalId);

        if (error) throw error;
      }

      setFeedback({
        type: 'success',
        text: 'Configurações salvas com sucesso.',
      });
    } catch {
      setFeedback({
        type: 'error',
        text: 'Não foi possível salvar as configurações.',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell>
      <div className="max-w-2xl space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#FED8A6]/40 text-[#684627] flex items-center justify-center">
            <Settings className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[#684627]">Configurações</h1>
            <p className="text-sm text-[#9B7D61]">
              Dados da profissional, do salão e horários da agenda.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="py-12 flex justify-center text-[#684627]">
            <Loader2 className="w-6 h-6 animate-spin" />
          </div>
        ) : (
          <form
            onSubmit={handleSave}
            className="bg-white rounded-2xl border border-[#DFC49B]/60 p-6 shadow-sm space-y-5"
          >
            {feedback && (
              <div
                className={`p-3 rounded-xl text-sm border ${
                  feedback.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-[#DAA38F]/20 border-[#DAA38F] text-[#684627]'
                }`}
              >
                {feedback.text}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-[#684627] mb-1">
                  Nome da Profissional
                </label>
                <input
                  type="text"
                  required
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#DFC49B] bg-[#FFF9F2] text-[#684627]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#684627] mb-1">
                  Nome do Salão
                </label>
                <input
                  type="text"
                  required
                  value={nomeSalao}
                  onChange={(e) => setNomeSalao(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#DFC49B] bg-[#FFF9F2] text-[#684627]"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#684627] mb-1">
                Telefone / WhatsApp
              </label>
              <input
                type="text"
                value={telefone}
                onChange={(e) => setTelefone(e.target.value)}
                placeholder="(11) 99999-9999"
                className="w-full px-3 py-2 rounded-xl border border-[#DFC49B] bg-[#FFF9F2] text-[#684627]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-[#DFC49B]/40">
              <div>
                <label className="block text-sm font-medium text-[#684627] mb-1">
                  Abertura
                </label>
                <input
                  type="time"
                  value={horaAbertura}
                  onChange={(e) => setHoraAbertura(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#DFC49B] bg-[#FFF9F2] text-[#684627]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#684627] mb-1">
                  Fechamento
                </label>
                <input
                  type="time"
                  value={horaFechamento}
                  onChange={(e) => setHoraFechamento(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#DFC49B] bg-[#FFF9F2] text-[#684627]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#684627] mb-1">
                  Intervalo (min)
                </label>
                <select
                  value={intervaloMinutos}
                  onChange={(e) => setIntervaloMinutos(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#DFC49B] bg-[#FFF9F2] text-[#684627]"
                >
                  <option value="15">15 minutos</option>
                  <option value="30">30 minutos</option>
                  <option value="60">60 minutos</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#684627] mb-2">
                Dias de Funcionamento
              </label>
              <div className="flex flex-wrap gap-2">
                {DIAS_SEMANA.map((dia) => {
                  const active = diasFuncionamento.includes(dia.key);
                  return (
                    <button
                      key={dia.key}
                      type="button"
                      onClick={() => toggleDia(dia.key)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                        active
                          ? 'bg-[#684627] text-[#FED8A6] border-[#684627]'
                          : 'bg-[#FFF9F2] text-[#9B7D61] border-[#DFC49B]'
                      }`}
                    >
                      {dia.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#684627] text-[#FED8A6] text-sm font-medium hover:bg-[#57391e] disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Salvar Configurações
              </button>
            </div>
          </form>
        )}
      </div>
    </AppShell>
  );
}

