/* Warm instances (Operation Initium Maxima, 11 December 2026). The owner asked for the player-facing callables to stay
   warm: one instance each of civic (every save, chat, Assembly), accounts (founding, sign-in, recovery) and the referee
   (battles) is kept running, so the first call after a quiet spell or a deploy does not wait for a new instance to
   start. Deploy writes EDICTUM_WARM=1 into functions/.env.<project> for the live project only (.github/workflows/deploy.yml;
   the repository variable WARM_INSTANCES=off turns it off without a code change); previews, staging and the emulators
   run with none.

   Cost (Cloud Run's idle rate for a minimum instance, europe-west1, December 2026: $0.0000025 a vCPU-second and
   $0.0000025 a GiB-second): civic and the referee (1 vCPU, 512 MiB) about $10 a month each, accounts (256 MiB, a sixth
   of a vCPU) about $3, so about $23 a month for the three. Concurrency 80 means one warm instance carries most of the
   traffic; busier moments still add instances as before, up to maxInstances. */
export const WARM = process.env.EDICTUM_WARM === '1' ? 1 : 0;
