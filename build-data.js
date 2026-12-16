const fs = require('fs');

const files = {
    MPS_CSV: 'data/all_mps.csv',
    REGIONS_CSV: 'data/eklogikes_periphereies.csv'
};

const out = Object.entries(files)
    .map(([key, file]) => `window.${key} = ${JSON.stringify(fs.readFileSync(file, 'utf8'))};`)
    .join('\n');

fs.writeFileSync('data.js', out);
console.log('data.js written');