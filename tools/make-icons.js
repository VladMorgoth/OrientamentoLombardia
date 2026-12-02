// Genera le icone PNG richieste dal manifest PWA, da Bubblewrap e dalla scheda Play Store.
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const appDir = process.argv[2] || 'app';
const storeDir = path.join(appDir, '..', 'store');
fs.mkdirSync(storeDir, { recursive: true });

const PRIMARY = '#5B6ABF', LIGHT = '#7B8AD4', DARK = '#3D4A8A';

// Tocco accademico riusato sia nelle icone sia nella grafica in evidenza
const mortarboard = `
    <path d="M256 120 84 196l172 76 172-76-172-76z"/>
    <path d="M140 250v62c0 34 52 58 116 58s116-24 116-58v-62l-40 18v42c0 16-34 30-76 30s-76-14-76-30v-42l-40-18z"/>
    <circle cx="404" cy="240" r="15"/>
    <path d="M396 250h16v74l-8 22-8-22v-74z"/>`;

function iconSVG({ rounded, scale }) {
    const r = rounded ? 96 : 0;
    const t = scale === 1 ? '' : `transform="translate(256 256) scale(${scale}) translate(-256 -256)"`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
        <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="${LIGHT}"/><stop offset="1" stop-color="${DARK}"/>
        </linearGradient></defs>
        <rect width="512" height="512" rx="${r}" fill="url(#g)"/>
        <g fill="#fff" ${t}>${mortarboard}</g>
    </svg>`;
}

// 1024x500: unico formato accettato da Google per la grafica in evidenza
function featureSVG() {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="500" viewBox="0 0 1024 500">
        <defs>
            <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stop-color="#2d1b69"/>
                <stop offset="55%" stop-color="${PRIMARY}"/>
                <stop offset="100%" stop-color="${LIGHT}"/>
            </linearGradient>
        </defs>
        <rect width="1024" height="500" fill="url(#bg)"/>
        <circle cx="880" cy="70" r="150" fill="#ffffff" opacity="0.07"/>
        <circle cx="120" cy="440" r="110" fill="#ffffff" opacity="0.06"/>
        <g fill="#fff" opacity="0.95" transform="translate(70 118) scale(0.52)">${mortarboard}</g>
        <text x="370" y="205" fill="#ffffff" font-family="Segoe UI, DejaVu Sans, Verdana, sans-serif"
              font-size="62" font-weight="bold">Orientamento</text>
        <text x="370" y="278" fill="#ffffff" font-family="Segoe UI, DejaVu Sans, Verdana, sans-serif"
              font-size="62" font-weight="bold">Scuole Superiori</text>
        <text x="370" y="340" fill="#E8EAFF" font-family="Segoe UI, DejaVu Sans, Verdana, sans-serif"
              font-size="33">Trova la scuola giusta vicino a te</text>
        <rect x="370" y="372" width="300" height="5" rx="2.5" fill="#F5A623"/>
    </svg>`;
}

const svg = s => Buffer.from(s);

(async () => {
    const out = [];
    const png = (name, dir = appDir) => path.join(dir, name);

    // Icone "any": angoli arrotondati, contenuto a piena dimensione
    for (const size of [192, 512]) {
        const f = png(`icon-${size}.png`);
        await sharp(svg(iconSVG({ rounded: true, scale: 1 }))).resize(size, size).png().toFile(f);
        out.push(f);
    }

    // Icone "maskable": quadrate e con contenuto rientrato nella zona sicura
    for (const size of [192, 512]) {
        const f = png(`icon-maskable-${size}.png`);
        await sharp(svg(iconSVG({ rounded: false, scale: 0.62 }))).resize(size, size).png().toFile(f);
        out.push(f);
    }

    // Icona della scheda Play Store: 512x512, senza trasparenza
    const storeIcon = png('playstore-icon-512.png', storeDir);
    await sharp(svg(iconSVG({ rounded: false, scale: 1 })))
        .resize(512, 512).flatten({ background: DARK }).png().toFile(storeIcon);
    out.push(storeIcon);

    const feature = png('feature-graphic-1024x500.png', storeDir);
    await sharp(svg(featureSVG())).png().toFile(feature);
    out.push(feature);

    for (const f of out) {
        const m = await sharp(f).metadata();
        console.log(`${String((fs.statSync(f).size / 1024).toFixed(0) + ' KB').padStart(8)}  ` +
            `${m.width}x${m.height}  alpha=${m.hasAlpha}  ${path.relative(process.cwd(), f)}`);
    }
})();
