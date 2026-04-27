const fs = require('fs');
const file = 'src/components/ui/sidebar.tsx';
let data = fs.readFileSync(file, 'utf8');

data = data.replaceAll('w-(--sidebar-width)', 'w-[var(--sidebar-width)]');
data = data.replaceAll('w-(--sidebar-width-icon)', 'w-[var(--sidebar-width-icon)]');
data = data.replaceAll('max-w-(--skeleton-width)', 'max-w-[var(--skeleton-width)]');
data = data.replaceAll('--spacing(4)', '1rem');

// also replace outline-hidden which is v4 to outline-none
data = data.replaceAll('outline-hidden', 'outline-none');

fs.writeFileSync(file, data);
