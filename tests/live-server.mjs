// Uses the already installed VS Code extension; adds no project dependency.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {existsSync,readdirSync,mkdirSync,writeFileSync} from 'node:fs';
import {browserSession} from './cdp.mjs';
const require=createRequire(import.meta.url);
const extensionRoot=join(homedir(),'.vscode','extensions');
const extension=existsSync(extensionRoot)&&readdirSync(extensionRoot).find(n=>n.startsWith('ritwickdey.liveserver-'));
if(!extension)throw Error('The VS Code Live Server extension is not installed; no dependency was downloaded.');
const liveServer=require(join(extensionRoot,extension,'node_modules','live-server'));
const server=liveServer.start({host:'127.0.0.1',port:0,root:process.cwd(),open:false,logLevel:0,watch:['index-preview.html'],mount:[['/tool',process.cwd()]]});
await new Promise((resolve,reject)=>{if(server.listening)resolve();else{server.once('listening',resolve);server.once('error',reject);}});
let b;
try {
  const origin='http://127.0.0.1:'+server.address().port;
  b=await browserSession(origin+'/index-preview.html?lang=zh',1366,768);
  await b.waitFor('!!window.DigestiveTool&&DigestiveTool.getEatingState().assetsReady');
  assert.equal(await b.evaluate('document.querySelectorAll(".route-item").length'),6);
  await b.click('[data-route="4"]');assert.equal(await b.evaluate('DigestiveTool.getState().viewIndex'),4);
  await b.click('#feedButton');await b.click('#actionButton');assert.equal(await b.evaluate('DigestiveTool.getState().progress'),.2);
  await b.click('[data-lang="en"]');assert.equal(await b.evaluate('DigestiveTool.getState().progress'),.2);
  await b.click('#eatingTab');await b.click('#eatStart');await b.waitFor('DigestiveTool.getEatingState().elapsed>.05');
  assert.equal(await b.evaluate('DigestiveTool.getEatingState().phase'),'running');await b.click('#journeyTab');
  await b.call('Page.navigate',{url:origin+'/tool/index-preview.html?lang=ms'});await b.waitFor('!!window.DigestiveTool&&DigestiveTool.getEatingState().assetsReady');
  assert.equal(await b.evaluate('DigestiveTool.getState().lang'),'ms');
  await b.click('#feedButton');await b.click('#actionButton');assert.equal(await b.evaluate('DigestiveTool.getState().progress'),.2);
  assert.deepEqual(b.errors,[]);assert.deepEqual(b.requests,[]);
  mkdirSync('test-results',{recursive:true});
  writeFileSync('test-results/live-server-results.json',JSON.stringify({passed:true,extension,engine:'live-server 2.2.0',rootPreview:true,mountedSubdirectoryPreview:true,exploration:true,feedAndChew:true,newEatingTab:true,allEatingLayersDecoded:true,languagePreservesProgress:true,errors:b.errors,failedResources:b.requests},null,2));
  console.log('PASS installed VS Code Live Server engine: root and nested preview, six organs, exploration, feeding/chewing and language preservation; no console/resource errors.');
}finally{await b?.close();liveServer.shutdown();server.closeAllConnections?.();}
