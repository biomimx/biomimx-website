import type { ImageMetadata } from 'astro';
import { LIVE } from '../lib/site';
import uheartCover from '../assets/models/uheart-cover.jpg';
import ukneeCover from '../assets/models/uknee-cover.jpg';
import ugutCover from '../assets/models/ugut-cover.jpg';
import uscarCover from '../assets/models/uscar-cover.jpg';
import uheartSymbol from '../assets/models/uheart-symbol.png';
import ukneeSymbol from '../assets/models/uknee-symbol.png';
import ugutSymbol from '../assets/models/ugut-symbol.png';
import uscarSymbol from '../assets/models/uscar-symbol.png';

export interface Model {
  id: string;
  name: string;
  organ: string;
  platform: string;
  description: string;
  proof: string;
  url: string;
  cover: ImageMetadata;
  coverAlt: string;
  symbol: ImageMetadata;
}

export const models: Model[] = [
  {
    id: 'uheart',
    name: 'uHeart',
    organ: 'Heart-on-chip',
    platform: 'uBeat® Stretch',
    description: 'A functional beating human heart-on-a-chip with real-time recording of electrical activity.',
    proof: '91.6% accuracy on 12 CiPA reference drugs',
    url: '/models/uheart/',
    cover: uheartCover,
    coverAlt: 'Fluorescence image of a 3D human cardiac microtissue between rows of pillars',
    symbol: uheartSymbol,
  },
  {
    id: 'uknee',
    name: 'uKnee',
    organ: 'Cartilage-on-chip',
    platform: 'uBeat® Compress',
    description: 'The first in vitro miniaturized models of human healthy and osteoarthritic cartilage-on-chip.',
    proof: 'Published in Nature Biomedical Engineering, 2019',
    url: `${LIVE}/uknee/`,
    cover: ukneeCover,
    coverAlt: 'Fluorescence image of human cartilage microtissue',
    symbol: ukneeSymbol,
  },
  {
    id: 'ugut',
    name: 'uGut',
    organ: 'Gut-on-chip',
    platform: 'uBeat® Stretch',
    description: 'A human model of the gastrointestinal tract, with intestinal epithelium and endothelium.',
    proof: 'Published in Nature Biomedical Engineering, 2025',
    url: `${LIVE}/ugut/`,
    cover: ugutCover,
    coverAlt: 'Fluorescence image of intestinal tissue in three culture chambers',
    symbol: ugutSymbol,
  },
  {
    id: 'uscar',
    name: 'uScar',
    organ: 'Cardiac fibrosis-on-chip',
    platform: 'uBeat® Stretch',
    description: 'A miniaturized human model recapitulating the key traits of cardiac fibrosis.',
    proof: 'Published in Advanced Healthcare Materials, 2023',
    url: `${LIVE}/uscar/`,
    cover: uscarCover,
    coverAlt: 'Fluorescence image of fibrotic cardiac microtissues',
    symbol: uscarSymbol,
  },
];
