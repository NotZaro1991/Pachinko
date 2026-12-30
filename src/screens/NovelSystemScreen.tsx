import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { NovelLibraryHub } from '../components/novel/NovelLibraryHub';
import { NovelParticlesBackdrop } from '../components/novel/NovelParticlesBackdrop';
import { RelationshipNetworkView } from '../components/novel/RelationshipNetworkView';
import { VisualNovelReader } from '../components/novel/VisualNovelReader';
import {
  getStoryReadingProgress,
  hydratePublishedLibraryFromFirestore,
  loadNovelLibraryState,
  syncReadingProgressToFirestore,
  updateReadingProgressState,
} from '../novel/library/libraryStore';
import type { NovelLibraryState } from '../novel/library/types';
import type { CharacterId, GameConfig, PlayerProfile } from '../types/game';

interface NovelSystemScreenProps {
  initialCharacterId?: CharacterId;
  profile: PlayerProfile;
  config: GameConfig;
  onRegisterBackInterceptor?: (fn: (() => boolean) | null) => void;
}

type NovelScreenView =
  | { mode: 'hub' }
  | { mode: 'reader'; characterId: string; storyId: string }
  | { mode: 'relationships' };

export const NovelSystemScreen: React.FC<NovelSystemScreenProps> = ({
  initialCharacterId,
  profile,
  onRegisterBackInterceptor,
}) => {
  const [library, setLibrary] = useState<NovelLibraryState>(() => loadNovelLibraryState());
  const [view, setView] = useState<NovelScreenView>({ mode: 'hub' });

  const userId = profile?.uid || 'guest_local';

  // Hydrate any published updates from Firestore without blocking initial render
  useEffect(() => {
    let active = true;
    hydratePublishedLibraryFromFirestore(library).then((merged) => {
      if (active && merged !== library) {
        setLibrary(merged);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Register hardware/app back interceptor so sub-views step back inside Novel Library first
  useEffect(() => {
    if (!onRegisterBackInterceptor) return;
    if (view.mode === 'hub') {
      onRegisterBackInterceptor(null);
      return;
    }
    const handler = () => {
      setView({ mode: 'hub' });
      return true;
    };
    onRegisterBackInterceptor(handler);
    return () => onRegisterBackInterceptor(null);
  }, [view, onRegisterBackInterceptor]);

  const activeAccentColor = useMemo(() => {
    if (view.mode === 'reader') {
      return library.characters[view.characterId]?.accent_color || '#ec4899';
    }
    if (initialCharacterId && library.characters[initialCharacterId]) {
      return library.characters[initialCharacterId].accent_color;
    }
    return '#ec4899';
  }, [view, initialCharacterId, library.characters]);

  const openCharacterPublishedStory = useCallback(
    (characterId: string) => {
      const story = Object.values(library.stories).find(
        (s) => s.character_id === characterId && s.status === 'published'
      );
      if (story) {
        setView({ mode: 'reader', characterId, storyId: story.id });
      } else {
        setView({ mode: 'hub' });
      }
    },
    [library.stories]
  );

  const handleUpdateProgress = useCallback(
    (
      storyId: string,
      updates: {
        lastScene?: number;
        markSceneCompleted?: number;
        scrollPosition?: { sceneNumber: number; percent: number };
      }
    ) => {
      setLibrary((prev) => {
        const next = updateReadingProgressState(prev, userId, storyId, updates);
        const latestProgress = getStoryReadingProgress(next, userId, storyId);
        void syncReadingProgressToFirestore(userId, latestProgress);
        return next;
      });
    },
    [userId]
  );

  return (
    <div className="relative min-h-screen w-full bg-[#07040e] text-ink-bright overflow-x-hidden">
      <NovelParticlesBackdrop accentColor={activeAccentColor} />

      {view.mode === 'hub' && (
        <NovelLibraryHub
          library={library}
          userId={userId}
          userPoints={profile?.totalPoints ?? 0}
          highlightCharacterId={initialCharacterId}
          onOpenStory={(characterId, storyId) =>
            setView({ mode: 'reader', characterId, storyId })
          }
          onOpenRelationships={() => setView({ mode: 'relationships' })}
        />
      )}

      {view.mode === 'reader' &&
        library.characters[view.characterId] &&
        library.stories[view.storyId] && (
          <VisualNovelReader
            library={library}
            character={library.characters[view.characterId]}
            story={library.stories[view.storyId]}
            progress={getStoryReadingProgress(library, userId, view.storyId)}
            onBackToLibrary={() => setView({ mode: 'hub' })}
            onJumpToCharacter={openCharacterPublishedStory}
            onUpdateProgress={(updates) => handleUpdateProgress(view.storyId, updates)}
          />
        )}

      {view.mode === 'relationships' && (
        <RelationshipNetworkView
          library={library}
          onBackToLibrary={() => setView({ mode: 'hub' })}
          onOpenCharacterStory={openCharacterPublishedStory}
        />
      )}
    </div>
  );
};
