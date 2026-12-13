const {parse,initial,preview,apply}=require('../web/commands.js');
const state=initial();
const draft=preview(state,parse('Jarvis, görev ekle Sunum hazırla'));
console.log('Draft / Taslak',draft);
console.log('Before / Önce',state.tasks);
if(process.argv.includes('--confirm')) {
  console.log('After / Sonra',apply(state,draft).state.tasks);
} else {
  console.log('In-memory example / Bellekte onay denemesi: node examples/demo.cjs --confirm');
}
