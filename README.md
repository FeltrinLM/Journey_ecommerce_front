# Journey Ecommerce Front

Loja de streetwear responsiva construída com Next.js, React, TypeScript e Tailwind CSS v4.

## Executar localmente

- `npm install` instala as dependências.
- `npm run dev` inicia o ambiente de desenvolvimento em `http://localhost:3000`.
- `npm run lint` verifica o código com ESLint.
- `npm run build` gera a versão de produção.

## Experiência atual

A página inicia apenas com o logotipo no centro. Ao rolar, ele encolhe e sobe enquanto o header se expande dos dois lados, revelando os links, o seletor de idioma e a alternância de tema. A inclinação muda ao longo do percurso para dar à composição uma sensação de encaixe manual. A seção do header é sticky durante o percurso e termina afastada do topo.

Os componentes da antiga demonstração de loja continuam isolados em `src/components/` para serem reutilizados quando as próximas seções forem definidas.

## Idiomas

O conteúdo é separado em `src/messages/pt.json` e `src/messages/en.json`. As rotas `/pt` e `/en` carregam somente o idioma solicitado; para adicionar uma língua, crie um novo dicionário e registre-o em `src/lib/i18n.ts`.

## Temas

As cores semânticas dos temas claro e escuro ficam em `src/app/theme.css`, separadas dos estilos de tela em `src/styles/storefront.module.css`.

## Layout responsivo

As regras por viewport ficam em `src/styles/storefront.desktop.css` e `src/styles/storefront.mobile.css`; os componentes expõem atributos `data-ui` estáveis para ajustar regiões sem depender dos nomes gerados pelo CSS Modules.

## Logo

O wordmark em `src/components/journey-logo.tsx` usa paths SVG separados por letra e herda a cor dos tokens de tema.

## 21st.dev

O CLI oficial do 21st.dev foi configurado e autenticado no VS Code deste computador. Foram testados a busca no catálogo, a recuperação do código de um componente e o verificador `21st check` para a página.
