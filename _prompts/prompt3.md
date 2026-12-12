# Prompt 3 — Dashboard Principal (Bela Lisboa)

Agora vamos criar o Dashboard principal do sistema **Bela Lisboa**. Essa é a primeira tela que a profissional vê após fazer login.

## Layout Responsivo
- **Computador:** Menu lateral fixo com logo **"Bela Lisboa"** e as opções: Dashboard, Agenda, Clientes, Procedimentos, Financeiro, Despesas, Relatórios, Configurações.
- **Celular:** Navegação adaptada (barra inferior + menu drawer).
- Área principal com os cards de indicadores financeiros e resumo do dia.

## Cards de Informação
O Dashboard deve exibir indicadores reais carregados do Neon:

### Card 1 — Faturamento do Dia / Mês
- Exibe o valor total recebido no dia atual e no mês atual (com base em `pagamentos`).

### Card 2 — Agendamentos de Hoje
- Exibe a quantidade e lista resumida dos atendimentos agendados para o dia atual, com horário, cliente, procedimento e status.

### Card 3 — Pagamentos Pendentes
- Exibe o total a receber de atendimentos concluídos com pagamento pendente ou parcial.

### Card 4 — Despesas do Mês
- Exibe o total de despesas registradas no mês atual e o saldo líquido parcial.

## Regras importantes
- Todos os dados devem ser carregados do Neon em tempo real
- Exibir apenas dados da profissional logada
- Nunca utilizar dados fictícios como se fossem dados reais; quando não houver registros, exibir estado vazio amigável

## Design
- Seguir a paleta oficial Bela Lisboa (`#684627`, `#DAA38F`, `#DFC49B`, `#9B7D61`, `#FED8A6`)
- Cards com indicadores financeiros claros e ícones intuitivos
