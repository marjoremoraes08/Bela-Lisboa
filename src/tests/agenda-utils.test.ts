import { describe, expect, it } from 'vitest';
import {
  calcularDataHoraFim,
  intervalosSobrepoem,
  verificarConflitoHorario,
} from '../lib/agenda-utils';

describe('agenda-utils', () => {
  it('calcula corretamente a data/hora de término a partir da duração', () => {
    const fim = calcularDataHoraFim('2026-12-12T10:00:00Z', 45);
    expect(fim.toISOString()).toBe('2026-12-12T10:45:00.000Z');
  });

  it('detecta sobreposição parcial entre intervalos', () => {
    expect(
      intervalosSobrepoem(
        '2026-12-12T10:00:00Z',
        '2026-12-12T11:00:00Z',
        '2026-12-12T10:30:00Z',
        '2026-12-12T11:30:00Z'
      )
    ).toBe(true);
  });

  it('não acusa conflito quando um atendimento termina exatamente quando o próximo começa', () => {
    expect(
      intervalosSobrepoem(
        '2026-12-12T10:00:00Z',
        '2026-12-12T11:00:00Z',
        '2026-12-12T11:00:00Z',
        '2026-12-12T12:00:00Z'
      )
    ).toBe(false);
  });

  it('ignora agendamentos cancelados ao verificar conflito', () => {
    const conflito = verificarConflitoHorario(
      '2026-12-12T10:00:00Z',
      '2026-12-12T11:00:00Z',
      [
        {
          id: '1',
          data_hora_inicio: '2026-12-12T10:00:00Z',
          data_hora_fim: '2026-12-12T11:00:00Z',
          status: 'cancelado',
        },
      ]
    );
    expect(conflito).toBeNull();
  });

  it('ignora o próprio agendamento durante um reagendamento', () => {
    const conflito = verificarConflitoHorario(
      '2026-12-12T10:15:00Z',
      '2026-12-12T11:15:00Z',
      [
        {
          id: 'ag-1',
          data_hora_inicio: '2026-12-12T10:00:00Z',
          data_hora_fim: '2026-12-12T11:00:00Z',
          status: 'agendado',
        },
      ],
      'ag-1'
    );
    expect(conflito).toBeNull();
  });

  it('retorna o agendamento conflitante quando há sobreposição com horário ativo', () => {
    const conflito = verificarConflitoHorario(
      '2026-12-12T10:30:00Z',
      '2026-12-12T11:30:00Z',
      [
        {
          id: 'ag-1',
          data_hora_inicio: '2026-12-12T10:00:00Z',
          data_hora_fim: '2026-12-12T11:00:00Z',
          status: 'confirmado',
        },
      ]
    );
    expect(conflito?.id).toBe('ag-1');
  });
});

