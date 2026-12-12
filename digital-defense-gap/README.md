# The Digital Defense Gap

## Publicación en GitHub Pages

1. Copiar todos los archivos de esta carpeta a una carpeta llamada `digital-defense-gap` dentro del repositorio `infovis`.
2. Confirmar los cambios (commit). La página se abrirá en la URL de GitHub Pages seguida de `/digital-defense-gap/`.
3. Mantener juntos todos los archivos: index.html, style.css, charts.js, world.json, d3.min.js, topojson-client.min.js, digital_defense_gap_2024.csv y digital_defense_gap_3d.html.

Para previsualizar localmente, desde esta carpeta ejecutar `python3 -m http.server 8000` y abrir http://localhost:8000. No abrir index.html por doble clic: el navegador puede bloquear la lectura del CSV local.

## Reproducibilidad

Los dos gráficos D3 son adaptaciones de las celdas desarrolladas en Observable. Ambos leen el mismo CSV maestro entregado por el usuario. El HTML de Plotly es el resultado exportado desde Python a partir del mismo conjunto de datos. El archivo world.json contiene solamente geometrías, no indicadores.

Notebook Observable: https://observablehq.com/d/68899030885a0878

Fuentes y licencias: Data360 (ITU GCI y WDI); Country Codes (referencia geográfica); Natural Earth y World Atlas (cartografía de dominio público de Natural Earth); D3 y topojson-client (ISC).
