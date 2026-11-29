// v482 Pages Function catch-all for /api/public/about/{stats,contact,tickets}
import { handlePublicAboutV482Api } from '../../../_lib/about-v482.js';

export async function onRequest(context) {
  const { request, env, params } = context;
  const parts = Array.isArray(params?.route) ? params.route : (params?.route ? [params.route] : []);
  return handlePublicAboutV482Api(request, env, parts.join('/'));
}
