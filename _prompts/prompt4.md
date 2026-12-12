# Prompt 4 — Clientes e Atalho WhatsApp (Bela Lisboa)

Agora vamos criar o módulo de **Clientes** do sistema **Bela Lisboa**, com listagem, cadastro, edição, consulta e exclusão lógica.

## Tela de Listagem de Clientes
- Exibir todos os clientes ativos (`ativo = true`) cadastrados pela profissional logada
- Cada item exibe: nome, telefone/WhatsApp, e data do último atendimento
- Campo de busca por nome ou telefone no topo da listagem
- Botão **"Novo Cliente"** para abrir o formulário de cadastro
- Botão/atalho direto para abrir conversa no **WhatsApp** (`https://wa.me/55...`)
- Ações para visualizar/editar e excluir logicamente (`ativo = false`, preenchendo `deleted_at`)
- Se não houver clientes cadastrados, exibir a mensagem `"Nenhum cliente cadastrado ainda"`

## Formulário de Cadastro / Edição
- Nome (obrigatório)
- Telefone
- WhatsApp (formatado)
- Email (formato email)
- Data de nascimento
- Observações gerais (preferências, alergias a produtos, etc.)

## Regras importantes
- O único campo obrigatório é o nome 
- Ao salvar, vincular o cliente à profissional logada via `profissional_id`
- Exclusão deve ser sempre lógica (`ativo = false`, `deleted_at = now()`), preservando histórico de agendamentos e pagamentos
- Exibir mensagem de sucesso ao salvar, editar ou inativar

## Design
- Seguir a paleta oficial Bela Lisboa (`#684627`, `#DAA38F`, `#DFC49B`, `#9B7D61`, `#FED8A6`)
- Layout responsivo para computador e celular
