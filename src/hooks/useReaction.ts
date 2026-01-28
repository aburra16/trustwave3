import { useMutation, useQueryClient } from '@tanstack/react-query';
import { NRelay1 } from '@nostrify/nostrify';
import { useCurrentUser } from './useCurrentUser';
import { DCOSL_RELAY, KINDS } from '@/lib/constants';

interface PublishReactionParams {
  targetEventId: string;
  targetPubkey: string;
  targetKind: number;
  reaction: '+' | '-';
  currentReaction: '+' | '-' | null;
}

/**
 * Hook to publish a reaction (upvote/downvote) to an event
 * Implements NIP-25 reactions
 */
export function usePublishReaction() {
  const { user } = useCurrentUser();
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (params: PublishReactionParams) => {
      if (!user) {
        throw new Error('You must be logged in to react');
      }
      
      const { targetEventId, targetPubkey, targetKind, reaction, currentReaction } = params;
      
      // If clicking the same reaction, it's a toggle off (no new event needed)
      // But Nostr doesn't have "delete" semantics for reactions easily,
      // so we'll just publish a new reaction (the latest wins)
      if (currentReaction === reaction) {
        console.log('Same reaction clicked, toggling off is not supported');
        return null;
      }
      
      // Build the reaction event
      const tags: string[][] = [
        ['e', targetEventId],
        ['p', targetPubkey],
        ['k', String(targetKind)],
      ];
      
      const event = await user.signer.signEvent({
        kind: KINDS.REACTION,
        content: reaction,
        tags,
        created_at: Math.floor(Date.now() / 1000),
      });
      
      // Publish to the DCOSL relay
      const relay = new NRelay1(DCOSL_RELAY);
      
      try {
        await relay.event(event);
        console.log('Reaction published:', reaction, 'to event:', targetEventId);
      } finally {
        await relay.close();
      }
      
      return event;
    },
    onSuccess: () => {
      // Invalidate queries to refetch with new reaction
      queryClient.invalidateQueries({ queryKey: ['musicianByGuid'] });
      queryClient.invalidateQueries({ queryKey: ['songsByMusician'] });
      queryClient.invalidateQueries({ queryKey: ['hybridSearch'] });
    },
  });
}
