const { exec } = require('child_process');
const path = require('path');

const runScraper = (req, res) => {
    console.log("Scraper triggered by Admin...");

    // Define the path to your scraper script
    // We assume folder structure is: root -> server, root -> scraper
    const scriptPath = path.join(__dirname, '../../scraper/scripts/scrapeEvents.js');

    // Command to run the node script
    const command = `node "${scriptPath}"`;

    exec(command, (error, stdout, stderr) => {
        if (error) {
            console.error(`Error: ${error.message}`);
            return res.status(500).json({ message: 'Scraper failed', error: error.message });
        }
        if (stderr) {
            console.error(`Stderr: ${stderr}`);
        }

        console.log(`Scraper Output: ${stdout}`);
        res.json({ message: 'Scraper finished successfully!', output: stdout });
    });
};

module.exports = { runScraper };