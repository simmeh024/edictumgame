import {onSchedule} from 'firebase-functions/v2/scheduler';
import {getFirestore} from './db.js';
import {logger} from 'firebase-functions';
import {runExileTimer} from './haalesh-exile.js';
import {runGreywaterTide} from './greywater-tide.js';
import {settleAssemblyRegion} from './civic.js';
import {frTick} from './forbidden-tick.js';
export const haaleshExileClock=process.env.EDICTUM_SCHEDULES==='off'?undefined:onSchedule({schedule:'* * * * *',timeZone:'Etc/UTC',region:'europe-west1',memory:'512MiB',timeoutSeconds:240,maxInstances:1,concurrency:1,retryCount:0},async ev=>{
 /* the Forbidden Reach's own tick (functions/forbidden-tick.js; part 0, PR 11) rides on this clock, in the Reach's
    database alone: its failure is logged and never stops the real world's two clocks */
 const at=Date.parse(ev&&ev.scheduleTime)||Date.now(),reach=frTick({at}).catch(err=>({status:'failed',error:String(err&&err.message||err)}));
 const db=getFirestore(),[exile,tide,fr]=await Promise.all([runExileTimer(db,{settle:settleAssemblyRegion}),runGreywaterTide(db),reach]);
 logger.info('Haalesh exile server clock',exile);logger.info('Greywater tide event clock',tide);
 if(fr.status==='ran')logger.info('Forbidden Reach tick',fr);else if(fr.status==='failed')logger.error('Forbidden Reach tick',fr);
});
