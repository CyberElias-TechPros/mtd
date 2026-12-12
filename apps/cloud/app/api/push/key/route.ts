import { json, preflight, route } from '@/lib/http';
import { publicKey, pushConfigured } from '@/lib/push';

/** The VAPID public key the browser needs before it can subscribe. Public by design. */
export async function GET(request: Request) {
  return route(request, async () => {
    return json({ configured: pushConfigured(), key: publicKey() }, { request });
  });
}

export const OPTIONS = preflight;
