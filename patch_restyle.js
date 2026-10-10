const fs = require('fs');

let content = fs.readFileSync('dashboard/script.js', 'utf8');

const replaceStr = `
    try {
        Plotly.restyle(
            "worldMap",
            {
                locations: [locations],
                z: [values],
                text: [text]
            }
        );
    } catch(e) {
        console.warn("Could not restyle worldMap (may not exist).", e);
    }
`;

const searchStr = `
    Plotly.restyle(

        "worldMap",

        {

            locations: [locations],

            z: [values],

            text: [text]

        }

    );`;

if (content.includes(searchStr)) {
    content = content.replace(searchStr, replaceStr);
    fs.writeFileSync('dashboard/script.js', content, 'utf8');
    console.log("Successfully patched Plotly.restyle in updateMapYear");
} else {
    console.log("Could not find Plotly.restyle to patch");
}
