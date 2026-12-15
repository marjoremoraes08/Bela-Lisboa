export interface IntervaloAgendamento {
  id?: string;
  data_hora_inicio: string | Date;
  data_hora_fim: string | Date;
  status?: string;
}

/**
 * Calcula a data/hora de término somando duracaoMinutos à data/hora de início.
 */
export function calcularDataHoraFim(
  inicio: string | Date,
  duracaoMinutos: number
): Date {
  const start = new Date(inicio);
  return new Date(start.getTime() + duracaoMinutos * 60_000);
}

/**
 * Verifica se dois intervalos [inicioA, fimA) e [inicioB, fimB) se sobrepõem.
 * Intervalos que apenas se tocam nas extremidades (ex.: 10:00-11:00 e 11:00-12:00) NÃO conflitam.
 */
export function intervalosSobrepoem(
  inicioA: string | Date,
  fimA: string | Date,
  inicioB: string | Date,
  fimB: string | Date
): boolean {
  const aStart = new Date(inicioA).getTime();
  const aEnd = new Date(fimA).getTime();
  const bStart = new Date(inicioB).getTime();
  const bEnd = new Date(fimB).getTime();

  return aStart < bEnd && bStart < aEnd;
}

/**
 * Verifica se um novo agendamento (ou reagendamento) conflita com agendamentos existentes.
 * Ignora agendamentos cancelados e o próprio agendamento sendo editado (ignoreId).
 */
export function verificarConflitoHorario<T extends IntervaloAgendamento>(
  novoInicio: string | Date,
  novoFim: string | Date,
  existentes: T[],
  ignoreId?: string
): T | null {
  for (const ag of existentes) {
    if (ignoreId && ag.id === ignoreId) continue;
    if (ag.status === 'cancelado') continue;
    if (
      intervalosSobrepoem(
        novoInicio,
        novoFim,
        ag.data_hora_inicio,
        ag.data_hora_fim
      )
    ) {
      return ag;
    }
  }
  return null;
}
