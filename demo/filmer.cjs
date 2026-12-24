// Enregistre demo/scene.html en 1920×1080 à 30 images par seconde. Usage : electron demo/filmer.cjs <sortie.mp4> <profil>
const {app,BrowserWindow}=require('electron');const {spawn}=require('node:child_process');const fs=require('node:fs');
const [sortie,profil]=process.argv.slice(2);app.commandLine.appendSwitch('force-device-scale-factor','1');app.commandLine.appendSwitch('autoplay-policy','no-user-gesture-required');app.setPath('userData',profil);
app.whenReady().then(async()=>{const f=new BrowserWindow({width:1920,height:1080,show:false,frame:false,useContentSize:true,enableLargerThanScreen:true,webPreferences:{offscreen:true,backgroundThrottling:false}});f.webContents.setAudioMuted(true);f.webContents.setFrameRate(30);
  let image=null,peints=0,n=0,ff=null,h=null,d0=0;const sons=[];f.webContents.on('paint',(e,r,i)=>{image=i;peints++});
  const finir=()=>{clearInterval(h);while(n<2700&&image){ff.stdin.write(image.toBitmap());n++}ff.stdin.end();fs.writeFileSync(sortie+'.json',JSON.stringify(sons));console.log('images',n,'peintes',peints);ff.on('close',()=>app.quit())};
  f.webContents.on('console-message',e=>{if(e.level==='error')console.log('erreur',e.message);if(!e.message.startsWith('DEMO '))return;const o=JSON.parse(e.message.slice(5));
    if(o.son)sons.push(o);else console.log(JSON.stringify(o));if(o.echec)app.exit(1);
    if(o.debut){peints=0;const {width,height}=image.getSize();console.log(width,height);ff=spawn('ffmpeg',['-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgra','-s',`${width}x${height}`,'-r','30','-i','-','-c:v','libx264','-preset','veryfast','-crf','14','-pix_fmt','yuv420p',sortie],{stdio:['pipe','inherit','inherit']});d0=Date.now();
      h=setInterval(()=>{const du=Math.min(2700,Math.floor((Date.now()-d0)*.03));if(n<du){const b=image.toBitmap();while(n<du){ff.stdin.write(b);n++}}},8)}
    if(o.fin)finir()});
  f.loadURL('http://localhost:5199/demo/scene.html')});
setTimeout(()=>{console.log('délai');app.exit(1)},125000);
