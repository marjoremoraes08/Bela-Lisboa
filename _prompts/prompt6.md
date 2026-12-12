# Prompt 6 — Financeiro, Despesas e Fechamento Diário (Bela Lisboa)

Agora vamos criar os módulos **Financeiro** e **Despesas**, incluindo o **Fechamento Financeiro Diário**.

## Módulo Financeiro
- Listagem de atendimentos com:
  - Valor previsto (`valor_previsto`)
  - Valor efetivamente cobrado (`valor_cobrado`)
  - Total já pago (soma dos registros em `pagamentos`)
  - Saldo pendente (`valor_cobrado - total_pago`)
  - Status financeiro calculado: `Pendente`, `Parcial`, `Pago`
- **Registro de Pagamentos (incluindo parciais):**
  - Modal para registrar pagamento informando valor, forma de pagamento (`dinheiro`, `pix`, `cartao_credito`, `cartao_debito`, `outro`), data e observações
  - Impedir pagamento com valor negativo ou zero, e validar contra o saldo restante

## Módulo de Despesas
- Cadastro, edição e listagem de despesas (descrição, categoria, valor, data, status pago/pendente, observações)
- Filtros por período e categoria

## Fechamento Financeiro Diário
- Seleção da data de referência (padrão: hoje)
- Consolidação automática de:
  - Total de entradas recebidas no dia (`pagamentos`)
  - Total de despesas do dia (`despesas`)
  - Saldo líquido do dia (`total_entradas - total_despesas`)
- Botão **"Realizar Fechamento do Dia"** que grava o registro em `fechamentos_diarios`

## Regras importantes
- Criar testes unitários para cálculos de saldo pendente, status de pagamento (pendente/parcial/pago) e fechamento diário
- Todos os valores monetários formatados em Real brasileiro (`R$`)

## Design
- Seguir a paleta oficial Bela Lisboa (`#684627`, `#DAA38F`, `#DFC49B`, `#9B7D61`, `#FED8A6`)
