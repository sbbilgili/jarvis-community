// Offline example for developers. No model, API key or task data required.
const assert=require('node:assert/strict');
const {create}=require('../web/chat.js');

async function run(){
  const chat=create('en',({question,history})=>{
    if(!history)return 'Topic chosen';
    return history.at(-1).question+' / '+question;
  });
  await chat.send('Solar energy');
  const result=await chat.send('Give one example',true);
  assert.equal(result.answer,'Solar energy / Give one example');
  console.log(result.answer);
  await chat.send('Another topic');
  assert.equal(chat.recent().length,1);
  chat.clear();
  assert.deepEqual(chat.recent(),[]);
}
run().catch(err=>{console.error(err);process.exitCode=1});
