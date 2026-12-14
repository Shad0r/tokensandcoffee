import { handleLead } from './_lead.js';

export async function onRequest(context) {
  return handleLead(context, 'guest-pitch');
}
