import firstHelloImg from '../assets/images/memory_first_hello_1794843619630.jpg';
import firstAdventureImg from '../assets/images/memory_first_adventure_1794843619907.jpg';
import littleMomentsImg from '../assets/images/memory_little_moments_1794843621124.jpg';
import togetherAlwaysImg from '../assets/images/memory_together_always_1794843620587.jpg';
import favouritePlaceImg from '../assets/images/memory_favourite_place_1794843621664.jpg';
import endlessLaughterImg from '../assets/images/memory_endless_laughter_1794843622354.jpg';
import beautifulPromiseImg from '../assets/images/memory_beautiful_promise_1794843621750.jpg';
import specialDayImg from '../assets/images/memory_special_day_1794843622213.jpg';
import foreverBeginsImg from '../assets/images/memory_forever_begins_1794843622441.jpg';
import toOurForeverImg from '../assets/images/memory_to_our_forever_1794843623937.jpg';

export type MemoryFrameVariant = 'polaroid' | 'gold-frame';
export type MemoryWallSize = 'sm' | 'md' | 'lg';
export type MemoryWallEntrance = 'left' | 'right' | 'top';

export interface MemoryItem {
  id: string;
  number: string;
  image: string;
  title: string;
  caption: string;
  alt: string;
  frameStyle: MemoryFrameVariant;
  wallSize: MemoryWallSize;
  tiltDeg: number;
  entrance: MemoryWallEntrance;
}

/**
 * Editable Journey of Love Memory Collection
 * Replace any `image`, `title`, `caption`, or `alt` below with Jackson & Ancy's real photographs.
 */
export const MEMORIES: MemoryItem[] = [
  {
    id: 'memory-01',
    number: '01',
    image: firstHelloImg,
    title: 'The First Hello',
    caption: 'Where our beautiful story began.',
    alt: 'Jackson and Ancy sharing warm smiles beneath soft sunlit trees during their first meeting',
    frameStyle: 'polaroid',
    wallSize: 'md',
    tiltDeg: -3.2,
    entrance: 'left',
  },
  {
    id: 'memory-02',
    number: '02',
    image: firstAdventureImg,
    title: 'Our First Adventure',
    caption: 'The beginning of countless journeys.',
    alt: 'Jackson and Ancy walking hand in hand along lush Kerala greenery at golden hour',
    frameStyle: 'gold-frame',
    wallSize: 'lg',
    tiltDeg: 2.6,
    entrance: 'right',
  },
  {
    id: 'memory-03',
    number: '03',
    image: littleMomentsImg,
    title: 'Little Moments',
    caption: 'Finding happiness in the simplest things.',
    alt: 'Jackson and Ancy sharing morning tea beside sunlit jasmine blossoms',
    frameStyle: 'polaroid',
    wallSize: 'sm',
    tiltDeg: -2.4,
    entrance: 'top',
  },
  {
    id: 'memory-04',
    number: '04',
    image: togetherAlwaysImg,
    title: 'Together, Always',
    caption: 'Every day became more beautiful.',
    alt: 'Jackson and Ancy standing together beneath glowing golden sunlight in ivory attire',
    frameStyle: 'gold-frame',
    wallSize: 'md',
    tiltDeg: 3.4,
    entrance: 'left',
  },
  {
    id: 'memory-05',
    number: '05',
    image: favouritePlaceImg,
    title: 'Our Favourite Place',
    caption: 'A moment we never wanted to end.',
    alt: 'Jackson and Ancy watching a serene sunset along the Azhikode coastline',
    frameStyle: 'polaroid',
    wallSize: 'lg',
    tiltDeg: -3.8,
    entrance: 'right',
  },
  {
    id: 'memory-06',
    number: '06',
    image: endlessLaughterImg,
    title: 'Endless Laughter',
    caption: 'The memories that make us smile.',
    alt: 'Jackson and Ancy laughing joyfully together surrounded by warm candlelight and botanicals',
    frameStyle: 'gold-frame',
    wallSize: 'sm',
    tiltDeg: 2.2,
    entrance: 'top',
  },
  {
    id: 'memory-07',
    number: '07',
    image: beautifulPromiseImg,
    title: 'A Beautiful Promise',
    caption: 'Two hearts choosing one future.',
    alt: 'Jackson and Ancy holding hands with a delicate ring glinting in golden hour light',
    frameStyle: 'polaroid',
    wallSize: 'md',
    tiltDeg: -2.6,
    entrance: 'left',
  },
  {
    id: 'memory-08',
    number: '08',
    image: specialDayImg,
    title: 'Our Special Day',
    caption: 'A memory close to our hearts.',
    alt: 'Jackson and Ancy dressed in traditional South Indian ivory and gold elegance',
    frameStyle: 'gold-frame',
    wallSize: 'lg',
    tiltDeg: 3.1,
    entrance: 'right',
  },
  {
    id: 'memory-09',
    number: '09',
    image: foreverBeginsImg,
    title: 'Forever Begins',
    caption: 'The beginning of our next chapter.',
    alt: 'Jackson and Ancy strolling beneath a dreamy white jasmine archway at sunset',
    frameStyle: 'polaroid',
    wallSize: 'sm',
    tiltDeg: -3.0,
    entrance: 'top',
  },
  {
    id: 'memory-10',
    number: '10',
    image: toOurForeverImg,
    title: 'To Our Forever',
    caption: 'The best is yet to come.',
    alt: 'Jackson and Ancy embracing gently bathed in champagne-gold evening light',
    frameStyle: 'gold-frame',
    wallSize: 'md',
    tiltDeg: 2.8,
    entrance: 'right',
  },
];

export interface MemorySpread {
  spreadIndex: number;
  left: MemoryItem;
  right: MemoryItem;
}

export const MEMORY_SPREADS: MemorySpread[] = Array.from(
  { length: Math.ceil(MEMORIES.length / 2) },
  (_, index) => ({
    spreadIndex: index,
    left: MEMORIES[index * 2],
    right: MEMORIES[index * 2 + 1] ?? MEMORIES[index * 2],
  })
);
