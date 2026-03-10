const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');
code = code.replace(/purple/g, 'orange');
fs.writeFileSync('src/App.tsx', code);
