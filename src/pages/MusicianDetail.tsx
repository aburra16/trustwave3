import { useSeoMeta } from '@unhead/react';
import { ArrowLeft, Music, ThumbsUp, ThumbsDown, Loader2, Zap, Sparkles } from 'lucide-react';
import { useParams, Link } from 'react-router-dom';
import { MainLayout } from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/button';
import { SongCard } from '@/components/songs/SongCard';
import { Skeleton } from '@/components/ui/skeleton';
import { useMusicianByGuid } from '@/hooks/useMusicianByGuid';
import { useSongsByMusician } from '@/hooks/useSongsByMusician';
import { usePodcastIndexEpisodes } from '@/hooks/usePodcastIndex';
import { usePublishReaction } from '@/hooks/useReaction';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { cn } from '@/lib/utils';
import { APP_NAME, KINDS } from '@/lib/constants';
import type { ScoredListItem, PodcastIndexFeed } from '@/lib/types';

/**
 * MusicianDetail Page - Implements the Hybrid Architecture
 * 
 * KEY CHANGES from the old "Local List" approach:
 * 1. Uses useMusicianByGuid for direct relay lookup by GUID (not pre-loaded list)
 * 2. Uses useSongsByMusician with #e and #g tag queries
 * 3. Falls back to Podcast Index API for songs not yet on relay (API Preview)
 * 4. Deep linking works because we query relay on-demand
 */
