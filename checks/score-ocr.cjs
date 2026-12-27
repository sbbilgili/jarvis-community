'use strict';
// Truth is applied only AFTER classification. No rejected text is used as an action.
function score(rows){
  let pos=0,neg=0,fr=0,fa=0,unknown=0,misread=0;
  for(const {expected,actual,predicted} of rows){
    const match=predicted===expected;
    if(expected===actual){pos++;if(!match)fr++}
    else {neg++;if(match)fa++}
    if(predicted===null)unknown++;
    else if(predicted!==actual)misread++;
  }
  if(!pos||!neg)throw Error('Both classes required');
  return {pos,neg,fr,fa,unknown,misread,FRR:fr/pos,FAR:fa/neg};
}
module.exports=score;
