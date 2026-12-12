# Prompt 2 — Autenticação (Bela Lisboa)

Vamos criar a autenticação do sistema **Bela Lisboa**. O sistema deve permitir que a profissional crie uma conta e faça login utilizando o Neon Auth.

## Tela de Login
- Campo de email
- Campo de senha
- Botão "Entrar"
- Link "Não tem conta? Cadastre-se"

## Tela de Cadastro
- Campo de nome completo
- Campo de email
- Campo de senha
- Campo de confirmar senha
- Botão "Criar conta"
- Link "Já tem conta? Faça login"

## Regras importantes
- Após o cadastro, salvar o nome e email na tabela `profissionais` do Neon (vinculado ao `auth_user_id`)
- Após o login bem-sucedido, redirecionar para o Dashboard
- Se o login falhar, exibir mensagem de erro clara e amigável
- A senha deve ter no mínimo 9 caracteres
- Manter a sessão ativa para que não precise fazer login toda vez que abrir o sistema
- Se já estiver logado e tentar acessar a tela de login, redirecionar direto para o Dashboard

## Stack
- React + Vite
- TypeScript
- Tailwind CSS
- Shadcn/UI
- Neon Auth

## Design (Identidade Visual Bela Lisboa)
- Visual limpo, moderno, acolhedor e profissional
- Paleta oficial: Chocolate (`#684627`), Roasted Peach (`#DAA38F`), Whole Wheat (`#DFC49B`), Milky Coffee (`#9B7D61`), Cream (`#FED8A6`)
- Logotipo com o texto **"Bela Lisboa"** no topo de ambas as telas