export default function MusicianDetail() {
  const { guid } = useParams<{ guid: string }>();
  const { user } = useCurrentUser();
  
  console.log('MusicianDetail: Loading musician with GUID:', guid);
  
  // PRIMARY: Fetch musician(s) by GUID directly from relay (on-demand, not from list)
  const { musicians: artistEntries, isLoading: loadingMusicians } = useMusicianByGuid(guid);
  
  const artistName = artistEntries[0]?.musicianName || artistEntries[0]?.name || 'Unknown Artist';
  const feedId = artistEntries[0]?.feedId;
  const artistArtwork = artistEntries[0]?.musicianArtwork;
  const musicianEventIds = artistEntries.map(e => e.id);
  const feedGuid = artistEntries[0]?.musicianFeedGuid || artistEntries[0]?.feedGuid;
  
  console.log('Fetching songs for musician event IDs:', musicianEventIds);
  
  // PRIMARY: Fetch songs from relay using #e tag (parent musician event ID) and #g tag (feed GUID)
  const { songs: relaySongs, isLoading: loadingRelaySongs } = useSongsByMusician(feedGuid, musicianEventIds);
  
  console.log(`Found ${relaySongs.length} songs on relay`);
  
  // SECONDARY (API Fallback): Fetch from Podcast Index if relay has no songs
  // This enables the "Import" feature for songs not yet on TrustWave
  const needsApiFallback = !loadingRelaySongs && relaySongs.length === 0 && feedId;
  const { data: apiEpisodes, isLoading: loadingApiEpisodes } = usePodcastIndexEpisodes(feedId, needsApiFallback);
  
  console.log(`API fallback: ${needsApiFallback ? 'enabled' : 'disabled'}, found ${apiEpisodes?.length || 0} episodes`);
  
  // Convert API episodes to preview format (can be imported with ⚡ button)
  const apiPreviewSongs: ScoredListItem[] = apiEpisodes?.map(ep => ({
    id: `api-preview-${ep.guid}`,
    pubkey: '',
    listATag: '',
    songGuid: ep.guid,
    songTitle: ep.title,
    songArtist: artistName,
    songUrl: ep.enclosureUrl,
    songArtwork: ep.image || ep.feedImage || artistArtwork,
    songDuration: ep.duration,
    feedId: String(ep.feedId),
    feedGuid: ep.podcastGuid,
    createdAt: ep.datePublished,
    event: {} as never,
    score: 0,
    upvotes: 0,
    downvotes: 0,
    userReaction: null,
    isApiPreview: true, // Flag for UI rendering
  })) || [];
  
  // Construct mock feed data for import functionality
  const mockFeed: PodcastIndexFeed | undefined = artistEntries[0] ? {
    id: parseInt(feedId || '0', 10),
    podcastGuid: feedGuid || '',
    title: artistName,
    url: artistEntries[0].musicianFeedUrl || '',
    originalUrl: '',
    link: '',
    description: '',
    author: artistName,
    ownerName: artistName,
    image: artistArtwork || '',
    artwork: artistArtwork || '',
    lastUpdateTime: 0,
    itunesId: null,
    language: 'en',
    categories: {},
  } : undefined;
  
  // Use relay songs (votable) primarily, API previews as fallback
  const songs = relaySongs.length > 0 ? relaySongs : apiPreviewSongs;
  const hasApiPreview = relaySongs.length === 0 && apiPreviewSongs.length > 0;
  const loadingSongs = loadingRelaySongs || (needsApiFallback && loadingApiEpisodes);
  
  // Use the primary entry (highest score) for metadata
  const primaryMusician = artistEntries.sort((a, b) => b.score - a.score)[0] || (songs[0] ? {
    id: `inferred-${artistName}`,
    musicianName: artistName,
    musicianArtwork: songs[0].songArtwork,
  } as ScoredListItem : null);
  
  // Aggregate stats across all entries
  const totalUpvotes = artistEntries.reduce((sum, e) => sum + e.upvotes, 0);
  const totalDownvotes = artistEntries.reduce((sum, e) => sum + e.downvotes, 0);
  const userReaction = artistEntries.find(e => e.userReaction)?.userReaction || null;
  
  const { mutate: publishReaction, isPending: isReacting } = usePublishReaction();
  
  useSeoMeta({
    title: `${artistName} | ${APP_NAME}`,
    description: `Listen to music from ${artistName} on TrustWave`,
  });
  
  const handleReaction = (reaction: '+' | '-') => {
    if (!user || !primaryMusician) return;
    
    // Can't vote on inferred musicians (they don't have a real Nostr event)
    if (primaryMusician.id.startsWith('inferred-')) {
      console.log('Cannot vote on inferred musician - no musician event exists');
      return;
    }
    
    publishReaction({
      targetEventId: primaryMusician.id,
      targetPubkey: primaryMusician.pubkey || '',
      targetKind: primaryMusician.event?.kind || KINDS.LIST_ITEM,
      reaction,
      currentReaction: userReaction,
    });
  };
  
  const artwork = primaryMusician?.musicianArtwork || primaryMusician?.songArtwork;
  const description = primaryMusician?.description;
  
  const sortedSongs = [...songs].sort((a, b) => b.createdAt - a.createdAt);
  
  const isLoading = loadingMusicians;
  
  if (isLoading) {
    return (
      <MainLayout>
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
          </div>
        </div>
      </MainLayout>
    );
  }
  
  // Artist not found on relay
  if (artistEntries.length === 0 && songs.length === 0 && !loadingMusicians && !loadingSongs) {
    return (
      <MainLayout>
        <div className="container mx-auto px-4 py-8">
          <div className="text-center py-20">
            <Music className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Artist Not Found</h2>
            <p className="text-muted-foreground mb-6">
              This artist hasn't been added to TrustWave yet.
            </p>
            <Button asChild>
              <Link to="/search">Search for Music</Link>
            </Button>
          </div>
        </div>
      </MainLayout>
    );
  }
  
  return (
    <MainLayout>
      <div className="container mx-auto px-4 py-8">
        {/* Back Button */}
        <Button variant="ghost" className="mb-6" asChild>
          <Link to="/musicians">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Artists
          </Link>
        </Button>
        
        {/* Artist Header */}
        <div className="relative rounded-2xl overflow-hidden mb-8">
          {/* Background */}
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-background/80 to-background" />
          {artwork && (
            <div className="absolute inset-0 opacity-20 blur-2xl">
              <img src={artwork} alt="" className="w-full h-full object-cover" />
            </div>
          )}
          
          {/* Content */}
          <div className="relative p-8 flex flex-col md:flex-row gap-8 items-start md:items-end">
            {/* Artwork */}
            <div className="w-48 h-48 rounded-xl overflow-hidden bg-secondary flex-shrink-0 shadow-2xl ring-2 ring-tw-purple/20">
              {artwork ? (
                <img src={artwork} alt={artistName} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-tw-purple/20 to-tw-cyan/20 flex items-center justify-center">
                  <Music className="w-20 h-20 text-muted-foreground/30" />
                </div>
              )}
            </div>
            
            {/* Info */}
            <div className="flex-1">
              <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-tw-purple to-tw-cyan bg-clip-text text-transparent">
                {artistName}
              </h1>
              {description && (
                <p className="text-muted-foreground mb-4 max-w-2xl">
                  {description}
                </p>
              )}
              
              {/* Release count */}
              {artistEntries.length > 1 && (
                <p className="text-sm text-muted-foreground mb-4">
                  {artistEntries.length} releases • {songs.length} tracks
                </p>
              )}
              
              <div className="flex flex-wrap items-center gap-4">
                {/* Aggregated Score */}
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <ThumbsUp className="w-5 h-5 text-tw-success" />
                    <span className="font-semibold">{totalUpvotes}</span>
                  </div>
                  {totalDownvotes > 0 && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <ThumbsDown className="w-5 h-5" />
                      <span>{totalDownvotes}</span>
                    </div>
                  )}
                </div>
                
                {/* Actions - only show if this is a real musician entry */}
                {user && primaryMusician && !primaryMusician.id.startsWith('inferred-') && (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleReaction('+')}
                      disabled={isReacting}
                      className={cn(
                        userReaction === '+' && 'border-tw-success text-tw-success'
                      )}
                    >
                      <ThumbsUp className={cn(
                        'w-4 h-4 mr-1.5',
                        userReaction === '+' && 'fill-current'
                      )} />
                      Upvote
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleReaction('-')}
                      disabled={isReacting}
                      className={cn(
                        userReaction === '-' && 'border-destructive text-destructive'
                      )}
                    >
                      <ThumbsDown className={cn(
                        'w-4 h-4 mr-1.5',
                        userReaction === '-' && 'fill-current'
                      )} />
                      Downvote
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
        
        {/* Episodes/Songs */}
        <div>
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-3">
            Tracks
            {artistEntries.length > 1 && (
              <span className="text-sm font-normal text-muted-foreground">
                from {artistEntries.length} releases
              </span>
            )}
            {hasApiPreview && (
              <span className="flex items-center gap-1 text-sm font-normal text-tw-cyan">
                <Sparkles className="w-4 h-4" />
                API Preview - Import with <Zap className="w-3 h-3" />
              </span>
            )}
          </h2>
          
          {loadingSongs ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4 p-3">
                  <Skeleton className="w-14 h-14 rounded-lg" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-3 w-32" />
                  </div>
                  <Skeleton className="h-4 w-12" />
                </div>
              ))}
            </div>
          ) : sortedSongs.length > 0 ? (
            <div className="space-y-1">
              {sortedSongs.map((song, index) => (
                <SongCard 
                  key={song.id} 
                  song={song}
                  index={index}
                  queue={sortedSongs}
                  variant="default"
                  feed={mockFeed}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 bg-card rounded-xl border border-dashed border-border">
              <Music className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">No tracks available for this artist</p>
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  );
}
