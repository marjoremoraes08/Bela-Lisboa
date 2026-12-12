# Projeto: Bela Lisboa — Regras de Negócio e Especificação

## Objetivo
Aplicativo web responsivo chamado **Bela Lisboa**, destinado à gestão de um salão de beleza individual, oferecendo um sistema profissional, moderno e intuitivo, acessível por celular e computador.

## Identidade Visual
- **Tema:** Moderno, limpo e organizado.
- **Paleta de Cores Oficial:**
  - **Chocolate:** `#684627` (RGB: `104, 70, 39`) — Cor primária / textos principais / destaques escuros.
  - **Roasted Peach:** `#DAA38F` (RGB: `218, 163, 143`) — Acentos secundários / botões de destaque / badges.
  - **Whole Wheat:** `#DFC49B` (RGB: `223, 196, 155`) — Bordas suaves / cards secundários / estados hover.
  - **Milky Coffee:** `#9B7D61` (RGB: `155, 125, 97`) — Textos secundários / ícones / subtítulos.
  - **Cream:** `#FED8A6` (RGB: `254, 216, 166`) — Fundos claros / realces suaves.
- **Componentes e Navegação:**
  - Cards com indicadores financeiros.
  - Ícones intuitivos.
  - Menu lateral fixo no computador e navegação adaptada ao celular (bottom bar / drawer).

## Módulos
1. **Dashboard**
2. **Agenda**
3. **Clientes**
4. **Procedimentos**
5. **Financeiro**
6. **Despesas**
7. **Relatórios**
8. **Configurações**

## Requisitos Funcionais
- Cadastro, edição, consulta e exclusão lógica (`ativo = false` / `deleted_at`) de clientes.
- Cadastro e manutenção de procedimentos (nome, duração padrão, valor previsto, status ativo/inativo).
- Calendário diário, semanal e mensal.
- Verificação de disponibilidade e prevenção de conflitos de horários.
- Reagendamento e cancelamento com registro de histórico.
- Registro de valores previstos e valores efetivamente cobrados.
- Controle de pagamentos parciais e pendentes.
- Fechamento financeiro diário.
- Relatórios de faturamento e recebimentos.
- Atalho de comunicação pelo WhatsApp (`https://wa.me/...`).
- Autenticação individual e proteção dos dados (RLS por usuário).

## Regras de Negócio Principais
1. **Isolamento de Dados (Multi-tenant / Individual):** Cada profissional acessa exclusivamente seus próprios registros via autenticação individual e Row Level Security (RLS) no banco de dados.
2. **Exclusão Lógica de Clientes:** Clientes não são removidos fisicamente do banco para preservar o histórico de agendamentos e financeiro; utiliza-se `ativo = false` e `deleted_at`.
3. **Prevenção de Conflitos na Agenda:** Um novo agendamento ou reagendamento não pode sobrepor o intervalo `[data_hora_inicio, data_hora_fim)` de outro agendamento ativo (não cancelado) da mesma profissional.
4. **Histórico de Alterações na Agenda:** Todo reagendamento ou cancelamento deve registrar motivo, data/hora anterior e nova data/hora (quando aplicável) na tabela de histórico.
5. **Valores Previstos vs. Efetivamente Cobrados:** O agendamento herda o valor previsto do procedimento, mas permite registrar o valor efetivamente cobrado no atendimento (descontos ou acréscimos).
6. **Pagamentos Parciais e Pendentes:** Um atendimento pode receber múltiplos pagamentos (ex.: sinal + restante). O status financeiro é calculado automaticamente (`pendente`, `parcial`, `pago`) comparando a soma dos pagamentos ao valor efetivamente cobrado.
7. **Fechamento Financeiro Diário:** Consolida entradas (pagamentos recebidos no dia) e saídas (despesas do dia), gerando saldo líquido diário e impedindo alterações retroativas sem registro após o fechamento.
8. **Integridade e Segurança:** Nenhuma credencial ou chave secreta é exposta no frontend; dados fictícios nunca são tratados como dados reais.

## Regras de Desenvolvimento
1. Antes de programar, analisar os requisitos.
2. Apresentar a arquitetura completa do projeto.
3. Apresentar a estrutura de pastas.
4. Definir o modelo de dados e os relacionamentos.
5. Descrever as regras de negócio.
6. Apresentar um plano de implementação por fases.
7. Não implementar todas as funcionalidades de uma vez.
8. Priorizar código organizado, reutilizável e seguro.
9. Não utilizar dados fictícios como se fossem dados reais.
10. Não expor credenciais ou variáveis secretas.
11. Criar testes para as regras financeiras e de agendamento.

