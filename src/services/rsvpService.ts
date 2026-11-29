import type { RsvpInput } from '../lib/validation';
import type { RSVP } from '../types';
import { backend } from './backend';

export function sendRsvp(token: string, input: RsvpInput): Promise<RSVP> {
  return backend.submitRsvp(token, input);
}
