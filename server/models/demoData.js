export const demoProducts = [
  {
    id: 'prd-aurora-x1',
    slug: 'aurora-x1-pro-smartphone',
    name: 'Aurora X1 Pro Smartphone',
    brand: 'NovaTech',
    category: 'smartphones',
    price: 89999,
    oldPrice: 99999,
    rating: 4.8,
    reviewCount: 418,
    stock: 19,
    badge: 'Hot Pick',
    trending: true,
    flashSale: true,
    bestSeller: true,
    featured: true,
    deal: true,
    shortDescription: 'Flagship titanium smartphone with cinematic camera stack and all-day endurance.',
    description:
      'Aurora X1 Pro pairs a vivid 6.8-inch AMOLED display with flagship silicon, vapor chamber cooling, and a pro-grade camera system tuned for low-light and 8K capture.',
    delivery: 'Free delivery by tomorrow, 10 AM - 1 PM',
    tags: ['5G', 'AMOLED', 'Fast Charge'],
    visual: {
      palette: ['#0f172a', '#1d4ed8', '#22d3ee'],
      accent: '#e2e8f0'
    },
    specifications: {
      display: '6.8-inch LTPO AMOLED, 1-120Hz',
      processor: 'Nova A18 Bionic',
      memory: '12GB RAM / 256GB Storage',
      battery: '5200mAh, 100W wired, 50W wireless',
      camera: '50MP + 48MP ultrawide + 12MP telephoto'
    },
    reviews: [
      {
        author: 'Ritika M.',
        rating: 5,
        comment: 'Premium in every sense. Camera and battery feel flagship-level.'
      },
      {
        author: 'Aditya S.',
        rating: 4,
        comment: 'Fast, polished, and the display is gorgeous outdoors.'
      }
    ]
  },
  {
    id: 'prd-zenbook-air',
    slug: 'zenbook-air-ultra-laptop',
    name: 'Zenbook Air Ultra Laptop',
    brand: 'Altura',
    category: 'laptops',
    price: 124999,
    oldPrice: 139999,
    rating: 4.7,
    reviewCount: 256,
    stock: 12,
    badge: 'Editor Choice',
    trending: true,
    flashSale: false,
    bestSeller: true,
    featured: true,
    deal: false,
    shortDescription: 'Ultra-light OLED productivity machine with AI-ready performance.',
    description:
      'Zenbook Air Ultra is designed for founders, creators, and power users who want desktop-class speed in a travel-first chassis.',
    delivery: 'Free delivery by Friday',
    tags: ['OLED', 'Creator', 'Ultrabook'],
    visual: {
      palette: ['#1e293b', '#7c3aed', '#f59e0b'],
      accent: '#f8fafc'
    },
    specifications: {
      display: '14-inch 2.8K OLED',
      processor: 'Intel Core Ultra 9',
      memory: '32GB RAM / 1TB SSD',
      battery: '18 hours mixed usage',
      weight: '1.08 kg'
    },
    reviews: [
      {
        author: 'Nisha K.',
        rating: 5,
        comment: 'Looks premium, feels premium, and absolutely flies through edits.'
      }
    ]
  },
  {
    id: 'prd-echo-buds-max',
    slug: 'echo-buds-max-anc',
    name: 'Echo Buds Max ANC',
    brand: 'Pulse',
    category: 'audio',
    price: 14999,
    oldPrice: 18999,
    rating: 4.6,
    reviewCount: 601,
    stock: 44,
    badge: 'Limited',
    trending: true,
    flashSale: true,
    bestSeller: true,
    featured: true,
    deal: true,
    shortDescription: 'Spatial audio earbuds with adaptive ANC and studio-grade tuning.',
    description:
      'Echo Buds Max deliver balanced detail, a secure fit, and low-latency pairing for music, calls, and gaming.',
    delivery: 'Free delivery by tomorrow',
    tags: ['ANC', 'Spatial Audio', 'Bluetooth 5.4'],
    visual: {
      palette: ['#111827', '#ef4444', '#f97316'],
      accent: '#ffffff'
    },
    specifications: {
      audio: '11mm dynamic drivers',
      battery: '42 hours with case',
      noiseControl: 'Adaptive ANC + Transparency',
      resistance: 'IPX5',
      connectivity: 'Dual-device Bluetooth 5.4'
    },
    reviews: [
      {
        author: 'Karan V.',
        rating: 5,
        comment: 'The noise cancellation is far above the price bracket.'
      }
    ]
  },
  {
    id: 'prd-orbit-4k-oled',
    slug: 'orbit-4k-oled-tv',
    name: 'Orbit 4K OLED TV',
    brand: 'Visiona',
    category: 'televisions',
    price: 109999,
    oldPrice: 129999,
    rating: 4.9,
    reviewCount: 144,
    stock: 7,
    badge: 'Cinema',
    trending: false,
    flashSale: false,
    bestSeller: true,
    featured: true,
    deal: false,
    shortDescription: 'Cinematic OLED television with Dolby Vision IQ and premium soundbar pairing.',
    description:
      'Orbit OLED is built for immersive movie nights with deep blacks, strong peak brightness, and an ultra-thin floating design.',
    delivery: 'Scheduled installation available',
    tags: ['OLED', 'Dolby Vision', '120Hz'],
    visual: {
      palette: ['#020617', '#2563eb', '#14b8a6'],
      accent: '#cbd5e1'
    },
    specifications: {
      panel: '65-inch 4K OLED',
      refreshRate: '120Hz',
      smartOS: 'VisionOS Smart Hub',
      audio: '60W Dolby Atmos',
      ports: '4x HDMI 2.1, 2x USB'
    },
    reviews: [
      {
        author: 'Sonia D.',
        rating: 5,
        comment: 'Picture quality is stunning and installation was smooth.'
      }
    ]
  },
  {
    id: 'prd-volt-console',
    slug: 'volt-next-gen-console',
    name: 'Volt Next-Gen Console',
    brand: 'ArcadeX',
    category: 'gaming',
    price: 54999,
    oldPrice: 59999,
    rating: 4.8,
    reviewCount: 382,
    stock: 16,
    badge: 'Gaming',
    trending: true,
    flashSale: true,
    bestSeller: false,
    featured: true,
    deal: true,
    shortDescription: 'Ultra-fast gaming console with ray tracing and quick resume.',
    description:
      'Volt is the living-room gaming powerhouse for smooth 4K gameplay, quick loading, and immersive haptics.',
    delivery: 'Free delivery by tomorrow evening',
    tags: ['Ray Tracing', '4K', '1TB SSD'],
    visual: {
      palette: ['#0b1120', '#10b981', '#84cc16'],
      accent: '#e2e8f0'
    },
    specifications: {
      resolution: 'Up to 4K 120fps',
      storage: '1TB NVMe SSD',
      memory: '16GB GDDR6',
      audio: '3D surround audio',
      bundle: 'Wireless controller included'
    },
    reviews: [
      {
        author: 'Harsh P.',
        rating: 5,
        comment: 'Quick resume is a game changer. Performance feels seriously next gen.'
      }
    ]
  },
  {
    id: 'prd-lumen-watch',
    slug: 'lumen-watch-elite',
    name: 'Lumen Watch Elite',
    brand: 'Chrona',
    category: 'wearables',
    price: 24999,
    oldPrice: 29999,
    rating: 4.5,
    reviewCount: 212,
    stock: 32,
    badge: 'Fitness',
    trending: false,
    flashSale: false,
    bestSeller: true,
    featured: false,
    deal: false,
    shortDescription: 'Titanium smartwatch with ECG, training readiness, and premium straps.',
    description:
      'Lumen Watch Elite blends wellness tracking with elevated materials, accurate GPS, and week-long battery life.',
    delivery: 'Free delivery in 2 days',
    tags: ['ECG', 'GPS', 'AMOLED'],
    visual: {
      palette: ['#111827', '#06b6d4', '#f8fafc'],
      accent: '#f8fafc'
    },
    specifications: {
      display: '1.9-inch AMOLED',
      battery: 'Up to 8 days',
      sensors: 'ECG, SpO2, heart rate, skin temp',
      build: 'Titanium case, sapphire glass',
      gps: 'Dual-band GPS'
    },
    reviews: [
      {
        author: 'Ishita R.',
        rating: 4,
        comment: 'Premium build and the fitness metrics feel very reliable.'
      }
    ]
  },
  {
    id: 'prd-hyperdock',
    slug: 'hyperdock-12-in-1-hub',
    name: 'HyperDock 12-in-1 Hub',
    brand: 'Dockly',
    category: 'accessories',
    price: 8999,
    oldPrice: 11999,
    rating: 4.4,
    reviewCount: 189,
    stock: 51,
    badge: 'Desk Setup',
    trending: false,
    flashSale: true,
    bestSeller: false,
    featured: false,
    deal: true,
    shortDescription: 'Aluminum workstation hub with 8K output, card reader, and 100W pass-through.',
    description:
      'HyperDock turns a thin laptop into a fully connected command center for creators and remote teams.',
    delivery: 'Free delivery by tomorrow',
    tags: ['USB-C', '8K', 'Workstation'],
    visual: {
      palette: ['#0f172a', '#475569', '#fbbf24'],
      accent: '#f8fafc'
    },
    specifications: {
      ports: '12 total including HDMI, Ethernet, SD, USB-A, USB-C',
      charging: '100W PD pass-through',
      display: 'Up to 8K 30Hz',
      build: 'CNC aluminum'
    },
    reviews: [
      {
        author: 'Rohit G.',
        rating: 4,
        comment: 'Makes a neat single-cable desk setup and feels sturdy.'
      }
    ]
  },
  {
    id: 'prd-airblade-fan',
    slug: 'airblade-smart-fan',
    name: 'AirBlade Smart Fan',
    brand: 'Breezee',
    category: 'home-appliances',
    price: 17999,
    oldPrice: 21999,
    rating: 4.3,
    reviewCount: 127,
    stock: 24,
    badge: 'Smart Home',
    trending: false,
    flashSale: false,
    bestSeller: false,
    featured: false,
    deal: false,
    shortDescription: 'App-controlled bladeless fan with silent night mode and air quality insights.',
    description:
      'AirBlade brings premium climate control into bedrooms and workspaces with whisper-quiet comfort.',
    delivery: 'Free delivery in 3 days',
    tags: ['Smart Home', 'Bladeless', 'Quiet'],
    visual: {
      palette: ['#e0f2fe', '#0284c7', '#0f172a'],
      accent: '#0f172a'
    },
    specifications: {
      control: 'App, remote, and touch controls',
      airflow: '10 speed levels',
      sound: 'As low as 28dB',
      mode: 'Sleep, Auto, Turbo'
    },
    reviews: [
      {
        author: 'Manvi A.',
        rating: 4,
        comment: 'Looks expensive and is far quieter than my old tower fan.'
      }
    ]
  },
  {
    id: 'prd-cam-360',
    slug: 'cam-360-security-kit',
    name: 'Cam 360 Security Kit',
    brand: 'Securely',
    category: 'smart-home',
    price: 21999,
    oldPrice: 25999,
    rating: 4.6,
    reviewCount: 88,
    stock: 20,
    badge: 'Security',
    trending: true,
    flashSale: false,
    bestSeller: false,
    featured: true,
    deal: true,
    shortDescription: '4-camera AI security kit with color night vision and instant phone alerts.',
    description:
      'Cam 360 keeps homes covered indoors and outdoors with encrypted recording and smart alerts.',
    delivery: 'Free delivery by Friday',
    tags: ['AI Detection', 'Night Vision', 'Cloud Backup'],
    visual: {
      palette: ['#111827', '#0ea5e9', '#38bdf8'],
      accent: '#f8fafc'
    },
    specifications: {
      cameras: '4x weather-sealed 2K cameras',
      alerts: 'Person, package, and motion detection',
      storage: 'Cloud or local NVR support',
      audio: 'Two-way talk'
    },
    reviews: [
      {
        author: 'Tanya L.',
        rating: 5,
        comment: 'Setup was easy and the mobile alerts are genuinely useful.'
      }
    ]
  },
  {
    id: 'prd-mech-keyboard',
    slug: 'mech-pro-rgb-keyboard',
    name: 'Mech Pro RGB Keyboard',
    brand: 'TypeForge',
    category: 'accessories',
    price: 12999,
    oldPrice: 15999,
    rating: 4.7,
    reviewCount: 331,
    stock: 39,
    badge: 'Creator Gear',
    trending: true,
    flashSale: true,
    bestSeller: true,
    featured: false,
    deal: true,
    shortDescription: 'Hot-swappable mechanical keyboard with gasket mount and premium acoustics.',
    description:
      'Mech Pro is tuned for clean sound, satisfying feel, and long creative sessions across Mac and Windows.',
    delivery: 'Free delivery by tomorrow',
    tags: ['Mechanical', 'Wireless', 'RGB'],
    visual: {
      palette: ['#0f172a', '#8b5cf6', '#ec4899'],
      accent: '#f8fafc'
    },
    specifications: {
      switches: 'Pre-lubed linear switches',
      connectivity: '2.4GHz, Bluetooth, USB-C',
      battery: '5000mAh',
      layout: '75% compact'
    },
    reviews: [
      {
        author: 'Dev B.',
        rating: 5,
        comment: 'Feels custom-keyboard level right out of the box.'
      }
    ]
  },
  {
    id: 'prd-beam-speaker',
    slug: 'beam-room-speaker',
    name: 'Beam Room Speaker',
    brand: 'Pulse',
    category: 'audio',
    price: 19999,
    oldPrice: 23999,
    rating: 4.4,
    reviewCount: 172,
    stock: 28,
    badge: 'Room Audio',
    trending: false,
    flashSale: false,
    bestSeller: false,
    featured: true,
    deal: false,
    shortDescription: 'Smart room speaker with rich bass, voice assistant, and multi-room audio.',
    description:
      'Beam Room Speaker is built for elegant living spaces with warm acoustics and clean industrial design.',
    delivery: 'Free delivery in 2 days',
    tags: ['Wi-Fi', 'Voice Assistant', 'Multi-room'],
    visual: {
      palette: ['#1f2937', '#f59e0b', '#fde68a'],
      accent: '#f8fafc'
    },
    specifications: {
      drivers: 'Dual tweeters + 4-inch woofer',
      connectivity: 'Wi-Fi, Bluetooth, AirPlay',
      assistants: 'Alexa and Google Assistant ready'
    },
    reviews: [
      {
        author: 'Aarav T.',
        rating: 4,
        comment: 'Looks like decor, sounds much bigger than it is.'
      }
    ]
  },
  {
    id: 'prd-drone-lite',
    slug: 'drone-lite-4k',
    name: 'Drone Lite 4K',
    brand: 'Skylark',
    category: 'cameras',
    price: 68999,
    oldPrice: 75999,
    rating: 4.5,
    reviewCount: 69,
    stock: 10,
    badge: 'Aerial',
    trending: true,
    flashSale: false,
    bestSeller: false,
    featured: true,
    deal: true,
    shortDescription: 'Compact cinematic drone with obstacle sensing and stabilized 4K footage.',
    description:
      'Drone Lite 4K balances portability with creator-friendly flight controls and sharp aerial capture.',
    delivery: 'Free delivery in 4 days',
    tags: ['4K', 'Creator', 'Stabilized'],
    visual: {
      palette: ['#111827', '#9ca3af', '#38bdf8'],
      accent: '#f8fafc'
    },
    specifications: {
      flightTime: '34 minutes',
      camera: '1-inch sensor, 4K 60fps',
      range: '10km HD transmission',
      safety: 'Forward and downward obstacle sensing'
    },
    reviews: [
      {
        author: 'Sameer N.',
        rating: 5,
        comment: 'Easy to carry and the footage is crisp even in windy conditions.'
      }
    ]
  }
];

export const demoUsers = [
  {
    id: 'usr-admin-electromart',
    full_name: 'ElectroMart Admin',
    email: 'admin@electromart.dev',
    password: 'Admin@123',
    role: 'admin',
    phone: '+91 99999 88888',
    address: '22 Skyline Plaza, Bengaluru'
  }
];
