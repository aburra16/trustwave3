import { Link } from 'react-router-dom';
import { Music, ThumbsUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ScoredListItem } from '@/lib/types';

interface MusicianCardProps {
  musician: ScoredListItem;
  className?: string;
}

export function MusicianCard({ musician, className }: MusicianCardProps) {
  const name = musician.musicianName || musician.name || 'Unknown Artist';
  const artwork = musician.musicianArtwork;
  const guid = musician.musicianFeedGuid || musician.feedGuid;
  
  return (
    <Link
      to={`/musician/${guid}`}
      className={cn(
        'group relative rounded-xl overflow-hidden bg-card border border-border/50 transition-all duration-300',
        'hover:border-tw-purple/50 hover:shadow-lg hover:shadow-tw-purple/10 hover:scale-[1.02]',
        className
      )}
    >
      {/* Artwork */}
      <div className="aspect-square relative overflow-hidden">
        {artwork ? (
          <img 
            src={artwork} 
            alt={name}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-tw-purple/20 to-tw-cyan/20 flex items-center justify-center">
            <Music className="w-12 h-12 text-muted-foreground/30" />
          </div>
        )}
        
        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
        
        {/* Score badge */}
        {musician.score > 0 && (
          <div className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-background/80 backdrop-blur text-xs font-medium flex items-center gap-1">
            <ThumbsUp className="w-3 h-3 text-tw-success" />
            <span>{musician.score}</span>
          </div>
        )}
      </div>
      
      {/* Info */}
      <div className="p-3">
        <h3 className="font-semibold text-sm truncate group-hover:text-tw-purple transition-colors">
          {name}
        </h3>
        {musician.description && (
          <p className="text-xs text-muted-foreground truncate mt-0.5">
            {musician.description}
          </p>
        )}
      </div>
    </Link>
  );
}
