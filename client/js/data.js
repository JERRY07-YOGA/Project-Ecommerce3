export const heroSlides = [
  {
    eyebrow: 'New Season Launch',
    title: 'Flagship Tech, Curated Like A Premium Department Store',
    copy:
      'Explore designer-grade electronics, launch-week exclusives, and elevated shopping flows with fast delivery and verified product curation.',
    ctaLabel: 'Shop Premium Picks',
    ctaHref: '/pages/shop.html?sort=rating',
    secondaryLabel: 'View Deals',
    secondaryHref: '/pages/deals.html',
    palette: ['#0f172a', '#2563eb', '#14b8a6'],
    stats: [
      { value: '2H', label: 'Quick dispatch' },
      { value: '4.9', label: 'Average rating' },
      { value: '120+', label: 'Premium brands' }
    ]
  },
  {
    eyebrow: 'Creator Desk Setup',
    title: 'Laptops, Audio, Accessories, And Workstation Gear',
    copy:
      'Build your ideal creator setup with OLED laptops, calibrated audio, and productivity accessories designed for serious output.',
    ctaLabel: 'Build My Desk',
    ctaHref: '/pages/category.html?slug=laptops',
    secondaryLabel: 'Audio Collection',
    secondaryHref: '/pages/category.html?slug=audio',
    palette: ['#111827', '#7c3aed', '#f59e0b'],
    stats: [
      { value: '14', label: 'Top collections' },
      { value: '0%', label: 'No-cost EMI' },
      { value: '365', label: 'Expert support' }
    ]
  },
  {
    eyebrow: 'Smart Living',
    title: 'Upgrade The Home With Connected Comfort And Security',
    copy:
      'From immersive TVs to AI cameras and smart appliances, bring flagship-grade hardware into every room with a cohesive buying experience.',
    ctaLabel: 'Discover Smart Home',
    ctaHref: '/pages/category.html?slug=smart-home',
    secondaryLabel: 'About ElectroMart',
    secondaryHref: '/pages/about.html',
    palette: ['#051923', '#0ea5e9', '#f97316'],
    stats: [
      { value: '24/7', label: 'Customer care' },
      { value: '48H', label: 'Fast replacement' },
      { value: '100%', label: 'Secure checkout' }
    ]
  }
];

export const categoryMeta = {
  smartphones: {
    icon: 'ri-smartphone-line',
    description: 'Flagship cameras, fast charging, and premium display experiences.'
  },
  laptops: {
    icon: 'ri-macbook-line',
    description: 'Creator laptops, ultra-books, and high-performance work machines.'
  },
  audio: {
    icon: 'ri-headphone-line',
    description: 'Wireless audio, ANC gear, and room-filling smart sound.'
  },
  gaming: {
    icon: 'ri-gamepad-line',
    description: 'Consoles, immersive accessories, and low-latency setups.'
  },
  wearables: {
    icon: 'ri-watch-line',
    description: 'Smart fitness, premium watch bodies, and connected wellness.'
  },
  accessories: {
    icon: 'ri-keyboard-line',
    description: 'Desk upgrades, docking, typing gear, and essentials.'
  },
  televisions: {
    icon: 'ri-tv-2-line',
    description: 'Large-format home entertainment with OLED and high refresh panels.'
  },
  'smart-home': {
    icon: 'ri-home-gear-line',
    description: 'Sensors, cameras, and seamless connected home control.'
  },
  'home-appliances': {
    icon: 'ri-windy-line',
    description: 'Design-forward appliances built for modern living spaces.'
  },
  cameras: {
    icon: 'ri-camera-lens-line',
    description: 'Portable creator tools, stabilized capture, and aerial imaging.'
  }
};

export const supportHighlights = [
  {
    icon: 'ri-truck-line',
    title: 'Express Delivery',
    copy: 'Priority shipping on premium launches with transparent tracking.'
  },
  {
    icon: 'ri-shield-check-line',
    title: 'Verified Products',
    copy: 'Every listing is quality-checked with authentic brand-backed inventory.'
  },
  {
    icon: 'ri-refresh-line',
    title: 'Easy Returns',
    copy: 'Simple replacements and carefully handled refund support when you need it.'
  }
];

export const featuredBrands = ['NovaTech', 'Altura', 'Pulse', 'Visiona', 'ArcadeX', 'Chrona'];

export const aboutValues = [
  {
    icon: 'ri-vip-crown-2-line',
    title: 'Premium Curation',
    copy: 'We focus on design-forward hardware and trusted performance tiers.'
  },
  {
    icon: 'ri-flashlight-line',
    title: 'Fast Experiences',
    copy: 'From instant search to frictionless checkout, every interaction is tuned for speed.'
  },
  {
    icon: 'ri-team-line',
    title: 'Human Support',
    copy: 'Customers get real help from a team that understands electronics and purchase decisions.'
  }
];

export const faqItems = [
  {
    question: 'Does ElectroMart support cash on delivery?',
    answer:
      'The checkout flow is optimized for secure digital payments and EMI options. Demo mode also supports a COD selection for storefront walkthroughs.'
  },
  {
    question: 'Will my cart and wishlist stay after refresh?',
    answer:
      'Yes. ElectroMart keeps cart and wishlist state in localStorage and syncs to the backend when you are signed in.'
  },
  {
    question: 'How do admin tools work?',
    answer:
      'Admin users can manage products and order status from the profile page. In demo mode, use the seeded admin account.'
  },
  {
    question: 'Can I connect this to my own Supabase project?',
    answer:
      'Yes. Add your project keys to the server `.env`, run the included schema SQL, and the API will switch from demo mode to Supabase-backed persistence.'
  }
];

export const contactHighlights = [
  { icon: 'ri-customer-service-2-line', label: 'Support Line', value: '+91 1800 900 2400' },
  { icon: 'ri-mail-send-line', label: 'Email', value: 'support@electromart.dev' },
  { icon: 'ri-map-pin-line', label: 'Studio', value: 'Bengaluru, India' }
];
