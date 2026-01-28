import { useQuery } from '@tanstack/react-query';
import { NRelay1 } from '@nostrify/nostrify';
import { useCurrentUser } from './useCurrentUser';
import { KINDS, NIP85_RELAY, GENESIS_CURATOR_PUBKEY } from '@/lib/constants';
import type { TrustProvider } from '@/lib/types';

/**
 * Hook to fetch the user's trusted providers (kind 10040)
 * Falls back to Genesis Curator if user has no trust graph
 */
export function useTrustProviders() {
  const { user } = useCurrentUser();
  
  return useQuery({
    queryKey: ['trustProviders', user?.pubkey],
    queryFn: async (): Promise<TrustProvider[]> => {
      const pubkeyToQuery = user?.pubkey || GENESIS_CURATOR_PUBKEY;
      
      console.log(`Fetching trust providers for: ${pubkeyToQuery.slice(0, 8)}`);
      
      const relay = new NRelay1(NIP85_RELAY);
      
      try {
        // Try to fetch user's kind 10040 (trusted providers list)
        const events = await relay.query([{
          kinds: [KINDS.TRUSTED_PROVIDERS],
          authors: [pubkeyToQuery],
          limit: 1,
        }]);
        
        if (events.length > 0) {
          const providers: TrustProvider[] = [];
          
          for (const tag of events[0].tags) {
            // Format: ["z", "<pubkey>", "<relay>", "<kind:property>"]
            if (tag[0] === 'z' && tag.length >= 4) {
              providers.push({
                pubkey: tag[1],
                relay: tag[2],
                service: tag[3],
              });
            }
          }
          
          console.log(`Found ${providers.length} trust providers`);
          return providers;
        }
        
        // Fallback: If user has no trust providers, use Genesis Curator's defaults
        if (user?.pubkey && user.pubkey !== GENESIS_CURATOR_PUBKEY) {
          console.log('User has no trust providers, falling back to Genesis Curator');
          
          const genesisEvents = await relay.query([{
            kinds: [KINDS.TRUSTED_PROVIDERS],
            authors: [GENESIS_CURATOR_PUBKEY],
            limit: 1,
          }]);
          
          if (genesisEvents.length > 0) {
            const providers: TrustProvider[] = [];
            
            for (const tag of genesisEvents[0].tags) {
              if (tag[0] === 'z' && tag.length >= 4) {
                providers.push({
                  pubkey: tag[1],
                  relay: tag[2],
                  service: tag[3],
                });
              }
            }
            
            return providers;
          }
        }
        
        // Ultimate fallback: hardcoded provider
        console.log('No trust providers found, using hardcoded fallback');
        return [{
          pubkey: GENESIS_CURATOR_PUBKEY,
          relay: NIP85_RELAY,
          service: '30382:rank',
        }];
      } finally {
        await relay.close();
      }
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}
