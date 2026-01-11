const express = require('express');
const cors = require('cors');
const { exec } = require('child_process');
const path = require('path');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(express.json());

let downloadCount = 0;

// Ensure downloads folder exists
const downloadsFolder = path.join(__dirname, 'downloads');
if (!fs.existsSync(downloadsFolder)) fs.mkdirSync(downloadsFolder);

// FRONTEND
app.get('/', (req, res) => {
  res.send(`<!DOCTYPE html>
<html>
<head>
<title>Pro Video Downloader</title>
<style>
body{background:#0f172a;color:#fff;font-family:Inter,Arial;text-align:center;padding:40px}
.card{max-width:520px;margin:auto;background:#020617;padding:30px;border-radius:14px;box-shadow:0 0 40px #000}
input,select,button{width:100%;padding:14px;margin-top:12px;border-radius:10px;border:none;font-size:15px}
button{background:linear-gradient(90deg,#ec4899,#8b5cf6);color:#fff;font-weight:600;cursor:pointer}
small{opacity:.7} a{color:#22d3ee}
</style>
</head>
<body>
<div class="card">
<h2>🎬 Pro Video Downloader</h2>
<input id="url" placeholder="Paste YouTube / Facebook / TikTok URL" />
<select id="format">
<option value="mp3">🎵 MP3 Audio</option>
<option value="1080">🎞️ 1080p Video</option>
<option value="4k">🎬 4K Video</option>
</select>
<button onclick="download()">Download</button>
<p id="status"></p>
<small>Total Downloads: <span id="count">${downloadCount}</span></small>
</div>
<script>
function download(){
 const url=document.getElementById('url').value;
 const format=document.getElementById('format').value;
 document.getElementById('status').innerText='Processing...';
 fetch('/download',{
   method:'POST',
   headers:{'Content-Type':'application/json'},
   body:JSON.stringify({url,format})
 }).then(r=>r.json()).then(d=>{
   if(d.link){
     document.getElementById('status').innerHTML='<a href="'+d.link+'">⬇ Click to Download</a>';
     document.getElementById('count').innerText=d.count;
   } else document.getElementById('status').innerText=d.error;
 });
}
</script>
</body>
</html>`);
});

// DOWNLOAD API
app.post('/download', (req,res)=>{
 const {url,format} = req.body;
 if(!url) return res.json({error:'URL missing'});

 const fileName = `video_${Date.now()}.${format==='mp3'?'mp3':'mp4'}`;
 const outputFile = path.join(downloadsFolder,fileName);

 let cmd='';
 if(format==='mp3'){
   cmd=`yt-dlp -x --audio-format mp3 -o "${outputFile}" "${url}"`;
}else if(format==='1080'){
   cmd=`yt-dlp -f "bestvideo[height<=1080]+bestaudio/best" -o "${outputFile}" "${url}"`;
}else if(format==='4k'){
   cmd=`yt-dlp -f "bestvideo[height<=2160]+bestaudio/best" -o "${outputFile}" "${url}"`;
}

exec(cmd,(err,stdout,stderr)=>{
  if(err){
    console.log('YT-DLP ERROR:',stderr);
    return res.json({error:'Download failed',details:stderr});
  }
  console.log('YT-DLP OUTPUT:',stdout);
  downloadCount++;
  res.json({link:`/downloads/${fileName}`,count:downloadCount});
});

// STATIC FILES
app.use('/downloads',express.static(downloadsFolder));

// PORT for Render
const PORT = process.env.PORT || 3000;
app.listen(PORT,()=>console.log(`🔥 Server running → http://localhost:${PORT}`));
