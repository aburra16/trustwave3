import { Play, Pause, SkipBack, SkipForward, Volume2 } from 'lucide-react';
import { usePlayer } from '@/contexts/PlayerContext';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { cn } from '@/lib/utils';

function formatTime(seconds: number): string {
  if (!seconds || isNaN(seconds)) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function MiniPlayer() {
  const { state, togglePlay, seekTo, setVolume, nextTrack, previousTrack } = usePlayer();
  
  if (!state.currentTrack) {
    return null;
  }
  
  const progress = state.duration > 0 ? (state.currentTime / state.duration) * 100 : 0;
  
  return (
    <div className="fixed bottom-16 md:bottom-0 left-0 right-0 z-40 border-t border-border/50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      {/* Progress Bar */}
      <div 
        className="h-1 bg-secondary cursor-pointer group"
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const percent = (e.clientX - rect.left) / rect.width;
          seekTo(percent * state.duration);
        }}
      >
        <div 
          className="h-full bg-gradient-to-r from-tw-purple to-tw-cyan transition-all"
          style={{ width: `${progress}%` }}
        />
      </div>
      
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center gap-4">
          {/* Track Info */}
          <div className="flex items-center gap-3 flex-1 min-w-0">
            {/* Album Art */}
            <div className="w-12 h-12 rounded-lg overflow-hidden bg-secondary flex-shrink-0">
              {state.currentTrack.songArtwork ? (
                <img 
                  src={state.currentTrack.songArtwork} 
                  alt={state.currentTrack.songTitle || 'Album art'}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-tw-purple/20 to-tw-cyan/20 flex items-center justify-center">
                  <Play className="w-5 h-5 text-muted-foreground" />
                </div>
              )}
            </div>
            
            {/* Track Details */}
            <div className="min-w-0 flex-1">
              <h4 className="font-medium text-sm truncate">
                {state.currentTrack.songTitle || 'Unknown Track'}
              </h4>
              <p className="text-xs text-muted-foreground truncate">
                {state.currentTrack.songArtist || 'Unknown Artist'}
              </p>
            </div>
          </div>
          
          {/* Controls */}
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 hidden sm:flex"
              onClick={previousTrack}
              disabled={state.queueIndex === 0}
            >
              <SkipBack className="w-4 h-4" />
            </Button>
            
            <Button
              variant="default"
              size="icon"
              className="h-10 w-10 rounded-full"
              onClick={togglePlay}
            >
              {state.isPlaying ? (
                <Pause className="w-5 h-5" />
              ) : (
                <Play className="w-5 h-5 ml-0.5" />
              )}
            </Button>
            
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 hidden sm:flex"
              onClick={nextTrack}
              disabled={state.queueIndex >= state.queue.length - 1}
            >
              <SkipForward className="w-4 h-4" />
            </Button>
          </div>
          
          {/* Time */}
          <div className="hidden md:flex items-center gap-2 text-xs text-muted-foreground min-w-24">
            <span>{formatTime(state.currentTime)}</span>
            <span>/</span>
            <span>{formatTime(state.duration)}</span>
          </div>
          
          {/* Volume */}
          <div className="hidden lg:flex items-center gap-2 w-32">
            <Volume2 className="w-4 h-4 text-muted-foreground" />
            <Slider
              value={[state.volume * 100]}
              max={100}
              step={1}
              onValueChange={([value]) => setVolume(value / 100)}
              className="w-full"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
