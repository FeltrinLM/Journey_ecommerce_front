---
name: ui-ecommerce
description: Use esta skill ao criar ou refinar seções visuais de e-commerce (Hero, Cards de Produto, Carrinho lateral, Filtros, Checkout) garantindo alto padrão estético e conversão.
---

# Skill: Design e UI de E-commerce de Alto Padrão

## Quando ativar
Sempre que o usuário pedir para criar, estilizar ou melhorar uma página ou componente visual do e-commerce.

## Regras de execução passo a passo
1. **Inspiração primeiro:** Antes de escrever o JSX, use o `magic-mcp` para buscar um componente de referência moderno para a seção solicitada.
2. **Card de Produto:**
   - Imagem com `aspect-[4/5]` ou `aspect-square`, `object-cover` e zoom suave no hover (`group-hover:scale-105 transition-transform duration-500`).
   - Botão de ação rápida ("Adicionar" ou favorito) aparecendo de forma limpa sem poluir a foto.
   - Preço original riscado em `text-muted-foreground` e preço atual em destaque com `tabular-nums`.
3. **Carrinho Lateral (Drawer):**
   - Deve deslizar suavemente da direita para a esquerda, exibir resumo de itens, controle de `+`/`-` imediato, barra de progresso para frete grátis e botão de checkout fixo no rodapé.
4. **Micro-interações:**
   - Feedback visual imediato ao clicar em "Adicionar ao carrinho" (ex: ícone mudando para check ou toast discreto).
   - Transições suaves entre estados de filtro e ordenação.
5. **Revisão visual:**
   - Após implementar, use o `playwright` (quando o servidor local estiver rodando) para conferir responsividade em mobile (390px) e desktop (1440px).
