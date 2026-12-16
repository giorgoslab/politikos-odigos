// Returns CSV text from a global set by data.js (works from file://),
// otherwise fetches the CSV file (works on a server)
async function getCSVText(globalName, url) {
    if (typeof window[globalName] === 'string') return window[globalName];

    const response = await fetch(url);
    if (!response.ok) throw new Error(`Cannot load ${url}`);
    return response.text();
}

// ---------- Existing: regions table ----------
async function loadCSV() {
    const tbody = document.querySelector('#csvTable tbody');
    if (!tbody) return; // this page has no regions table

    try {
        const csv = await getCSVText('REGIONS_CSV', 'eklogikes_periphereies.csv');

        const rows = csv.trim().split(/\r?\n/);

        // Custom table headers
        const headers = ['Περιφέρεια', 'Θέσεις - Εκλογές 2021'];

        // Create header row
        const headerRow = document.createElement('tr');

        // Inserts custom table headers into the table:
        headers.forEach(header => {
            const th = document.createElement('th');
            th.textContent = header;
            headerRow.appendChild(th);
        });

        tbody.appendChild(headerRow);

        // Process CSV data (skip original header row)
        rows.slice(1).forEach(row => {
            const columns = row.split(';');

            const tr = document.createElement('tr');

            // Skip column 0 (id), display columns 1 and 2
            [1, 2].forEach(index => {
                const td = document.createElement('td');
                td.textContent = columns[index]?.trim() ?? '';
                tr.appendChild(td);
            });

            tbody.appendChild(tr);
        });

    } catch (error) {
        console.error('Error loading CSV:', error);
    }
}

function initMPTable() {
    const root = document.getElementById('mp-root');
    if (!root) return; // this page has no MP table

    const party = (root.dataset.party || '').trim(); // '' = all parties

    // The table markup lives here only, so it is edited in one place for all pages
    root.innerHTML = `
        <table id="mp-table">
            <thead>
                <tr>
                    <th>Όνομα</th>
                    <th>Επίθετο</th>
                    <th>Περιφέρεια</th>
                    <th>Ρόλος</th>
                </tr>
                <tr class="filters">
                    <th><input type="search" placeholder="Αναζήτηση…" aria-label="Φίλτρο Όνομα"></th>
                    <th><input type="search" placeholder="Αναζήτηση…" aria-label="Φίλτρο Επίθετο"></th>
                    <th><input type="search" placeholder="Αναζήτηση…" aria-label="Φίλτρο Περιφέρεια"></th>
                    <th><input type="search" placeholder="Αναζήτηση…" aria-label="Φίλτρο Ρόλος"></th>
                </tr>
            </thead>
            <tbody></tbody>
        </table>
        <nav class="mp-pager">
            <label>Ανά σελίδα
                <select id="mp-page-size">
                    <option>10</option>
                    <option>20</option>
                    <option>30</option>
                </select>
            </label>
            <span id="mp-page-info"></span>
            <button id="mp-prev" type="button">‹</button>
            <button id="mp-next" type="button">›</button>
        </nav>`;

    const tbody = root.querySelector('tbody');
    const filterInputs = root.querySelectorAll('.filters input');
    const pageSizeSelect = root.querySelector('#mp-page-size');
    const pageInfo = root.querySelector('#mp-page-info');
    const prevBtn = root.querySelector('#mp-prev');
    const nextBtn = root.querySelector('#mp-next');

    let rows = [];
    let filtered = [];
    let page = 1;

    // Lowercase and strip accents so "Γιώργος" matches "γιωργος"
    const normalize = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

    // Minimal CSV parser (handles quoted fields, BOM, ; delimiter)
    function parseCSV(text, delimiter = ';') {
        const out = [];
        let row = [], field = '', quoted = false;
        text = text.replace(/^\uFEFF/, '');
        for (let i = 0; i < text.length; i++) {
            const c = text[i];
            if (quoted) {
                if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
                else if (c === '"') quoted = false;
                else field += c;
            } else if (c === '"') quoted = true;
            else if (c === delimiter) { row.push(field); field = ''; }
            else if (c === '\n' || c === '\r') {
                if (c === '\r' && text[i + 1] === '\n') i++;
                row.push(field); field = '';
                if (row.some(Boolean)) out.push(row);
                row = [];
            } else field += c;
        }
        if (field || row.length) { row.push(field); out.push(row); }
        return out;
    }

    function applyFilters() {
        const queries = [...filterInputs].map(i => normalize(i.value.trim()));
        filtered = rows.filter(r => queries.every((q, i) => normalize(r[i] ?? '').includes(q)));
        page = 1;
        render();
    }

    function render() {
        const size = Number(pageSizeSelect.value);
        const pages = Math.max(1, Math.ceil(filtered.length / size));
        page = Math.min(page, pages);

        const start = (page - 1) * size;
        tbody.replaceChildren(...filtered.slice(start, start + size).map(r => {
            const tr = document.createElement('tr');
            for (let i = 0; i < 4; i++) {
                const td = document.createElement('td');
                td.textContent = r[i] ?? '';
                tr.appendChild(td);
            }
            return tr;
        }));

        pageInfo.textContent = `Σελίδα ${page} από ${pages} (${filtered.length} εγγραφές)`;
        prevBtn.disabled = page <= 1;
        nextBtn.disabled = page >= pages;
    }

    filterInputs.forEach(i => i.addEventListener('input', applyFilters));
    pageSizeSelect.addEventListener('change', () => { page = 1; render(); });
    prevBtn.addEventListener('click', () => { page--; render(); });
    nextBtn.addEventListener('click', () => { page++; render(); });

    getCSVText('MPS_CSV', 'all_mps.csv')
        .then(text => {
            // CSV columns: 0 surname, 1 name, 2 party, 3 role, 4 area
            const all = parseCSV(text).slice(1);

            rows = all
                .filter(r => !party || r[2] === party)      // only this page's party
                .map(r => [r[1], r[0], r[4], r[3]]);        // name, surname, area, role

            if (party && rows.length === 0) {
                console.warn(`No MPs found for party "${party}". Valid values:`,
                    [...new Set(all.map(r => r[2]))]);
            }

            filtered = rows;
            render();
        })
        .catch(error => {
            tbody.innerHTML = '<tr><td colspan="4">Αδυναμία φόρτωσης δεδομένων.</td></tr>';
            console.error('Error loading MPs CSV:', error);
        });
}

// ---------- Start ----------
function onReady(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
}

onReady(() => {
    loadCSV();
    initMPTable();
});