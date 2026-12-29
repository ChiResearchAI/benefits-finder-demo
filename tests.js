const E=require('./engine.js'),C=require('./config.js');
let bad=0;for(const d of C.deployments){const r=E.runTests(d.programs,d.tests);r.filter(x=>!x.pass).forEach(x=>{bad++;console.log(d.id,x)});console.log(d.id,r.filter(x=>x.pass).length+'/'+r.length)}
const pov=[15960,21640,27320,33000,38680,44360,50040,55720];const s=C.deployments[0].programs[2].conditions[2].value;
console.log('liheap table ok',pov.every((p,i)=>p*1.5/12===s.sizes[i]),5680*1.5/12===s.extra);process.exit(bad)
