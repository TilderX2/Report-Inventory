const API_URL = "https://script.google.com/macros/s/AKfycbxyebOSX1uHqU7gwLA_vr8SdsxtmtVPUKPHz6Dl2o9FPvhDNh2Pk1vj4dX-hEzkzJVYog/exec";
let globalData = [];
let currentSheet = 'REPORT BARANG MASUK';
let chart;

// === LOAD DATA ===
loadData(currentSheet);

async function loadData(sheet) {
  currentSheet = sheet;
  const res = await fetch(`${API_URL}?sheet=${encodeURIComponent(sheet)}`);
  const json = await res.json();
  globalData = json.data;
  renderTable(globalData);
  updateSummary(globalData, sheet);
  updateChart(globalData);
}

function renderTable(data) {
  const table = document.getElementById("dataTable");
  table.innerHTML = "";

  data.forEach((row, i) => {
    const tr = document.createElement("tr");
    row.forEach(cell => {
      const el = document.createElement(i === 0 ? "th" : "td");
      el.textContent = cell;
      tr.appendChild(el);
    });
    table.appendChild(tr);
  });
}

function updateSummary(data, sheet) {
  if (data.length <= 1) return;

  const total = data.length - 1;
  if (sheet.includes("MASUK")) document.getElementById("totalIn").textContent = total;
  if (sheet.includes("KELUAR")) document.getElementById("totalOut").textContent = total;

  const inVal = parseInt(document.getElementById("totalIn").textContent || 0);
  const outVal = parseInt(document.getElementById("totalOut").textContent || 0);
  document.getElementById("stokAkhir").textContent = inVal - outVal;
  document.getElementById("selisih").textContent = outVal > inVal ? `-${outVal - inVal}` : `${inVal - outVal}`;
}

// === FILTER & SEARCH ===
document.getElementById("searchInput").addEventListener("input", applyFilter);

function applyFilter() {
  const searchText = document.getElementById("searchInput").value.toLowerCase();
  const col = document.getElementById("filterColumn").value;

  const header = globalData[0];
  let filtered = globalData.slice(1);

  if (searchText) {
    filtered = filtered.filter(row => {
      if (col === "All") return row.some(c => String(c).toLowerCase().includes(searchText));
      return String(row[parseInt(col)] || "").toLowerCase().includes(searchText);
    });
  }

  renderTable([header, ...filtered]);
}

// === FORM INPUT ===
document.getElementById("addForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const row = [
    document.getElementById("tanggal").value,
    document.getElementById("nama").value.toUpperCase(),
    document.getElementById("kode").value.toUpperCase(),
    document.getElementById("qty").value,
    document.getElementById("satuan").value.toUpperCase(),
    document.getElementById("departemen").value.toUpperCase(),
    document.getElementById("unit").value.toUpperCase()
  ];

  const sheet = document.getElementById("jenisTransaksi").value;

  const res = await fetch(API_URL, {
    method: "POST",
    body: JSON.stringify({ sheet, row }),
    headers: { "Content-Type": "application/json" }
  });
  const result = await res.json();

  alert(result.message || "Data berhasil ditambahkan!");
  loadData(sheet);
  e.target.reset();
});

// === CHART ===
function updateChart(data) {
  if (data.length <= 1) return;

  const header = data[0];
  const qtyIndex = header.indexOf("QTY") >= 0 ? header.indexOf("QTY") : 3;
  const nameIndex = header.indexOf("NAMA BARANG") >= 0 ? header.indexOf("NAMA BARANG") : 1;

  const items = {};
  for (let i = 1; i < data.length; i++) {
    const name = data[i][nameIndex];
    const qty = parseInt(data[i][qtyIndex]) || 0;
    items[name] = (items[name] || 0) + qty;
  }

  const labels = Object.keys(items);
  const values = Object.values(items);

  const ctx = document.getElementById("stockChart").getContext("2d");
  if (chart) chart.destroy();
  chart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Jumlah Barang',
        data: values,
        backgroundColor: '#0078d7'
      }]
    },
    options: {
      responsive: true,
      scales: {
        y: { beginAtZero: true }
      }
    }
  });
}
