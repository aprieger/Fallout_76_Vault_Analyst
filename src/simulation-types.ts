/** Research-only family contracts. A channel is present only when explicitly modeled. */
export interface DamageChannel {
 readonly channelId:string;
 readonly damagePerAttack:number;
 readonly unit:'damage/attack';
 readonly provenance:{readonly curveId:string;readonly curvePath:string;readonly curveSha256:string};
}
export interface MagazineTiming {
 readonly family:'magazine';
 readonly attacksPerSecond:number;
 readonly capacity:number;
 readonly reloadSeconds:number;
 readonly startupSeconds:number;
 readonly cycleConvention:'N/r + reload + startup';
 readonly status:'historical-hypothesis';
}
export function describeDirectMagazine(channel:DamageChannel,timing:MagazineTiming){
 if(!channel.channelId||!Number.isFinite(channel.damagePerAttack)||channel.damagePerAttack<0||channel.unit!=='damage/attack'||!channel.provenance.curveId||!channel.provenance.curvePath||!/^[a-f0-9]{64}$/.test(channel.provenance.curveSha256))throw Error('Invalid damage channel');
 if(timing.family!=='magazine'||!Number.isFinite(timing.attacksPerSecond)||timing.attacksPerSecond<=0||!Number.isSafeInteger(timing.capacity)||timing.capacity<=0||!Number.isFinite(timing.reloadSeconds)||timing.reloadSeconds<0||!Number.isFinite(timing.startupSeconds)||timing.startupSeconds<0||timing.cycleConvention!=='N/r + reload + startup'||timing.status!=='historical-hypothesis')throw Error('Invalid magazine timing');
 return {damageChannels:[structuredClone(channel)],timing:structuredClone(timing),productionEligible:false as const};
}
