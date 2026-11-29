# Réveillon no Sítio (31/12 a 03/01)

Site estático (HTML/CSS/JS) para o GitHub Pages.

## Trocar o link do Google Forms
Em `app.js`, linha `const FORM_URL = "..."`: cole o link do formulário (termina em `/viewform`).
O site cria o iframe e o botão "Abrir formulário" sozinho.

## Gerar a escala
1. Copie `scripts/participantes.exemplo.json` para `scripts/participantes.local.json` (o git ignora esse arquivo).
2. Preencha com as respostas do Forms (nome, categoria, sexo, dias).
3. Rode `python3 scripts/gerar_escala.py` (use `--seed 5` para sortear outra combinação).
4. Confira `data/escala.json`, depois faça commit e push. O site mostra a escala automaticamente.

Para voltar a mostrar "Em breve", troque `"publicada": true` por `false`.

**Nunca coloque resultados de sorteio no repositório: ele é público.**
