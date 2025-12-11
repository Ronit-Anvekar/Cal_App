const aEl = document.getElementById('a');
const bEl = document.getElementById('b');
const opEl = document.getElementById('op');
const btn = document.getElementById('calc');
const clearBtn = document.getElementById('clear');
const out = document.getElementById('result');
const histEl = document.getElementById('hist-placeholder');

async function loadHistory() {
  try {
    const res = await fetch('/api/history');
    if (!res.ok) throw new Error('no history');
    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) {
      histEl.innerText = 'No history';
      return;
    }
    let html = '<table><tr><th>When</th><th>Operation</th><th>Result</th></tr>';
    for (const row of data) {
      html += `<tr><td>${new Date(row.created_at).toLocaleString()}</td><td>${row.a} ${row.op} ${row.b}</td><td class="result-cell">${row.result}</td></tr>`;
    }
    html += '</table>';
    histEl.innerHTML = html;
  } catch (err) {
    histEl.innerText = 'Could not load history';
  }
}

btn.addEventListener('click', async () => {
  const a = Number(aEl.value);
  const b = Number(bEl.value);
  const op = opEl.value;

  if (!Number.isFinite(a) || !Number.isFinite(b)) {
    out.innerText = 'Result: Enter valid numbers';
    return;
  }

  out.innerText = 'Result: calculating...';
  try {
    const res = await fetch('/api/calc', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ a, b, op })
    });
    const data = await res.json();
    if (res.ok) {
      out.innerText = 'Result: ' + data.result;
      loadHistory();
    } else {
      out.innerText = 'Result: Error - ' + (data.error || res.statusText);
    }
  } catch (err) {
    out.innerText = 'Result: Backend not available';
  }
});

clearBtn.addEventListener('click', () => {
  aEl.value = '';
  bEl.value = '';
  out.innerText = 'Result: —';
});

loadHistory();
setInterval(loadHistory, 5000);
