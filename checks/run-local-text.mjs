// Standalone offline browser check with an existing Chromium installation.
import {createRequire} from 'node:module';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {mkdtemp,rm} from 'node:fs/promises';
import {checkLocalText} from './document.mjs';
const {chromium}=createRequire(import.meta.url)('playwright-core');
if(!process.env.CHROME_PATH)throw Error('Set CHROME_PATH');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu']});
try{
  const dir=await mkdtemp(join(tmpdir(),'jarvis-doc-'));
  try{
    console.log(process.version,browser.version());
    await checkLocalText(browser,dir);
  }finally{await rm(dir,{recursive:true,force:true})}
}finally{await browser.close()}
