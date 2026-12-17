import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluateOperations,exactCurvePoint,inspectNativeOperations} from '../dist/modifier-registry.js';
const rule=(operation,stage,extra={})=>({id:operation,nativeProperty:null,nativeType:null,nativeFunction:null,operation,target:'damage',unit:'damage',stage,interpretation:'test arithmetic',evidence:'synthetic',limitations:'test only',...extra});
const op=(operation,stage,value,extra)=>({id:operation,rule:rule(operation,stage,extra),value});
const base={damage:{value:10,unit:'damage'}};
test('ordered arithmetic and caps',()=>{
 const r=evaluateOperations(base,[op('cap_max',4,25),op('multiply',2,2,{parameterUnit:'ratio'}),op('add',1,5),op('cap_min',3,20)]);
 assert.equal(r.stats.damage.value,25);assert.deepEqual(r.trace.map(x=>x.id),['add','multiply','cap_min','cap_max']);assert.equal(base.damage.value,10);
});
test('unknown and inactive conditions remain distinct',()=>{
 const condition={op:'eq',key:'vats',value:true};
 assert.equal(evaluateOperations(base,[op('add',1,2,{condition})]).stats.damage.value,null);
 const r=evaluateOperations(base,[op('add',1,2,{condition})],{vats:false});
 assert.equal(r.stats.damage.value,10);assert.equal(r.trace[0].status,'inactive');
 assert.equal(evaluateOperations({damage:{value:0,unit:'damage'}},[op('add',1,2)]).stats.damage.value,2);
});
test('reject conflicting stages, duplicates, units and nonfinite values',()=>{
 for(const ops of [[op('add',1,1),op('add',2,2)],[op('add',1,1),op('replace',1,2)],[op('add',1,NaN)],[op('multiply',1,2)]])assert.throws(()=>evaluateOperations(base,ops));
});
test('exact curve lookup never interpolates or treats zero as missing',()=>{
 assert.equal(exactCurvePoint([{x:1,y:0},{x:3,y:5}],1),0);
 assert.equal(exactCurvePoint([{x:1,y:0},{x:3,y:5}],2),null);
 assert.throws(()=>exactCurvePoint([{x:1,y:0},{x:1,y:2}],1));
 assert.equal(inspectNativeOperations([{record:'00000001',offset:0,property:999,type:1,function:1,value:0,value1Raw:0,value2Raw:0}]).blockers.length,1);
});
