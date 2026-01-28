import { createContext, useContext, useReducer, useRef, useEffect, type ReactNode } from 'react';
import type { ScoredListItem, PlayerState } from '@/lib/types';

interface PlayerContextType {
  state: PlayerState;
  playTrack: (track: ScoredListItem, queue?: ScoredListItem[], index?: number) => void;
  togglePlay: () => void;
  seekTo: (time: number) => void;
  setVolume: (volume: number) => void;
  nextTrack: () => void;
  previousTrack: () => void;
  audioRef: React.RefObject<HTMLAudioElement | null>;
}

const PlayerContext = createContext<PlayerContextType | null>(null);

type PlayerAction =
  | { type: 'SET_TRACK'; track: ScoredListItem; queue: ScoredListItem[]; index: number }
  | { type: 'TOGGLE_PLAY' }
  | { type: 'SET_PLAYING'; isPlaying: boolean }
  | { type: 'SET_TIME'; currentTime: number }
  | { type: 'SET_DURATION'; duration: number }
  | { type: 'SET_VOLUME'; volume: number }
  | { type: 'NEXT_TRACK' }
  | { type: 'PREVIOUS_TRACK' };

const initialState: PlayerState = {
  currentTrack: null,
  isPlaying: false,
  currentTime: 0,
  duration: 0,
  volume: 0.8,
  queue: [],
  queueIndex: 0,
};

function playerReducer(state: PlayerState, action: PlayerAction): PlayerState {
  switch (action.type) {
    case 'SET_TRACK':
      return {
        ...state,
        currentTrack: action.track,
        queue: action.queue,
        queueIndex: action.index,
        isPlaying: true,
        currentTime: 0,
        duration: 0,
      };
    case 'TOGGLE_PLAY':
      return { ...state, isPlaying: !state.isPlaying };
    case 'SET_PLAYING':
      return { ...state, isPlaying: action.isPlaying };
    case 'SET_TIME':
      return { ...state, currentTime: action.currentTime };
    case 'SET_DURATION':
      return { ...state, duration: action.duration };
    case 'SET_VOLUME':
      return { ...state, volume: action.volume };
    case 'NEXT_TRACK': {
      const nextIndex = state.queueIndex + 1;
      if (nextIndex < state.queue.length) {
        return {
          ...state,
          currentTrack: state.queue[nextIndex],
          queueIndex: nextIndex,
          currentTime: 0,
          duration: 0,
        };
      }
      return { ...state, isPlaying: false };
    }
    case 'PREVIOUS_TRACK': {
      const prevIndex = state.queueIndex - 1;
      if (prevIndex >= 0) {
        return {
          ...state,
          currentTrack: state.queue[prevIndex],
          queueIndex: prevIndex,
          currentTime: 0,
          duration: 0,
        };
      }
      return state;
    }
    default:
      return state;
  }
}

export function PlayerProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(playerReducer, initialState);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  
  // Create audio element on mount
  useEffect(() => {
    const audio = new Audio();
    audio.volume = initialState.volume;
    audioRef.current = audio;
    
    audio.addEventListener('timeupdate', () => {
      dispatch({ type: 'SET_TIME', currentTime: audio.currentTime });
    });
    
    audio.addEventListener('loadedmetadata', () => {
      dispatch({ type: 'SET_DURATION', duration: audio.duration });
    });
    
    audio.addEventListener('ended', () => {
      dispatch({ type: 'NEXT_TRACK' });
    });
    
    audio.addEventListener('play', () => {
      dispatch({ type: 'SET_PLAYING', isPlaying: true });
    });
    
    audio.addEventListener('pause', () => {
      dispatch({ type: 'SET_PLAYING', isPlaying: false });
    });
    
    return () => {
      audio.pause();
      audio.src = '';
    };
  }, []);
  
  // Handle track changes
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !state.currentTrack?.songUrl) return;
    
    audio.src = state.currentTrack.songUrl;
    if (state.isPlaying) {
      audio.play().catch(console.error);
    }
  }, [state.currentTrack?.id]);
  
  // Handle play/pause
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    
    if (state.isPlaying && audio.src) {
      audio.play().catch(console.error);
    } else {
      audio.pause();
    }
  }, [state.isPlaying]);
  
  // Handle volume changes
  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.volume = state.volume;
    }
  }, [state.volume]);
  
  const playTrack = (track: ScoredListItem, queue: ScoredListItem[] = [track], index = 0) => {
    dispatch({ type: 'SET_TRACK', track, queue, index });
  };
  
  const togglePlay = () => {
    dispatch({ type: 'TOGGLE_PLAY' });
  };
  
  const seekTo = (time: number) => {
    const audio = audioRef.current;
    if (audio) {
      audio.currentTime = time;
      dispatch({ type: 'SET_TIME', currentTime: time });
    }
  };
  
  const setVolume = (volume: number) => {
    dispatch({ type: 'SET_VOLUME', volume });
  };
  
  const nextTrack = () => {
    dispatch({ type: 'NEXT_TRACK' });
  };
  
  const previousTrack = () => {
    dispatch({ type: 'PREVIOUS_TRACK' });
  };
  
  return (
    <PlayerContext.Provider value={{
      state,
      playTrack,
      togglePlay,
      seekTo,
      setVolume,
      nextTrack,
      previousTrack,
      audioRef,
    }}>
      {children}
    </PlayerContext.Provider>
  );
}

export function usePlayer() {
  const context = useContext(PlayerContext);
  if (!context) {
    throw new Error('usePlayer must be used within a PlayerProvider');
  }
  return context;
}
