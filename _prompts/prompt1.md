# Prompt 1 — Base do projeto + Neon completo (Bela Lisboa)

Você vai criar o banco de dados para o sistema de gestão de salão de beleza individual **Bela Lisboa**. Você tem acesso ao Neon via MCP e pode criar toda a estrutura diretamente via MCP, sem necessidade de copiar SQL manualmente.

Crie as seguintes tabelas com todos os campos abaixo:

## Tabela `profissionais`
- `id` (uuid, primary key, gerado automaticamente)
- `auth_user_id` (text, unique, referência ao usuário do Neon Auth)
- `nome` (text, not null)
- `email` (text, not null, unique)
- `nome_salao` (text, default 'Bela Lisboa')
- `telefone` (text)
- `created_at` (timestamp with time zone, default now())

## Tabela `clientes`
- `id` (uuid, primary key, gerado automaticamente)
- `profissional_id` (uuid, foreign key → `profissionais.id`, not null)
- `nome` (text, not null)
- `telefone` (text)
- `whatsapp` (text)
- `email` (text)
- `data_nascimento` (date)
- `observacoes` (text)
- `ativo` (boolean, not null, default true) — exclusão lógica
- `deleted_at` (timestamp with time zone)
- `created_at` (timestamp with time zone, default now())
- `updated_at` (timestamp with time zone, default now())

## Tabela `procedimentos`
- `id` (uuid, primary key, gerado automaticamente)
- `profissional_id` (uuid, foreign key → `profissionais.id`, not null)
- `nome` (text, not null)
- `descricao` (text)
- `duracao_minutos` (integer, not null)
- `valor_padrao` (numeric(10,2), not null)
- `ativo` (boolean, not null, default true)
- `created_at` (timestamp with time zone, default now())
- `updated_at` (timestamp with time zone, default now())

## Tabela `agendamentos`
- `id` (uuid, primary key, gerado automaticamente)
- `profissional_id` (uuid, foreign key → `profissionais.id`, not null)
- `cliente_id` (uuid, foreign key → `clientes.id`, not null)
- `procedimento_id` (uuid, foreign key → `procedimentos.id`, not null)
- `data_hora_inicio` (timestamp with time zone, not null)
- `data_hora_fim` (timestamp with time zone, not null)
- `status` (text, not null, default 'agendado') — `'agendado' | 'confirmado' | 'concluido' | 'cancelado'`
- `valor_previsto` (numeric(10,2), not null)
- `valor_cobrado` (numeric(10,2))
- `observacoes` (text)
- `created_at` (timestamp with time zone, default now())
- `updated_at` (timestamp with time zone, default now())

## Tabela `agendamento_historico`
- `id` (uuid, primary key, gerado automaticamente)
- `agendamento_id` (uuid, foreign key → `agendamentos.id`, not null)
- `profissional_id` (uuid, foreign key → `profissionais.id`, not null)
- `tipo_alteracao` (text, not null) — `'reagendamento' | 'cancelamento' | 'conclusao'`
- `data_hora_anterior` (timestamp with time zone)
- `data_hora_nova` (timestamp with time zone)
- `motivo` (text)
- `created_at` (timestamp with time zone, default now())

## Tabela `pagamentos`
- `id` (uuid, primary key, gerado automaticamente)
- `profissional_id` (uuid, foreign key → `profissionais.id`, not null)
- `agendamento_id` (uuid, foreign key → `agendamentos.id`, not null)
- `valor` (numeric(10,2), not null)
- `forma_pagamento` (text, not null) — `'dinheiro' | 'pix' | 'cartao_credito' | 'cartao_debito' | 'outro'`
- `data_pagamento` (timestamp with time zone, not null, default now())
- `observacoes` (text)
- `created_at` (timestamp with time zone, default now())

## Tabela `despesas`
- `id` (uuid, primary key, gerado automaticamente)
- `profissional_id` (uuid, foreign key → `profissionais.id`, not null)
- `descricao` (text, not null)
- `categoria` (text, not null)
- `valor` (numeric(10,2), not null)
- `data_despesa` (date, not null)
- `pago` (boolean, not null, default true)
- `observacoes` (text)
- `created_at` (timestamp with time zone, default now())

## Tabela `fechamentos_diarios`
- `id` (uuid, primary key, gerado automaticamente)
- `profissional_id` (uuid, foreign key → `profissionais.id`, not null)
- `data_referencia` (date, not null)
- `total_entradas` (numeric(10,2), not null, default 0)
- `total_despesas` (numeric(10,2), not null, default 0)
- `saldo_liquido` (numeric(10,2), not null, default 0)
- `observacoes` (text)
- `fechado_em` (timestamp with time zone, not null, default now())

## Tabela `configuracoes`
- `id` (uuid, primary key, gerado automaticamente)
- `profissional_id` (uuid, foreign key → `profissionais.id`, not null, unique)
- `horario_abertura` (text, default '08:00')
- `horario_fechamento` (text, default '19:00')
- `dias_funcionamento` (text array, default array['seg','ter','qua','qui','sex','sab'])
- `intervalo_padrao_minutos` (integer, default 30)
- `updated_at` (timestamp with time zone, default now())

Após criar todas as tabelas e relacionamentos, ative o Row Level Security (RLS) em todas as tabelas para garantir que cada profissional acesse apenas os seus próprios dados (`auth.uid()`). Configure as policies necessárias para isso.

Por fim, confirme que tudo foi criado corretamente listando as tabelas e seus campos.
