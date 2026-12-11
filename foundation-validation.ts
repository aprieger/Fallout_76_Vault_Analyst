/** Validate JSON before consuming externally supplied rule/configuration data. */
export function assertSafeJson(value:unknown,depth=0):void{
 if(depth>64)throw Error('JSON depth exceeded');
 if(value===null||typeof value==='string'||typeof value==='boolean')return;
 if(typeof value==='number'&&Number.isFinite(value))return;
 if(Array.isArray(value)){if(value.length>100000)throw Error('Array limit');for(const v of value)assertSafeJson(v,depth+1);return;}
 if(typeof value!=='object'||value===null||![Object.prototype,null].includes(Object.getPrototypeOf(value)))throw Error('Invalid JSON value');
 for(const [key,v] of Object.entries(value)){if(['__proto__','prototype','constructor'].includes(key))throw Error('Unsafe property key');assertSafeJson(v,depth+1);}
}
export const record=(v:unknown):v is Record<string,unknown>=>v!==null&&typeof v==='object'&&!Array.isArray(v);
export const id=(v:unknown):v is string=>typeof v==='string'&&v.trim().length>0&&!['__proto__','prototype','constructor'].includes(v);
export const strings=(v:unknown):v is string[]=>Array.isArray(v)&&v.every(id)&&new Set(v).size===v.length;
export const finite=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v);
export function requireValid(test:unknown,message:string):asserts test{if(!test)throw Error(message);}
export const ordered=(v:Iterable<string>)=>[...new Set(v)].sort();
