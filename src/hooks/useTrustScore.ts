import { useQuery } from '@tanstack/react-query';
import { NRelay1 } from '@nostrify/nostrify';
import { useTrustProviders } from './useTrustedAssertions';
import { useCurrentUser } from './useCurrentUser';
import { KINDS, NIP85_RELAY } from '@/lib/constants';

/**
 * Hook to fetch a single user's trust score
 * Much more efficient than building entire trust map
 */
export function useTrustScore(subjectPubkey: string | undefined) {
  const { data: providers } = useTrustProviders();
  const { user } = useCurrentUser();
  
  // Get the service provider info (who calculates the scores)
  const rankProvider = providers?.find(p => p.service === '30382:rank');
  const serviceProviderPubkey = rankProvider?.pubkey;
  const serviceRelay = rankProvider?.relay;
  
  // If checking the current user's own score, return 100
  if (subjectPubkey === user?.pubkey) {
    return {
      data: 100,
      isLoading: false,
    };
  }
  
  // If no service provider, return 0
  if (!serviceProviderPubkey || !serviceRelay) {
    return {
      data: 0,
      isLoading: false,
    };
  }
  
  return useQuery({
    queryKey: ['trustScore', subjectPubkey, serviceProviderPubkey],
    queryFn: async (): Promise<number> => {
      if (!subjectPubkey) return 0;
      
      const relay = new NRelay1(serviceRelay);
      
      try {
        const events = await relay.query([{
          kinds: [KINDS.TRUSTED_ASSERTION_PUBKEY],
          authors: [serviceProviderPubkey],
          '#d': [subjectPubkey],
          limit: 1,
        }]);
        
        if (events.length === 0) {
          return 0;
        }
        
        const rankTag = events[0].tags.find(([name]) => name === 'rank')?.[1];
        const rank = rankTag ? parseInt(rankTag, 10) : 0;
        
        return rank;
      } finally {
        await relay.close();
      }
    },
    enabled: !!subjectPubkey,
    staleTime: Infinity, // Cache forever for the session
    gcTime: Infinity, // Don't garbage collect
  });
}

/**
 * Hook to batch fetch trust scores for multiple pubkeys
 * Fetches all in parallel for efficiency
 */
export function useBatchTrustScores(pubkeys: string[]) {
  const { data: providers } = useTrustProviders();
  const { user } = useCurrentUser();
  
  const rankProvider = providers?.find(p => p.service === '30382:rank');
  const serviceProviderPubkey = rankProvider?.pubkey;
  const serviceRelay = rankProvider?.relay;
  
  return useQuery({
    queryKey: ['batchTrustScores', pubkeys.join(','), serviceProviderPubkey],
    queryFn: async (): Promise<Map<string, number>> => {
      if (pubkeys.length === 0) {
        return new Map();
      }
      
      const trustScores = new Map<string, number>();
      
      // If no service provider, return empty map (no one is trusted)
      // EXCEPT the current user always has rank 100 from their own perspective
      if (!serviceProviderPubkey || !serviceRelay) {
        if (user?.pubkey) {
          trustScores.set(user.pubkey, 100); // User always trusts themselves
        }
        return trustScores;
      }
      
      let relay = new NRelay1(serviceRelay);
      let events = [];
      
      try {
        // Try the service relay first
        events = await relay.query([{
          kinds: [KINDS.TRUSTED_ASSERTION_PUBKEY],
          authors: [serviceProviderPubkey],
          '#d': pubkeys,
          limit: pubkeys.length,
        }]);
      } catch (error) {
        console.warn(`Failed to fetch from ${serviceRelay}, trying fallback...`);
        await relay.close();
        
        // Fallback to nip85.brainstorm.world if service relay fails
        relay = new NRelay1(NIP85_RELAY);
        events = await relay.query([{
          kinds: [KINDS.TRUSTED_ASSERTION_PUBKEY],
          authors: [serviceProviderPubkey],
          '#d': pubkeys,
          limit: pubkeys.length,
        }]);
      }
      
      for (const event of events) {
        const dTag = event.tags.find(([name]) => name === 'd')?.[1];
        const rankTag = event.tags.find(([name]) => name === 'rank')?.[1];
        
        if (dTag && rankTag) {
          const rank = parseInt(rankTag, 10);
          trustScores.set(dTag, rank);
        }
      }
      
      // User always trusts themselves (rank 100)
      if (user?.pubkey) {
        trustScores.set(user.pubkey, 100);
      }
      
      await relay.close();
      return trustScores;
    },
    enabled: pubkeys.length > 0,
    staleTime: Infinity, // Cache forever for the session
    gcTime: Infinity,
  });
}
