const express = require("express");
const path = require("path");
const fs = require("fs");
const ytdlp = require("yt-dlp-exec");
const cors = require('cors')
const ytSearch = require("yt-search");


const app = express();
app.use(express.json());
app.use(express.static("public"));
app.use(cors())

app.get("/", (req,res)=>{
    res.render("index.html")
})

app.get("/search", async (req, res) => {
    try {
        const q = req.query.q;
        if (!q) return res.json([]);

        const results = await ytSearch(q) || [];
        const data = results ? results.all : []
        res.json(data)

    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Extract Video ID
function extractVideoId(url) {
    try {
        const u = new URL(url);
        if (u.hostname.includes("youtu.be")) return u.pathname.substring(1);
        return u.searchParams.get("v");
    } catch {
        return null;
    }
}

// MP3 DOWNLOAD / STREAM API
app.get("/download-mp3", async (req, res) => {
    const url = req.query.url;
    const videoId = extractVideoId(url);
    if (!videoId) return res.status(400).json({ error: "Invalid YouTube URL" });

    // Save files inside downloads/
    const outputDir = path.join(__dirname, "downloads");
    fs.mkdirSync(outputDir, { recursive: true });
    const outputFile = path.join(outputDir, `${videoId}.mp3`);

    // If exists → stream directly
    if (fs.existsSync(outputFile)) {
        console.log("exist: ", outputFile)
        console.log("🎵 Serving cached MP3:", outputFile);
        res.setHeader("Content-Type", "audio/mpeg");
        return fs.createReadStream(outputFile).pipe(res);
    }
    else {
        console.log("dosen't exist: ", outputFile)
    }

    // If not, download + stream
    console.log("⏳ Downloading MP3:", videoId);

    try {
        await ytdlp(url, {
            extractAudio: true,
            audioFormat: "mp3",
            output: outputFile,
            noContinue: true,
            noPart: true,
            noPlaylist: true
        });

        console.log("✅ MP3 ready:", outputFile);

        res.setHeader("Content-Type", "audio/mpeg");
        fs.createReadStream(outputFile).pipe(res);

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to download MP3" });
    }
});

app.listen(5000, () => console.log("Server running at http://localhost:5000"));
