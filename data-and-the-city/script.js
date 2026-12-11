// Datawrapper responsive
window.addEventListener('message', function(event) {
  if (event.origin !== 'https://datawrapper.dwcdn.net') return;

  const heights = event.data && event.data['datawrapper-height'];
  if (!heights) return;

  document.querySelectorAll('iframe.datawrapper').forEach(frame => {
    if (frame.contentWindow === event.source) {
      const height = Object.values(heights)[0];

      if (typeof height === 'number' && height > 0) {
        frame.style.height = height + 'px';
      }
    }
  });
});

// RAWGraphs interactivo
(function() {

  const chart = document.getElementById('connections-chart');
  if (!chart) return;

  chart.style.pointerEvents = 'auto';

  const connections = [
    ['Samantha', 'Charlotte', 93],
    ['Charlotte', 'Samantha', 102],
    ['Samantha', 'Miranda', 106],
    ['Charlotte', 'Miranda', 113],
    ['Carrie', 'Charlotte', 115],
    ['Miranda', 'Samantha', 115],
    ['Charlotte', 'Carrie', 126],
    ['Miranda', 'Charlotte', 130],
    ['Carrie', 'Samantha', 148],
    ['Samantha', 'Carrie', 150],
    ['Miranda', 'Carrie', 203],
    ['Carrie', 'Miranda', 213]
  ];

  const colors = {
    Carrie: '#D47B9F',
    Samantha: '#D34C57',
    Charlotte: '#75A387',
    Miranda: '#9784C5'
  };

  const tooltip = document.createElement('div');

  tooltip.style.cssText = `
    position: fixed;
    display: none;
    z-index: 999999;
    pointer-events: none;
    background: white;
    border: 1px solid #e8c2d2;
    border-radius: 10px;
    padding: 14px 18px;
    box-shadow: 0 5px 20px rgba(0,0,0,.12);
    font-family: Arial, sans-serif;
    font-size: 13px;
    color: #333;
  `;

  document.body.appendChild(tooltip);

  let initializedDocument = null;

  function activate() {

    const doc = chart.contentDocument;
    if (!doc) return false;

    const ribbons = [...doc.querySelectorAll(
      '#chord_diagram > g[fill-opacity] > path'
    )];

    if (ribbons.length !== 12) return false;
    if (initializedDocument === doc) return true;

    initializedDocument = doc;

    function hide() {
      tooltip.style.display = 'none';

      ribbons.forEach(path => {
        path.style.opacity = '1';
        path.style.removeProperty('fill-opacity');
      });
    }

    function move(event) {

      const rect = chart.getBoundingClientRect();

      const x = rect.left + event.clientX + 15;
      const y = rect.top + event.clientY + 15;

      tooltip.style.left = Math.max(8, Math.min(
        x, window.innerWidth - tooltip.offsetWidth - 10
      )) + 'px';

      tooltip.style.top = Math.max(8, Math.min(
        y, window.innerHeight - tooltip.offsetHeight - 10
      )) + 'px';
    }

    ribbons.forEach((path, i) => {

      const [from, to, count] = connections[i];

      const percentage = (count / 1614 * 100)
        .toFixed(2)
        .replace('.', ',');

      path.style.cursor = 'pointer';
      path.style.pointerEvents = 'visiblePainted';
      path.style.transition = 'opacity 0.2s ease';

      path.addEventListener('pointerenter', event => {

        ribbons.forEach(other => {
          other.style.opacity = other === path ? '1' : '0.12';
        });

        path.style.fillOpacity = '0.95';

        tooltip.innerHTML = `
          <strong>
            <span style="color:${colors[from]}">${from}</span>
            →
            <span style="color:${colors[to]}">${to}</span>
          </strong>

          <div style="
            color:${colors[from]};
            font-size:18px;
            font-weight:bold;
            margin-top:8px;
          ">
            ♡ ${count} transiciones
          </div>

          <div style="color:#777; margin-top:5px;">
            ${percentage}% del total
          </div>
        `;

        tooltip.style.display = 'block';
        move(event);

      });

      path.addEventListener('pointermove', move);
      path.addEventListener('pointerleave', hide);

    });

    chart.addEventListener('mouseleave', hide);
    window.addEventListener('scroll', hide, true);

    return true;
  }

  chart.addEventListener('load', activate);

  // Esperar hasta que el SVG esté completamente cargado
  let attempts = 0;

  const timer = setInterval(() => {
    attempts++;

    if (activate() || attempts >= 100) {
      clearInterval(timer);
    }
  }, 100);

  activate();

})();
