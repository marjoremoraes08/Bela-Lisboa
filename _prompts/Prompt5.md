# Prompt 5 — Procedimentos e Agenda (Bela Lisboa)

Agora vamos criar os módulos de **Procedimentos** e **Agenda** do sistema **Bela Lisboa**.

## Módulo de Procedimentos
- Listagem de procedimentos com nome, duração (em minutos), valor padrão e status (ativo/inativo)
- Cadastro e edição de procedimentos (nome, descrição, duração em minutos, valor padrão, ativo)
- Inativação lógica de procedimentos sem apagar histórico de atendimentos

## Módulo de Agenda
- Visualização em calendário **diário**, **semanal** e **mensal**
- Botão **"Novo Agendamento"** com seleção de:
  - Cliente (apenas clientes ativos)
  - Procedimento (preenche duração e `valor_previsto` automaticamente)
  - Data e hora de início (calcula `data_hora_fim` automaticamente pela duração)
  - Observações
- **Verificação de disponibilidade e prevenção de conflitos:**
  - Impedir criação ou reagendamento se houver sobreposição com outro agendamento não cancelado no mesmo intervalo `[data_hora_inicio, data_hora_fim)`
- **Reagendamento e Cancelamento com histórico:**
  - Permitir reagendar (alterando data/hora) ou cancelar, exigindo/registrando motivo na tabela `agendamento_historico`
- **Conclusão do Atendimento:**
  - Ao concluir, permitir informar o `valor_cobrado` efetivo (caso haja desconto ou acréscimo em relação ao `valor_previsto`)

## Regras importantes
- Todos os dados carregados e salvos no Neon em tempo real
- Criar testes unitários para a lógica de verificação de conflitos de horário

## Design
- Seguir a paleta oficial Bela Lisboa (`#684627`, `#DAA38F`, `#DFC49B`, `#9B7D61`, `#FED8A6`)
- Interface limpa e intuitiva tanto no computador quanto no celular
