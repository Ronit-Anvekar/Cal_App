
const API_ROOT = window.API_ROOT || '';

function el(q){ return document.querySelector(q) }
function fmtAmount(n){ return Number(n).toLocaleString('en-IN', {maximumFractionDigits:2}) }

async function fetchInvoices(){
  try{
    const res = await fetch(API_ROOT + '/api/invoices');
    if(!res.ok) throw new Error('Fetch failed '+res.status);
    const data = await res.json();
    return data;
  }catch(e){
    console.error('fetchInvoices', e);
    return null;
  }
}

function renderInvoices(list){
  const tbody = el('#invoicesTable tbody');
  tbody.innerHTML = '';
  if(!list || list.length===0){
    el('#emptyState').style.display='block';
    el('#invoicesTable').style.display='none';
    return;
  }
  el('#emptyState').style.display='none';
  el('#invoicesTable').style.display='table';
  for(const inv of list){
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${inv.id}</td>
                    <td>${escapeHtml(inv.customer)}</td>
                    <td class="amount">₹ ${fmtAmount(inv.amount)}</td>
                    <td><button class="btn" data-id="${inv.id}" onclick="deleteInvoice(${inv.id})">Delete</button></td>`;
    tbody.appendChild(tr);
  }
}

function escapeHtml(s){ return String(s).replace(/[&<>"']/g, c=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' })[c]) }

async function loadAndRender(){
  el('#refreshBtn').disabled = true;
  const list = await fetchInvoices();
  if(list){
    el('#summary-count').textContent = list.length;
    const total = list.reduce((s,i)=>s + Number(i.amount),0);
    el('#summary-total').textContent = '₹ ' + fmtAmount(total);
    renderInvoices(list);
  } else {
    el('#summary-count').textContent = '—';
    el('#summary-total').textContent = '—';
  }
  el('#refreshBtn').disabled = false;
}

document.addEventListener('DOMContentLoaded', ()=>{
  loadAndRender();

  el('#invoiceForm').addEventListener('submit', async (ev)=>{
    ev.preventDefault();
    const customer = el('#customer').value.trim();
    const amount = Number(el('#amount').value);
    if(!customer || !amount){ el('#formMessage').textContent='Please enter valid values'; return; }
    el('#formMessage').textContent='Saving...';
    try{
      const res = await fetch(API_ROOT + '/api/invoices', {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({customer,amount})
      });
      if(!res.ok) throw new Error('Create failed '+res.status);
      const created = await res.json();
      el('#formMessage').textContent = 'Saved ✓';
      el('#customer').value=''; el('#amount').value='';
      await loadAndRender();
    }catch(e){
      console.error(e);
      el('#formMessage').textContent = 'Error saving — see console';
    }
  });

  el('#clearBtn').addEventListener('click', ()=>{ el('#customer').value=''; el('#amount').value=''; el('#formMessage').textContent=''; });

  el('#clearAllBtn').addEventListener('click', ()=> clearAllInvoicesServer());
  el('#historyBtn').addEventListener('click', ()=> { showHistoryView(); });
  // add back button behavior on search to show invoices
  

  el('#refreshBtn').addEventListener('click', ()=> loadAndRender());

  el('#search').addEventListener('input', (e)=>{
    const q = e.target.value.toLowerCase();
    const rows = Array.from(document.querySelectorAll('#invoicesTable tbody tr'));
    rows.forEach(r=>{
      const txt = r.textContent.toLowerCase();
      r.style.display = txt.includes(q) ? '' : 'none';
    });
  });

  el('#exportBtn').addEventListener('click', ()=>{
    exportCSV();
  });

  el('#sortBy').addEventListener('change', async (e)=>{
    const by = e.target.value;
    const list = await fetchInvoices();
    if(!list) return;
    list.sort((a,b)=>{
      if(by==='amount') return Number(b.amount)-Number(a.amount);
      if(by==='customer') return a.customer.localeCompare(b.customer);
      return Number(a.id)-Number(b.id);
    });
    renderInvoices(list);
  });
});

async function deleteInvoice(id){
  // This example backend doesn't provide DELETE; show a confirmation and remove from UI only
  if(!confirm('Delete invoice '+id+' from the UI? (backend unchanged)')) return;
  const rows = Array.from(document.querySelectorAll('#invoicesTable tbody tr'));
  for(const r of rows){ if(r.querySelector('button')?.dataset?.id == id){ r.remove(); } }
  // update counts
  const now = Array.from(document.querySelectorAll('#invoicesTable tbody tr')).length;
  el('#summary-count').textContent = now;
}

function exportCSV(){
  const rows = Array.from(document.querySelectorAll('#invoicesTable tbody tr')).map(r=>{
    const cols = Array.from(r.querySelectorAll('td')).map(c=>c.textContent.trim().replace(/^₹\s*/,''));
    return cols.join(',');
  });
  if(rows.length===0){ alert('No invoices to export'); return; }
  const csv = 'ID,Customer,Amount\n' + rows.join('\n');
  const blob = new Blob([csv], {type:'text/csv'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'invoices.csv'; document.body.appendChild(a); a.click(); a.remove();
}


async function clearAllInvoicesServer(){
  if(!confirm('Are you sure you want to clear all invoices (this will archive them on the server)?')) return;
  try{
    const res = await fetch(API_ROOT + '/api/invoices/clear', { method: 'POST' });
    if(!res.ok) throw new Error('Clear failed');
    await loadAndRender();
    alert('All invoices archived successfully.');
  }catch(e){
    console.error(e);
    alert('Error clearing invoices: '+e.message);
  }
}

async function loadHistory(){
  const res = await fetch(API_ROOT + '/api/invoices/history');
  if(!res.ok){ console.error('history fetch failed',res.status); return; }
  const list = await res.json();
  const tbody = document.querySelector('#historyTable tbody');
  tbody.innerHTML='';
  if(!list || list.length===0){
    document.getElementById('historyEmpty').style.display='block';
    document.getElementById('historyTable').style.display='none';
    return;
  }
  document.getElementById('historyEmpty').style.display='none';
  document.getElementById('historyTable').style.display='table';
  for(const h of list){
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${h.orig_id||''}</td><td>${escapeHtml(h.customer)}</td><td class="amount">₹ ${fmtAmount(h.amount)}</td><td>${new Date(h.archived_at).toLocaleString()}</td>`;
    tbody.appendChild(tr);
  }
}

function showInvoicesView(){
  document.getElementById('tableWrap').style.display = 'block';
  document.getElementById('historyWrap').style.display = 'none';
  document.getElementById('historyBtn').classList.remove('active');
  document.getElementById('refreshBtn').disabled = false;
}
function showHistoryView(){
  document.getElementById('tableWrap').style.display = 'none';
  document.getElementById('historyWrap').style.display = 'block';
  document.getElementById('historyBtn').classList.add('active');
  loadHistory();
}

