const fs = require('fs');
let content = fs.readFileSync('dashboard/script.js', 'utf8');

const s1 = `    document
        .getElementById("anomalyBtn")
        .onclick = () => {`;
const r1 = `    const anomalyBtn = document.getElementById("anomalyBtn");
    if (anomalyBtn) {
        anomalyBtn.onclick = () => {`;

const s2 = `    document
        .getElementById("movingBtn")
        .onclick = () => {`;
const r2 = `    const movingBtn = document.getElementById("movingBtn");
    if (movingBtn) {
        movingBtn.onclick = () => {`;

// Replace s1
let parts = content.split(s1);
if(parts.length > 1) {
    // We need to close the if statement for s1
    // It looks like:
    // .onclick = () => {
    //      ...
    // };
    // Let's just do a regex or simple replace
}
