
async function loadCSV() {
    try {
        const response = await fetch('eklogikes_periphereies.csv');

        if (!response.ok) {
            throw new Error('Cannot load CSV file');
        }

        const csv = await response.text();

        const rows = csv.trim().split(/\r?\n/);
        const tbody = document.querySelector('#csvTable tbody');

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

loadCSV();
