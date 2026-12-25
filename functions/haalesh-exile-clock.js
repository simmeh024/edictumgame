import {onSchedule} from 'firebase-functions/v2/scheduler';
import {getFirestore} from './db.js';
import {logger} from 'firebase-functions';
import {runExileTimer} from './haalesh-exile.js';
import {runGreywaterTide} from './greywater-tide.js';
import {regionSeats,settleAssemblyRegion} from './civic.js';
import {symTick} from './region-symbols.js';
import {frTick} from './forbidden-tick.js';
import {caGoClock} from './ca-golive.js';
export const haaleshExileClock=process.env.EDICTUM_SCHEDULES==='off'?undefined:onSchedule({schedule:'* * * * *',timeZone:'Etc/UTC',region:'europe-west1',memory:'512MiB',timeoutSeconds:240,maxInstances:1,concurrency:1,retryCount:0},async ev=>{
 /* the Forbidden Reach's own tick (functions/forbidden-tick.js; part 0, PR 11) rides on this clock, in the Reach's
    database alone: its failure is logged and never stops the real world's two clocks */
 const at=Date.parse(ev&&ev.scheduleTime)||Date.now(),reach=frTick({at}).catch(err=>({status:'failed',error:String(err&&err.message||err)}));
 /* the go-live switch's presses set for a time (functions/ca-golive.js; part 0, PR 15): one read of the queue a minute,
    and a press run in the minute it falls due. Its failure is logged and stops neither clock */
 const live=caGoClock({now:at}).catch(err=>({status:'failed',error:String(err&&err.message||err)}));
 /* the votes on regions' symbols whose time is up (functions/region-symbols.js): one query a minute */
 const db=getFirestore(),syms=symTick(db,reg=>regionSeats(db,reg),at).catch(err=>{logger.error('Regional symbols',err);return [];});
 const [exile,tide,fr,go,sym]=await Promise.all([runExileTimer(db,{settle:settleAssemblyRegion}),runGreywaterTide(db),reach,live,syms]);
 logger.info('Haalesh exile server clock',exile);logger.info('Greywater tide event clock',tide);
 if(fr.status==='ran')logger.info('Forbidden Reach tick',fr);else if(fr.status==='failed')logger.error('Forbidden Reach tick',fr);
 if(sym.length)logger.info('Regional symbols counted',{regions:sym});
 if(go.status==='ran')logger.info('Go-live presses',go);else if(go.status==='failed')logger.error('Go-live presses',go);
});
