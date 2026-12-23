'use strict';
// A standalone teaching example. No model, network, storage or production data.
function replyScenario(){
  let revision, approved, preferred, edited, declined, status, touched;
  function reset(){
    preferred='Sam';
    edited=declined=touched=false;
    approved=null;
    revision=1;
    status='draft';
  }
  reset();
  function draft(){
    const greeting=preferred?'Hi, '+preferred+'.':'Hi there.';
    return greeting+(edited?' Your report is ready to review.':' Your report is ready.');
  }
  function invalidate(){
    revision++;
    approved=null;
    declined=false;
    status='draft';
  }
  function act(event){
    if(event==='reset'){reset();return}
    if(event==='sample'){
      // A direct link to the third chapter starts with a fictional reviewed message.
      if(!touched){approved=revision;status='timeout'}
      return;
    }
    touched=true;
    switch(event){
      case 'correct': case 'forget':
        preferred=event==='correct'?'Ari':null;
        invalidate();
        break;
      case 'edit':
        edited=!edited;
        invalidate();
        break;
      case 'approve':
        if(status==='draft'){approved=revision;declined=false}
        break;
      case 'decline':
        if(status==='draft'){approved=null;declined=true}
        break;
      case 'timeout':
        if(approved===revision && status==='draft') status='timeout';
        break;
      case 'missing': case 'receipt':
        if(approved===revision && ['timeout','waiting'].includes(status))
          status=event==='receipt'?'confirmed':'waiting';
        break;
    }
  }
  function state(){
    return {revision,preferred,edited,approved:approved===revision,declined,status,draft:draft(),sample:!touched&&status==='timeout'};
  }
  return {act,state};
}
if(typeof module!=='undefined')module.exports=replyScenario;
