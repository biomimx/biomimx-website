export const LIVE = 'https://www.biomimx.com';

export const site = {
  name: 'BiomimX',
  legalName: 'BiomimX® S.r.l.',
  tagline: 'The Beating Organs-on-Chip',
  description:
    'BiomimX develops beating organs-on-chip: 3D human microtissues trained by mechanical stimulation, for drug safety and efficacy testing as a service or in your lab with the uBeat platform.',
  vat: 'IT09910070961',
  email: 'info@biomimx.com',
  phone: '(+39) 02 37902246',
  phoneHref: '+390237902246',
  operatingOffice: 'MIND Milano Innovation District, Viale Decumano 41, 20157 Milano (MI), Italy',
  registeredOffice: 'Viale Decumano 41, 20157 Milano (MI), Italy',
  privacyUrl: 'https://www.iubenda.com/privacy-policy/70646402',
  cookieUrl: 'https://www.iubenda.com/privacy-policy/70646402/cookie-policy',
  social: [
    { label: 'LinkedIn', url: 'https://it.linkedin.com/company/biomimx' },
    { label: 'YouTube', url: 'https://www.youtube.com/channel/UC14N4yYd2ig1PoIuae55JJA' },
    { label: 'X', url: 'https://twitter.com/biomimx' },
    { label: 'Facebook', url: 'https://it-it.facebook.com/pg/biomimx/about/' },
  ],
};

/** Pages that are not rebuilt in this trial point to the current site. */
export const nav = [
  { label: 'Services', url: `${LIVE}/profile/` },
  { label: 'Products', url: `${LIVE}/products/` },
  { label: 'Models', url: '/models/' },
  { label: 'Technology', url: `${LIVE}/technology/` },
  { label: 'Publications', url: '/publications/' },
  { label: 'News', url: '/news/' },
];

export const footerNav = [
  {
    title: 'Work with us',
    links: [
      { label: 'Services', url: `${LIVE}/profile/` },
      { label: 'Products', url: `${LIVE}/products/` },
      { label: 'Technology', url: `${LIVE}/technology/` },
      { label: 'Talk to a scientist', url: '/contact/' },
    ],
  },
  {
    title: 'Models',
    links: [
      { label: 'uHeart', url: '/models/uheart/' },
      { label: 'uKnee', url: `${LIVE}/uknee/` },
      { label: 'uGut', url: `${LIVE}/ugut/` },
      { label: 'uScar', url: `${LIVE}/uscar/` },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'Publications', url: '/publications/' },
      { label: 'Posters', url: `${LIVE}/posters/` },
      { label: 'News', url: '/news/' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'Our history', url: `${LIVE}/our-history/` },
      { label: 'Team', url: `${LIVE}/team/` },
      { label: 'Partners and supporters', url: `${LIVE}/partners-and-supporters/` },
      { label: 'Awards', url: `${LIVE}/awards/` },
    ],
  },
];
