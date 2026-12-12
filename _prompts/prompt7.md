# Prompt 7 — Relatórios, Configurações e Revisão de Produção (Bela Lisboa)

Agora vamos finalizar os módulos **Relatórios** e **Configurações**, além de revisar segurança e build para produção do projeto **Bela Lisboa**.

## Módulo de Relatórios
- Filtro por período (data inicial e final)
- Relatório de **Faturamento** (valores previstos vs. efetivamente cobrados)
- Relatório de **Recebimentos** (por forma de pagamento e total recebido)
- Relatório de **Despesas e Lucro Líquido** no período
- Procedimentos mais realizados

## Módulo de Configurações
- Dados da profissional e do salão (`nome`, `nome_salao`, `telefone`)
- Horário de abertura e fechamento, dias de funcionamento e intervalo padrão da agenda

## Verificação de Produção e Segurança
1. Executar `npm run lint` e `npm run build` sem erros.
2. Validar que o RLS está ativo em todas as tabelas do Neon.
3. Garantir que nenhuma chave secreta ou `DATABASE_URL` está exposta em variáveis `VITE_*` ou versionada no Git.
4. Confirmar que `.env` está no `.gitignore` e `.env.example` possui apenas placeholders.
