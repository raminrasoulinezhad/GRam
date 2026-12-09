import { getStore } from '@netlify/blobs';
import { deliverDueWalks } from './deliverCues.mjs';

/**
 * A second chance for a row the long wait missed.
 *
 * A home-screen walk can run longer than one function is allowed to stay awake. This runs
 * every minute and sends anything that is due and not yet sent.
 */
export default async () => {
  await deliverDueWalks(getStore({ name: 'walk-cues', consistency: 'strong' }));
};

export const config = {
  schedule: '* * * * *',
};
