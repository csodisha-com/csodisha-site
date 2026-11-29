import { handlePublicSearchZeroApi } from '../../_lib/neural-studio-v471.js';

export async function onRequestPost(context) {
  return handlePublicSearchZeroApi(context.request, context.env);
}
