// Datawrapper: altura responsive.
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

// RAWGraphs: The Connections.
const chart = document.getElementById('connections-chart');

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

const total = 1614;

if (chart) {
  const tooltip = document.createElement('div');

  tooltip.style.cssText = `
    position: fixed;
    display: none;
    pointer-events: none;
    z-index: 9999;
    background: white;
    border: 1px solid #e8c2d2;
    border-radius: 10px;
    padding: 14px 18px;
    box-shadow: 0 5px 20px rgba(0,0,0,0.10);
    font-family: Arial, sans-serif;
    font-size: 13px;
    color: #333;
  `;

  document.body.appendChild(tooltip);

  function initConnections() {
    const svg = chart.contentDocument;

    if (!svg || !svg.getElementById('chord_diagram')) return;

    const ribbons = [...svg.querySelectorAll(
      '#chord_diagram > g[fill-opacity] > path'
    )];

    if (ribbons.length !== connections.length) return;

    if (svg.documentElement.hasAttribute('data-interactive')) return;

    svg.documentElement.setAttribute('data-interactive', 'true');

    function hideTooltip() {
      tooltip.style.display = 'none';

      ribbons.forEach(ribbon => {
        ribbon.style.opacity = '1';
        ribbon.style.removeProperty('fill-opacity');
      });
    }

    function moveTooltip(event) {
      const rect = chart.getBoundingClientRect();

      const x = rect.left + event.clientX + 15;
      const y = rect.top + event.clientY + 15;

      tooltip.style.left = Math.max(8, Math.min(
        x,
        window.innerWidth - tooltip.offsetWidth - 10
      )) + 'px';

      tooltip.style.top = Math.max(8, Math.min(
        y,
        window.innerHeight - tooltip.offsetHeight - 10
      )) + 'px';
    }

    ribbons.forEach((ribbon, index) => {
      const [from, to, count] = connections[index];

      const percentage = (count / total * 100)
        .toFixed(2)
        .replace('.', ',');

      ribbon.style.cursor = 'pointer';
      ribbon.style.transition = 'opacity .2s ease';

      ribbon.addEventListener('mouseenter', event => {

        ribbons.forEach(other => {
          other.style.opacity = other === ribbon ? '1' : '0.12';
        });

        ribbon.style.fillOpacity = '0.9';

        tooltip.innerHTML = `
          <strong>
            <span style="color:${colors[from]}">${from}</span>
            →
            <span style="color:${colors[to]}">${to}</span>
          </strong>

          <div style="
            font-size:18px;
            font-weight:bold;
            color:${colors[from]};
            margin-top:8px;
          ">
            ♡ ${count} transiciones
          </div>

          <div style="color:#777; margin-top:5px;">
            ${percentage}% del total
          </div>
        `;

        tooltip.style.display = 'block';
        moveTooltip(event);
      });

      ribbon.addEventListener('mousemove', moveTooltip);
      ribbon.addEventListener('mouseleave', hideTooltip);
    });

    chart.addEventListener('mouseleave', hideTooltip);

    window.addEventListener('scroll', hideTooltip, true);
  }

  chart.addEventListener('load', initConnections);
  initConnections();
}
