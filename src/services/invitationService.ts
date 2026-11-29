import { backend } from './backend';
import type { InvitationData } from './types';

export function loadInvitation(token: string): Promise<InvitationData | null> {
  return backend.getInvitation(token);
}
