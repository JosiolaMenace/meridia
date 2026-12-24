const {app,BrowserWindow,protocol,net,shell,Menu}=require('electron');
const path=require('node:path');const {pathToFileURL}=require('node:url');
protocol.registerSchemesAsPrivileged([{scheme:'app',privileges:{standard:true,secure:true,supportFetchAPI:true}}]);
const DIST=path.join(__dirname,'..','dist');
if(!app.requestSingleInstanceLock())app.quit();
let fen;
function ouvrir(){
  fen=new BrowserWindow({width:1360,height:860,minWidth:900,minHeight:620,title:'Méridia',backgroundColor:'#17567c',show:false,webPreferences:{contextIsolation:true,nodeIntegration:false,sandbox:true}});
  fen.once('ready-to-show',()=>fen.show());
  fen.webContents.setWindowOpenHandler(({url})=>{if(url.startsWith('https://'))shell.openExternal(url);return{action:'deny'}});
  fen.webContents.on('will-navigate',(e,u)=>{if(!u.startsWith('app://meridia/'))e.preventDefault()});
  // Écrit la progression sur le disque sans attendre, même si on quitte juste après une réponse.
  fen.on('close',()=>fen.webContents.session.flushStorageData());
  fen.on('closed',()=>{fen=null});
  fen.loadURL('app://meridia/index.html');
}
app.on('second-instance',()=>{if(fen){if(fen.isMinimized())fen.restore();fen.focus()}});
app.whenReady().then(()=>{
  protocol.handle('app',req=>{const p=path.normalize(path.join(DIST,decodeURIComponent(new URL(req.url).pathname)));
    if(p!==DIST&&!p.startsWith(DIST+path.sep))return new Response('Interdit',{status:403});return net.fetch(pathToFileURL(p).toString())});
  const mac=process.platform==='darwin';
  Menu.setApplicationMenu(Menu.buildFromTemplate([...(mac?[{role:'appMenu',label:'Méridia'}]:[]),{label:'Édition',submenu:[{role:'undo',label:'Annuler'},{role:'redo',label:'Rétablir'},{type:'separator'},{role:'cut',label:'Couper'},{role:'copy',label:'Copier'},{role:'paste',label:'Coller'},{role:'selectAll',label:'Tout sélectionner'}]},{label:'Affichage',submenu:[{role:'resetZoom',label:'Taille réelle'},{role:'zoomIn',label:'Agrandir'},{role:'zoomOut',label:'Réduire'},{type:'separator'},{role:'togglefullscreen',label:'Plein écran'}]},{role:'windowMenu',label:'Fenêtre'}]));
  ouvrir();app.on('activate',()=>{if(!BrowserWindow.getAllWindows().length)ouvrir()});
});
app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit()});
