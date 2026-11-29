// v480 Pages Function catch-all for /api/public/community/*
import { handlePublicCommunityV480Api } from '../../../_lib/community-v480.js';

export async function onRequest(context) {
  const { request, env, params } = context;
  const parts = Array.isArray(params?.route) ? params.route : (params?.route ? [params.route] : []);
  return handlePublicCommunityV480Api(request, env, parts.join('/'));
}
