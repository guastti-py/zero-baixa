# Zero Baixa Barbearia

Site da Zero Baixa (Cabo Frio e Araruama, RJ). HTML, CSS e JavaScript estáticos, sem build e sem dependências.

## Rodar localmente

```bash
python -m http.server 5173
```

Abra http://localhost:5173.

## Estrutura

- `index.html`: a página inteira (12 seções).
- `assets/css/main.css`: design system (tokens no `:root`) e estilos, mobile-first.
- `assets/js/main.js`: escolha de unidade (salva e em `?unidade=`), status aberto/fechado pelos horários do AppBarber no fuso de São Paulo, animações de entrada, galeria ampliada, mapas sob demanda.
- `assets/img/`: fotos reais da Zero Baixa em WebP, em várias larguras. `_manifest.json` liga cada arquivo à foto original.
- `assets/fonts/`: Archivo variável (subconjunto latin), hospedada no próprio site.
- `PRODUCT.md`: fatos do negócio, links de agendamento, origem dos dados e o que falta.

## Dados

Serviços, preços (a partir de), durações e horários vêm do AppBarber, consultados em novembro de 2026. Ao mudar preços ou horários no AppBarber, atualize `index.html` (seções Serviços e Contato) e o objeto `UNIDADES` em `assets/js/main.js`.
