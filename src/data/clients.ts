import type { ImageMetadata } from 'astro';
import chiesi from '../assets/logos/chiesi.png';
import haleon from '../assets/logos/haleon.png';
import charite from '../assets/logos/charite.png';
import qmul from '../assets/logos/qmul.png';
import kuleuven from '../assets/logos/kuleuven.png';
import synartro from '../assets/logos/synartro.png';
import unige from '../assets/logos/unige.png';
import uniba from '../assets/logos/uniba.png';

// Listed under "Clients" on the current Partners page. Permission to show them on the homepage is still to be confirmed.
export const clients: { name: string; logo: ImageMetadata }[] = [
  { name: 'Chiesi', logo: chiesi },
  { name: 'Haleon', logo: haleon },
  { name: 'Charité – Universitätsmedizin Berlin', logo: charite },
  { name: 'Queen Mary University of London', logo: qmul },
  { name: 'KU Leuven', logo: kuleuven },
  { name: 'Synartro', logo: synartro },
  { name: 'Università di Genova', logo: unige },
  { name: 'Università degli Studi di Bari Aldo Moro', logo: uniba },
];
