export const site = {
  name: 'BiomimX',
  legalName: 'BiomimX® S.r.l.',
  tagline: 'The Beating Organs-on-Chip',
  description:
    'BiomimX develops beating organs-on-chip: 3D human microtissues trained by mechanical stimulation, for drug safety and efficacy testing as a service or in your own lab.',
  vat: 'IT09910070961',
  email: 'info@biomimx.com',
  phone: '(+39) 02 37902246',
  phoneHref: '+390237902246',
  operatingOffice: 'MIND Milano Innovation District, Viale Decumano 41, 20157 Milano (MI), Italy',
  registeredOffice: 'Viale Decumano 41, 20157 Milano (MI), Italy',
  privacyUrl: 'https://www.iubenda.com/privacy-policy/70646402',
  social: [
    { label: 'LinkedIn', url: 'https://it.linkedin.com/company/biomimx' },
    { label: 'YouTube', url: 'https://www.youtube.com/channel/UC14N4yYd2ig1PoIuae55JJA' },
    { label: 'X', url: 'https://twitter.com/biomimx' },
    { label: 'Facebook', url: 'https://it-it.facebook.com/pg/biomimx/about/' },
  ],
  marketplaces: [
    { label: 'Scientist.com', url: 'https://scientist.com/' },
    { label: 'Science Exchange', url: 'https://www.scienceexchange.com/s/' },
  ],
};

export interface NavItem {
  label: string;
  url: string;
  children?: { label: string; url: string }[];
}

export const nav: NavItem[] = [
  {
    label: 'Services',
    url: '/services/',
    children: [
      { label: 'Contract research', url: '/services/' },
      { label: 'Partnerships', url: '/services/partnerships/' },
      { label: 'Custom models', url: '/services/custom-models/' },
    ],
  },
  {
    label: 'Products',
    url: '/products/',
    children: [
      { label: 'uBeat® Platform and uBoX', url: '/products/' },
      { label: 'Manuals and support', url: '/products/support/' },
      { label: 'Request a quote', url: '/request-a-quote/' },
    ],
  },
  {
    label: 'Models',
    url: '/models/',
    children: [
      { label: 'All models and pipeline', url: '/models/' },
      { label: 'uHeart', url: '/models/uheart/' },
      { label: 'uKnee', url: '/models/uknee/' },
      { label: 'uGut', url: '/models/ugut/' },
      { label: 'uScar', url: '/models/uscar/' },
    ],
  },
  {
    label: 'Applications',
    url: '/applications/',
    children: [
      { label: 'All applications', url: '/applications/' },
      { label: 'Safety and toxicology', url: '/applications/safety-toxicology/' },
      { label: 'Efficacy in diseases', url: '/applications/efficacy-in-diseases/' },
      { label: 'Advanced therapies', url: '/applications/advanced-therapies/' },
      { label: 'Microbiome', url: '/applications/microbiome/' },
    ],
  },
  { label: 'Technology', url: '/technology/' },
  {
    label: 'Resources',
    url: '/resources/',
    children: [
      { label: 'Publications', url: '/publications/' },
      { label: 'Posters', url: '/posters/' },
      { label: 'Manuals', url: '/products/support/' },
    ],
  },
  {
    label: 'Company',
    url: '/company/',
    children: [
      { label: 'Our history', url: '/company/' },
      { label: 'Team', url: '/company/team/' },
      { label: 'Partners and clients', url: '/company/partners/' },
      { label: 'Funding', url: '/company/funding/' },
      { label: 'Awards', url: '/company/awards/' },
      { label: 'News', url: '/news/' },
    ],
  },
];

export const footerNav = [
  {
    title: 'Work with us',
    links: [
      { label: 'Services', url: '/services/' },
      { label: 'Products', url: '/products/' },
      { label: 'Applications', url: '/applications/' },
      { label: 'Technology', url: '/technology/' },
      { label: 'Talk to a scientist', url: '/contact/' },
      { label: 'Request a quote', url: '/request-a-quote/' },
    ],
  },
  {
    title: 'Models',
    links: [
      { label: 'uHeart', url: '/models/uheart/' },
      { label: 'uKnee', url: '/models/uknee/' },
      { label: 'uGut', url: '/models/ugut/' },
      { label: 'uScar', url: '/models/uscar/' },
      { label: 'Pipeline', url: '/models/#pipeline' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'Publications', url: '/publications/' },
      { label: 'Posters', url: '/posters/' },
      { label: 'Manuals and support', url: '/products/support/' },
      { label: 'News', url: '/news/' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'Our history', url: '/company/' },
      { label: 'Team', url: '/company/team/' },
      { label: 'Partners and clients', url: '/company/partners/' },
      { label: 'Funding', url: '/company/funding/' },
      { label: 'Awards', url: '/company/awards/' },
    ],
  },
];
