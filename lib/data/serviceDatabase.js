/**
 * Known Services Database
 * Contains metadata for popular subscription services including:
 * - name: Display name
 * - icon: SimpleIcons identifier
 * - category: Default category
 * - color: Brand color
 * - domain: Primary domain for logo fetching
 * - keywords: Search keywords
 */

export const knownServices = {
  // Entertainment & Streaming
  'netflix': {
    name: 'Netflix',
    icon: 'netflix',
    category: 'Entertainment',
    color: '#E50914',
    domain: 'netflix.com',
    keywords: ['streaming', 'movies', 'tv shows', 'video']
  },
  'disney+': {
    name: 'Disney+',
    icon: 'disneyplus',
    category: 'Entertainment',
    color: '#113CCF',
    domain: 'disneyplus.com',
    keywords: ['streaming', 'disney', 'marvel', 'star wars']
  },
  'hulu': {
    name: 'Hulu',
    icon: 'hulu',
    category: 'Entertainment',
    color: '#1CE783',
    domain: 'hulu.com',
    keywords: ['streaming', 'tv', 'movies']
  },
  'hbo max': {
    name: 'HBO Max',
    icon: 'hbo',
    category: 'Entertainment',
    color: '#B800CC',
    domain: 'max.com',
    keywords: ['streaming', 'hbo', 'movies', 'series']
  },
  'amazon prime': {
    name: 'Amazon Prime',
    icon: 'amazon',
    category: 'Entertainment',
    color: '#FF9900',
    domain: 'amazon.com',
    keywords: ['streaming', 'shopping', 'delivery', 'prime video']
  },
  'prime video': {
    name: 'Prime Video',
    icon: 'primevideo',
    category: 'Entertainment',
    color: '#00A8E1',
    domain: 'primevideo.com',
    keywords: ['streaming', 'amazon', 'movies', 'tv']
  },
  'apple tv+': {
    name: 'Apple TV+',
    icon: 'appletv',
    category: 'Entertainment',
    color: '#000000',
    domain: 'tv.apple.com',
    keywords: ['streaming', 'apple', 'originals']
  },
  'peacock': {
    name: 'Peacock',
    icon: 'peacock',
    category: 'Entertainment',
    color: '#000000',
    domain: 'peacocktv.com',
    keywords: ['streaming', 'nbc', 'universal']
  },
  'paramount+': {
    name: 'Paramount+',
    icon: 'paramount',
    category: 'Entertainment',
    color: '#0064FF',
    domain: 'paramountplus.com',
    keywords: ['streaming', 'cbs', 'movies']
  },
  'crunchyroll': {
    name: 'Crunchyroll',
    icon: 'crunchyroll',
    category: 'Entertainment',
    color: '#F47521',
    domain: 'crunchyroll.com',
    keywords: ['anime', 'streaming', 'manga']
  },
  'funimation': {
    name: 'Funimation',
    icon: 'funimation',
    category: 'Entertainment',
    color: '#5B0BB5',
    domain: 'funimation.com',
    keywords: ['anime', 'streaming', 'dubbed']
  },
  'youtube premium': {
    name: 'YouTube Premium',
    icon: 'youtube',
    category: 'Entertainment',
    color: '#FF0000',
    domain: 'youtube.com',
    keywords: ['video', 'music', 'ad-free', 'streaming']
  },
  'twitch': {
    name: 'Twitch',
    icon: 'twitch',
    category: 'Entertainment',
    color: '#9146FF',
    domain: 'twitch.tv',
    keywords: ['streaming', 'gaming', 'live']
  },

  // Music & Audio
  'spotify': {
    name: 'Spotify',
    icon: 'spotify',
    category: 'Music',
    color: '#1DB954',
    domain: 'spotify.com',
    keywords: ['music', 'streaming', 'podcasts', 'audio']
  },
  'apple music': {
    name: 'Apple Music',
    icon: 'applemusic',
    category: 'Music',
    color: '#FA243C',
    domain: 'music.apple.com',
    keywords: ['music', 'streaming', 'apple', 'audio']
  },
  'amazon music': {
    name: 'Amazon Music',
    icon: 'amazonmusic',
    category: 'Music',
    color: '#FF9900',
    domain: 'music.amazon.com',
    keywords: ['music', 'streaming', 'amazon']
  },
  'tidal': {
    name: 'Tidal',
    icon: 'tidal',
    category: 'Music',
    color: '#000000',
    domain: 'tidal.com',
    keywords: ['music', 'hifi', 'streaming', 'lossless']
  },
  'deezer': {
    name: 'Deezer',
    icon: 'deezer',
    category: 'Music',
    color: '#FEAA2D',
    domain: 'deezer.com',
    keywords: ['music', 'streaming', 'audio']
  },
  'soundcloud': {
    name: 'SoundCloud',
    icon: 'soundcloud',
    category: 'Music',
    color: '#FF5500',
    domain: 'soundcloud.com',
    keywords: ['music', 'streaming', 'indie', 'artists']
  },
  'pandora': {
    name: 'Pandora',
    icon: 'pandora',
    category: 'Music',
    color: '#005483',
    domain: 'pandora.com',
    keywords: ['music', 'radio', 'streaming']
  },
  'audible': {
    name: 'Audible',
    icon: 'audible',
    category: 'Music',
    color: '#F8991C',
    domain: 'audible.com',
    keywords: ['audiobooks', 'books', 'amazon', 'listening']
  },

  // Productivity
  'notion': {
    name: 'Notion',
    icon: 'notion',
    category: 'Productivity',
    color: '#000000',
    domain: 'notion.so',
    keywords: ['notes', 'workspace', 'wiki', 'docs', 'collaboration']
  },
  'evernote': {
    name: 'Evernote',
    icon: 'evernote',
    category: 'Productivity',
    color: '#00A82D',
    domain: 'evernote.com',
    keywords: ['notes', 'organization', 'productivity']
  },
  'todoist': {
    name: 'Todoist',
    icon: 'todoist',
    category: 'Productivity',
    color: '#E44332',
    domain: 'todoist.com',
    keywords: ['tasks', 'todo', 'productivity', 'organization']
  },
  'trello': {
    name: 'Trello',
    icon: 'trello',
    category: 'Productivity',
    color: '#0052CC',
    domain: 'trello.com',
    keywords: ['kanban', 'boards', 'tasks', 'project management']
  },
  'asana': {
    name: 'Asana',
    icon: 'asana',
    category: 'Productivity',
    color: '#F06A6A',
    domain: 'asana.com',
    keywords: ['project management', 'tasks', 'team', 'work']
  },
  'monday.com': {
    name: 'Monday.com',
    icon: 'monday',
    category: 'Productivity',
    color: '#FF3D57',
    domain: 'monday.com',
    keywords: ['project management', 'work', 'team', 'collaboration']
  },
  'clickup': {
    name: 'ClickUp',
    icon: 'clickup',
    category: 'Productivity',
    color: '#7B68EE',
    domain: 'clickup.com',
    keywords: ['project management', 'tasks', 'productivity']
  },
  'airtable': {
    name: 'Airtable',
    icon: 'airtable',
    category: 'Productivity',
    color: '#18BFFF',
    domain: 'airtable.com',
    keywords: ['database', 'spreadsheet', 'collaboration']
  },
  'basecamp': {
    name: 'Basecamp',
    icon: 'basecamp',
    category: 'Productivity',
    color: '#1D2D35',
    domain: 'basecamp.com',
    keywords: ['project management', 'team', 'collaboration']
  },
  'microsoft 365': {
    name: 'Microsoft 365',
    icon: 'microsoft',
    category: 'Productivity',
    color: '#0078D4',
    domain: 'microsoft.com',
    keywords: ['office', 'word', 'excel', 'powerpoint', 'outlook']
  },
  'office 365': {
    name: 'Office 365',
    icon: 'microsoftoffice',
    category: 'Productivity',
    color: '#D83B01',
    domain: 'office.com',
    keywords: ['office', 'word', 'excel', 'microsoft']
  },
  'google workspace': {
    name: 'Google Workspace',
    icon: 'google',
    category: 'Productivity',
    color: '#4285F4',
    domain: 'workspace.google.com',
    keywords: ['gmail', 'docs', 'drive', 'sheets', 'google']
  },
  'grammarly': {
    name: 'Grammarly',
    icon: 'grammarly',
    category: 'Productivity',
    color: '#15C39A',
    domain: 'grammarly.com',
    keywords: ['writing', 'grammar', 'spelling', 'proofreading']
  },
  '1password': {
    name: '1Password',
    icon: '1password',
    category: 'Productivity',
    color: '#0094F5',
    domain: '1password.com',
    keywords: ['password', 'security', 'vault', 'manager']
  },
  'lastpass': {
    name: 'LastPass',
    icon: 'lastpass',
    category: 'Productivity',
    color: '#D32D27',
    domain: 'lastpass.com',
    keywords: ['password', 'security', 'vault', 'manager']
  },
  'bitwarden': {
    name: 'Bitwarden',
    icon: 'bitwarden',
    category: 'Productivity',
    color: '#175DDC',
    domain: 'bitwarden.com',
    keywords: ['password', 'security', 'vault', 'open source']
  },
  'dashlane': {
    name: 'Dashlane',
    icon: 'dashlane',
    category: 'Productivity',
    color: '#0E353D',
    domain: 'dashlane.com',
    keywords: ['password', 'security', 'vault', 'manager']
  },

  // Development
  'github': {
    name: 'GitHub',
    icon: 'github',
    category: 'Development',
    color: '#181717',
    domain: 'github.com',
    keywords: ['code', 'repository', 'git', 'open source', 'version control']
  },
  'gitlab': {
    name: 'GitLab',
    icon: 'gitlab',
    category: 'Development',
    color: '#FC6D26',
    domain: 'gitlab.com',
    keywords: ['code', 'repository', 'git', 'devops', 'ci/cd']
  },
  'bitbucket': {
    name: 'Bitbucket',
    icon: 'bitbucket',
    category: 'Development',
    color: '#0052CC',
    domain: 'bitbucket.org',
    keywords: ['code', 'repository', 'git', 'atlassian']
  },
  'jetbrains': {
    name: 'JetBrains',
    icon: 'jetbrains',
    category: 'Development',
    color: '#000000',
    domain: 'jetbrains.com',
    keywords: ['ide', 'intellij', 'webstorm', 'pycharm', 'coding']
  },
  'visual studio': {
    name: 'Visual Studio',
    icon: 'visualstudio',
    category: 'Development',
    color: '#5C2D91',
    domain: 'visualstudio.com',
    keywords: ['ide', 'microsoft', 'coding', 'development']
  },
  'heroku': {
    name: 'Heroku',
    icon: 'heroku',
    category: 'Development',
    color: '#430098',
    domain: 'heroku.com',
    keywords: ['hosting', 'cloud', 'deployment', 'paas']
  },
  'vercel': {
    name: 'Vercel',
    icon: 'vercel',
    category: 'Development',
    color: '#000000',
    domain: 'vercel.com',
    keywords: ['hosting', 'deployment', 'nextjs', 'frontend']
  },
  'netlify': {
    name: 'Netlify',
    icon: 'netlify',
    category: 'Development',
    color: '#00C7B7',
    domain: 'netlify.com',
    keywords: ['hosting', 'deployment', 'jamstack', 'frontend']
  },
  'aws': {
    name: 'AWS',
    icon: 'amazonaws',
    category: 'Development',
    color: '#232F3E',
    domain: 'aws.amazon.com',
    keywords: ['cloud', 'amazon', 'hosting', 'infrastructure']
  },
  'digitalocean': {
    name: 'DigitalOcean',
    icon: 'digitalocean',
    category: 'Development',
    color: '#0080FF',
    domain: 'digitalocean.com',
    keywords: ['cloud', 'hosting', 'vps', 'infrastructure']
  },
  'mongodb': {
    name: 'MongoDB Atlas',
    icon: 'mongodb',
    category: 'Development',
    color: '#47A248',
    domain: 'mongodb.com',
    keywords: ['database', 'nosql', 'cloud', 'atlas']
  },
  'firebase': {
    name: 'Firebase',
    icon: 'firebase',
    category: 'Development',
    color: '#FFCA28',
    domain: 'firebase.google.com',
    keywords: ['backend', 'database', 'google', 'hosting']
  },
  'supabase': {
    name: 'Supabase',
    icon: 'supabase',
    category: 'Development',
    color: '#3ECF8E',
    domain: 'supabase.com',
    keywords: ['backend', 'database', 'postgres', 'firebase alternative']
  },
  'cloudflare': {
    name: 'Cloudflare',
    icon: 'cloudflare',
    category: 'Development',
    color: '#F38020',
    domain: 'cloudflare.com',
    keywords: ['cdn', 'security', 'dns', 'hosting']
  },
  'docker': {
    name: 'Docker',
    icon: 'docker',
    category: 'Development',
    color: '#2496ED',
    domain: 'docker.com',
    keywords: ['containers', 'devops', 'virtualization']
  },
  'npm': {
    name: 'npm',
    icon: 'npm',
    category: 'Development',
    color: '#CB3837',
    domain: 'npmjs.com',
    keywords: ['packages', 'javascript', 'node', 'registry']
  },
  'openai': {
    name: 'OpenAI',
    icon: 'openai',
    category: 'Development',
    color: '#412991',
    domain: 'openai.com',
    keywords: ['ai', 'gpt', 'chatgpt', 'api', 'machine learning']
  },
  'anthropic': {
    name: 'Anthropic',
    icon: 'anthropic',
    category: 'Development',
    color: '#191919',
    domain: 'anthropic.com',
    keywords: ['ai', 'claude', 'api', 'machine learning']
  },

  // Design
  'adobe creative cloud': {
    name: 'Adobe Creative Cloud',
    icon: 'adobe',
    category: 'Design',
    color: '#FF0000',
    domain: 'adobe.com',
    keywords: ['photoshop', 'illustrator', 'design', 'creative']
  },
  'figma': {
    name: 'Figma',
    icon: 'figma',
    category: 'Design',
    color: '#F24E1E',
    domain: 'figma.com',
    keywords: ['design', 'ui', 'ux', 'prototyping', 'collaboration']
  },
  'sketch': {
    name: 'Sketch',
    icon: 'sketch',
    category: 'Design',
    color: '#F7B500',
    domain: 'sketch.com',
    keywords: ['design', 'ui', 'ux', 'mac', 'vector']
  },
  'canva': {
    name: 'Canva',
    icon: 'canva',
    category: 'Design',
    color: '#00C4CC',
    domain: 'canva.com',
    keywords: ['design', 'graphics', 'templates', 'social media']
  },
  'invision': {
    name: 'InVision',
    icon: 'invision',
    category: 'Design',
    color: '#FF3366',
    domain: 'invisionapp.com',
    keywords: ['prototyping', 'design', 'collaboration', 'ui']
  },
  'framer': {
    name: 'Framer',
    icon: 'framer',
    category: 'Design',
    color: '#0055FF',
    domain: 'framer.com',
    keywords: ['prototyping', 'design', 'animation', 'web']
  },
  'webflow': {
    name: 'Webflow',
    icon: 'webflow',
    category: 'Design',
    color: '#4353FF',
    domain: 'webflow.com',
    keywords: ['web design', 'no-code', 'cms', 'hosting']
  },
  'miro': {
    name: 'Miro',
    icon: 'miro',
    category: 'Design',
    color: '#FFD02F',
    domain: 'miro.com',
    keywords: ['whiteboard', 'collaboration', 'brainstorming', 'diagrams']
  },
  'procreate': {
    name: 'Procreate',
    icon: 'procreate',
    category: 'Design',
    color: '#000000',
    domain: 'procreate.com',
    keywords: ['illustration', 'drawing', 'ipad', 'art']
  },
  'affinity': {
    name: 'Affinity',
    icon: 'affinity',
    category: 'Design',
    color: '#222324',
    domain: 'affinity.serif.com',
    keywords: ['design', 'photo', 'publisher', 'vector']
  },

  // Communication
  'slack': {
    name: 'Slack',
    icon: 'slack',
    category: 'Communication',
    color: '#4A154B',
    domain: 'slack.com',
    keywords: ['messaging', 'team', 'chat', 'collaboration', 'work']
  },
  'discord': {
    name: 'Discord',
    icon: 'discord',
    category: 'Communication',
    color: '#5865F2',
    domain: 'discord.com',
    keywords: ['chat', 'gaming', 'voice', 'community']
  },
  'zoom': {
    name: 'Zoom',
    icon: 'zoom',
    category: 'Communication',
    color: '#2D8CFF',
    domain: 'zoom.us',
    keywords: ['video', 'meetings', 'conferencing', 'webinar']
  },
  'microsoft teams': {
    name: 'Microsoft Teams',
    icon: 'microsoftteams',
    category: 'Communication',
    color: '#6264A7',
    domain: 'teams.microsoft.com',
    keywords: ['chat', 'meetings', 'collaboration', 'microsoft']
  },
  'google meet': {
    name: 'Google Meet',
    icon: 'googlemeet',
    category: 'Communication',
    color: '#00897B',
    domain: 'meet.google.com',
    keywords: ['video', 'meetings', 'google', 'conferencing']
  },
  'webex': {
    name: 'Webex',
    icon: 'webex',
    category: 'Communication',
    color: '#000000',
    domain: 'webex.com',
    keywords: ['video', 'meetings', 'cisco', 'conferencing']
  },
  'telegram': {
    name: 'Telegram',
    icon: 'telegram',
    category: 'Communication',
    color: '#26A5E4',
    domain: 'telegram.org',
    keywords: ['messaging', 'chat', 'secure', 'cloud']
  },
  'whatsapp': {
    name: 'WhatsApp',
    icon: 'whatsapp',
    category: 'Communication',
    color: '#25D366',
    domain: 'whatsapp.com',
    keywords: ['messaging', 'chat', 'voice', 'video']
  },
  'skype': {
    name: 'Skype',
    icon: 'skype',
    category: 'Communication',
    color: '#00AFF0',
    domain: 'skype.com',
    keywords: ['video', 'voice', 'messaging', 'calls']
  },
  'loom': {
    name: 'Loom',
    icon: 'loom',
    category: 'Communication',
    color: '#625DF5',
    domain: 'loom.com',
    keywords: ['video', 'recording', 'screen capture', 'async']
  },
  'calendly': {
    name: 'Calendly',
    icon: 'calendly',
    category: 'Communication',
    color: '#006BFF',
    domain: 'calendly.com',
    keywords: ['scheduling', 'calendar', 'meetings', 'booking']
  },

  // Storage
  'dropbox': {
    name: 'Dropbox',
    icon: 'dropbox',
    category: 'Storage',
    color: '#0061FF',
    domain: 'dropbox.com',
    keywords: ['cloud', 'storage', 'files', 'sync', 'backup']
  },
  'google drive': {
    name: 'Google Drive',
    icon: 'googledrive',
    category: 'Storage',
    color: '#4285F4',
    domain: 'drive.google.com',
    keywords: ['cloud', 'storage', 'google', 'files', 'backup']
  },
  'icloud': {
    name: 'iCloud',
    icon: 'icloud',
    category: 'Storage',
    color: '#3693F3',
    domain: 'icloud.com',
    keywords: ['cloud', 'storage', 'apple', 'backup', 'sync']
  },
  'onedrive': {
    name: 'OneDrive',
    icon: 'microsoftonedrive',
    category: 'Storage',
    color: '#0078D4',
    domain: 'onedrive.com',
    keywords: ['cloud', 'storage', 'microsoft', 'files', 'backup']
  },
  'box': {
    name: 'Box',
    icon: 'box',
    category: 'Storage',
    color: '#0061D5',
    domain: 'box.com',
    keywords: ['cloud', 'storage', 'enterprise', 'files']
  },
  'mega': {
    name: 'MEGA',
    icon: 'mega',
    category: 'Storage',
    color: '#D9272E',
    domain: 'mega.io',
    keywords: ['cloud', 'storage', 'encrypted', 'files']
  },
  'pcloud': {
    name: 'pCloud',
    icon: 'pcloud',
    category: 'Storage',
    color: '#5BAFFF',
    domain: 'pcloud.com',
    keywords: ['cloud', 'storage', 'files', 'backup']
  },
  'backblaze': {
    name: 'Backblaze',
    icon: 'backblaze',
    category: 'Storage',
    color: '#E21E29',
    domain: 'backblaze.com',
    keywords: ['backup', 'cloud', 'storage', 'b2']
  },

  // Health & Fitness
  'peloton': {
    name: 'Peloton',
    icon: 'peloton',
    category: 'Health & Fitness',
    color: '#181A1C',
    domain: 'onepeloton.com',
    keywords: ['fitness', 'cycling', 'workout', 'exercise']
  },
  'strava': {
    name: 'Strava',
    icon: 'strava',
    category: 'Health & Fitness',
    color: '#FC4C02',
    domain: 'strava.com',
    keywords: ['fitness', 'running', 'cycling', 'tracking']
  },
  'myfitnesspal': {
    name: 'MyFitnessPal',
    icon: 'myfitnesspal',
    category: 'Health & Fitness',
    color: '#0073E6',
    domain: 'myfitnesspal.com',
    keywords: ['fitness', 'nutrition', 'calories', 'diet']
  },
  'headspace': {
    name: 'Headspace',
    icon: 'headspace',
    category: 'Health & Fitness',
    color: '#F47D31',
    domain: 'headspace.com',
    keywords: ['meditation', 'mindfulness', 'sleep', 'mental health']
  },
  'calm': {
    name: 'Calm',
    icon: 'calm',
    category: 'Health & Fitness',
    color: '#7FDBFF',
    domain: 'calm.com',
    keywords: ['meditation', 'sleep', 'relaxation', 'mental health']
  },
  'fitbit': {
    name: 'Fitbit',
    icon: 'fitbit',
    category: 'Health & Fitness',
    color: '#00B0B9',
    domain: 'fitbit.com',
    keywords: ['fitness', 'tracking', 'wearable', 'health']
  },
  'nike training club': {
    name: 'Nike Training Club',
    icon: 'nike',
    category: 'Health & Fitness',
    color: '#000000',
    domain: 'nike.com',
    keywords: ['fitness', 'workout', 'training', 'exercise']
  },
  'apple fitness+': {
    name: 'Apple Fitness+',
    icon: 'apple',
    category: 'Health & Fitness',
    color: '#000000',
    domain: 'apple.com/apple-fitness-plus',
    keywords: ['fitness', 'workout', 'apple', 'exercise']
  },

  // Gaming
  'xbox game pass': {
    name: 'Xbox Game Pass',
    icon: 'xbox',
    category: 'Gaming',
    color: '#107C10',
    domain: 'xbox.com',
    keywords: ['gaming', 'xbox', 'microsoft', 'games']
  },
  'playstation plus': {
    name: 'PlayStation Plus',
    icon: 'playstation',
    category: 'Gaming',
    color: '#003791',
    domain: 'playstation.com',
    keywords: ['gaming', 'playstation', 'sony', 'games']
  },
  'nintendo switch online': {
    name: 'Nintendo Switch Online',
    icon: 'nintendoswitch',
    category: 'Gaming',
    color: '#E60012',
    domain: 'nintendo.com',
    keywords: ['gaming', 'nintendo', 'switch', 'online']
  },
  'ea play': {
    name: 'EA Play',
    icon: 'ea',
    category: 'Gaming',
    color: '#000000',
    domain: 'ea.com',
    keywords: ['gaming', 'ea', 'games', 'subscription']
  },
  'ubisoft+': {
    name: 'Ubisoft+',
    icon: 'ubisoft',
    category: 'Gaming',
    color: '#000000',
    domain: 'ubisoft.com',
    keywords: ['gaming', 'ubisoft', 'games', 'subscription']
  },
  'humble bundle': {
    name: 'Humble Bundle',
    icon: 'humblebundle',
    category: 'Gaming',
    color: '#CC2929',
    domain: 'humblebundle.com',
    keywords: ['gaming', 'bundle', 'charity', 'games']
  },
  'geforce now': {
    name: 'GeForce NOW',
    icon: 'nvidia',
    category: 'Gaming',
    color: '#76B900',
    domain: 'nvidia.com',
    keywords: ['gaming', 'cloud gaming', 'nvidia', 'streaming']
  },
  'steam': {
    name: 'Steam',
    icon: 'steam',
    category: 'Gaming',
    color: '#000000',
    domain: 'store.steampowered.com',
    keywords: ['gaming', 'pc', 'games', 'store']
  },

  // News & Media
  'new york times': {
    name: 'New York Times',
    icon: 'nytimes',
    category: 'News & Media',
    color: '#000000',
    domain: 'nytimes.com',
    keywords: ['news', 'journalism', 'newspaper', 'media']
  },
  'washington post': {
    name: 'Washington Post',
    icon: 'washingtonpost',
    category: 'News & Media',
    color: '#000000',
    domain: 'washingtonpost.com',
    keywords: ['news', 'journalism', 'newspaper', 'media']
  },
  'wall street journal': {
    name: 'Wall Street Journal',
    icon: 'wsj',
    category: 'News & Media',
    color: '#000000',
    domain: 'wsj.com',
    keywords: ['news', 'finance', 'business', 'newspaper']
  },
  'the economist': {
    name: 'The Economist',
    icon: 'theeconomist',
    category: 'News & Media',
    color: '#E3120B',
    domain: 'economist.com',
    keywords: ['news', 'business', 'economics', 'magazine']
  },
  'medium': {
    name: 'Medium',
    icon: 'medium',
    category: 'News & Media',
    color: '#000000',
    domain: 'medium.com',
    keywords: ['blog', 'writing', 'articles', 'publication']
  },
  'substack': {
    name: 'Substack',
    icon: 'substack',
    category: 'News & Media',
    color: '#FF6719',
    domain: 'substack.com',
    keywords: ['newsletter', 'writing', 'journalism', 'subscription']
  },
  'the athletic': {
    name: 'The Athletic',
    icon: 'theathletic',
    category: 'News & Media',
    color: '#000000',
    domain: 'theathletic.com',
    keywords: ['sports', 'news', 'journalism', 'media']
  },
  'blinkist': {
    name: 'Blinkist',
    icon: 'blinkist',
    category: 'News & Media',
    color: '#059669',
    domain: 'blinkist.com',
    keywords: ['books', 'summaries', 'learning', 'reading']
  },

  // Education
  'skillshare': {
    name: 'Skillshare',
    icon: 'skillshare',
    category: 'Education',
    color: '#00FF84',
    domain: 'skillshare.com',
    keywords: ['learning', 'courses', 'creative', 'education']
  },
  'coursera': {
    name: 'Coursera',
    icon: 'coursera',
    category: 'Education',
    color: '#0056D2',
    domain: 'coursera.org',
    keywords: ['learning', 'courses', 'university', 'education']
  },
  'udemy': {
    name: 'Udemy',
    icon: 'udemy',
    category: 'Education',
    color: '#A435F0',
    domain: 'udemy.com',
    keywords: ['learning', 'courses', 'online', 'education']
  },
  'linkedin learning': {
    name: 'LinkedIn Learning',
    icon: 'linkedin',
    category: 'Education',
    color: '#0A66C2',
    domain: 'linkedin.com/learning',
    keywords: ['learning', 'courses', 'professional', 'career']
  },
  'masterclass': {
    name: 'MasterClass',
    icon: 'masterclass',
    category: 'Education',
    color: '#000000',
    domain: 'masterclass.com',
    keywords: ['learning', 'celebrity', 'courses', 'education']
  },
  'duolingo': {
    name: 'Duolingo',
    icon: 'duolingo',
    category: 'Education',
    color: '#58CC02',
    domain: 'duolingo.com',
    keywords: ['language', 'learning', 'education', 'app']
  },
  'codecademy': {
    name: 'Codecademy',
    icon: 'codecademy',
    category: 'Education',
    color: '#1F4056',
    domain: 'codecademy.com',
    keywords: ['coding', 'programming', 'learning', 'education']
  },
  'brilliant': {
    name: 'Brilliant',
    icon: 'brilliant',
    category: 'Education',
    color: '#000000',
    domain: 'brilliant.org',
    keywords: ['math', 'science', 'learning', 'education']
  },
  'pluralsight': {
    name: 'Pluralsight',
    icon: 'pluralsight',
    category: 'Education',
    color: '#F15B2A',
    domain: 'pluralsight.com',
    keywords: ['tech', 'learning', 'development', 'courses']
  },
  'datacamp': {
    name: 'DataCamp',
    icon: 'datacamp',
    category: 'Education',
    color: '#03EF62',
    domain: 'datacamp.com',
    keywords: ['data science', 'python', 'learning', 'courses']
  },

  // Business & Finance
  'quickbooks': {
    name: 'QuickBooks',
    icon: 'quickbooks',
    category: 'Business',
    color: '#2CA01C',
    domain: 'quickbooks.intuit.com',
    keywords: ['accounting', 'finance', 'business', 'invoicing']
  },
  'freshbooks': {
    name: 'FreshBooks',
    icon: 'freshbooks',
    category: 'Business',
    color: '#0075DD',
    domain: 'freshbooks.com',
    keywords: ['accounting', 'invoicing', 'business', 'finance']
  },
  'xero': {
    name: 'Xero',
    icon: 'xero',
    category: 'Business',
    color: '#13B5EA',
    domain: 'xero.com',
    keywords: ['accounting', 'finance', 'business', 'bookkeeping']
  },
  'stripe': {
    name: 'Stripe',
    icon: 'stripe',
    category: 'Business',
    color: '#635BFF',
    domain: 'stripe.com',
    keywords: ['payments', 'processing', 'business', 'ecommerce']
  },
  'square': {
    name: 'Square',
    icon: 'square',
    category: 'Business',
    color: '#3E4348',
    domain: 'squareup.com',
    keywords: ['payments', 'pos', 'business', 'processing']
  },
  'shopify': {
    name: 'Shopify',
    icon: 'shopify',
    category: 'Business',
    color: '#7AB55C',
    domain: 'shopify.com',
    keywords: ['ecommerce', 'store', 'selling', 'business']
  },
  'mailchimp': {
    name: 'Mailchimp',
    icon: 'mailchimp',
    category: 'Business',
    color: '#FFE01B',
    domain: 'mailchimp.com',
    keywords: ['email', 'marketing', 'newsletter', 'automation']
  },
  'hubspot': {
    name: 'HubSpot',
    icon: 'hubspot',
    category: 'Business',
    color: '#FF7A59',
    domain: 'hubspot.com',
    keywords: ['crm', 'marketing', 'sales', 'business']
  },
  'salesforce': {
    name: 'Salesforce',
    icon: 'salesforce',
    category: 'Business',
    color: '#00A1E0',
    domain: 'salesforce.com',
    keywords: ['crm', 'sales', 'business', 'enterprise']
  },
  'zendesk': {
    name: 'Zendesk',
    icon: 'zendesk',
    category: 'Business',
    color: '#03363D',
    domain: 'zendesk.com',
    keywords: ['support', 'customer service', 'helpdesk', 'tickets']
  },
  'intercom': {
    name: 'Intercom',
    icon: 'intercom',
    category: 'Business',
    color: '#6AFDEF',
    domain: 'intercom.com',
    keywords: ['messaging', 'support', 'chat', 'customer']
  },
  'zapier': {
    name: 'Zapier',
    icon: 'zapier',
    category: 'Business',
    color: '#FF4A00',
    domain: 'zapier.com',
    keywords: ['automation', 'integration', 'workflow', 'productivity']
  },
  'make': {
    name: 'Make (Integromat)',
    icon: 'make',
    category: 'Business',
    color: '#6D00CC',
    domain: 'make.com',
    keywords: ['automation', 'integration', 'workflow', 'no-code']
  },
  'notion ai': {
    name: 'Notion AI',
    icon: 'notion',
    category: 'Business',
    color: '#000000',
    domain: 'notion.so',
    keywords: ['ai', 'writing', 'productivity', 'notes']
  },

  // VPN & Security
  'nordvpn': {
    name: 'NordVPN',
    icon: 'nordvpn',
    category: 'Security',
    color: '#4687FF',
    domain: 'nordvpn.com',
    keywords: ['vpn', 'privacy', 'security', 'network']
  },
  'expressvpn': {
    name: 'ExpressVPN',
    icon: 'expressvpn',
    category: 'Security',
    color: '#DA3940',
    domain: 'expressvpn.com',
    keywords: ['vpn', 'privacy', 'security', 'network']
  },
  'surfshark': {
    name: 'Surfshark',
    icon: 'surfshark',
    category: 'Security',
    color: '#178BCC',
    domain: 'surfshark.com',
    keywords: ['vpn', 'privacy', 'security', 'network']
  },
  'protonvpn': {
    name: 'ProtonVPN',
    icon: 'protonvpn',
    category: 'Security',
    color: '#66DEB1',
    domain: 'protonvpn.com',
    keywords: ['vpn', 'privacy', 'security', 'encrypted']
  },
  'proton mail': {
    name: 'Proton Mail',
    icon: 'protonmail',
    category: 'Security',
    color: '#6D4AFF',
    domain: 'proton.me',
    keywords: ['email', 'privacy', 'encrypted', 'security']
  },
  'norton': {
    name: 'Norton',
    icon: 'norton',
    category: 'Security',
    color: '#FFE01B',
    domain: 'norton.com',
    keywords: ['antivirus', 'security', 'protection', 'malware']
  },
  'mcafee': {
    name: 'McAfee',
    icon: 'mcafee',
    category: 'Security',
    color: '#C01818',
    domain: 'mcafee.com',
    keywords: ['antivirus', 'security', 'protection', 'malware']
  }
}

/**
 * Category keywords for fallback detection
 */
export const categoryKeywords = {
  'Entertainment': ['streaming', 'movies', 'tv', 'shows', 'video', 'watch', 'anime', 'series', 'film'],
  'Music': ['music', 'audio', 'podcast', 'radio', 'songs', 'streaming', 'listen', 'audiobook'],
  'Productivity': ['notes', 'tasks', 'todo', 'organization', 'workspace', 'docs', 'documents', 'office'],
  'Development': ['code', 'coding', 'programming', 'developer', 'git', 'hosting', 'api', 'database', 'cloud'],
  'Design': ['design', 'creative', 'graphics', 'ui', 'ux', 'illustration', 'photo', 'video editing'],
  'Communication': ['chat', 'messaging', 'video call', 'meeting', 'voice', 'collaboration', 'team'],
  'Storage': ['cloud', 'storage', 'backup', 'sync', 'files', 'drive'],
  'Health & Fitness': ['fitness', 'health', 'workout', 'exercise', 'meditation', 'wellness', 'gym', 'nutrition'],
  'Gaming': ['gaming', 'games', 'xbox', 'playstation', 'nintendo', 'esports', 'game pass'],
  'News & Media': ['news', 'newspaper', 'magazine', 'journalism', 'media', 'articles', 'blog'],
  'Education': ['learning', 'courses', 'education', 'training', 'tutorial', 'certification', 'language'],
  'Business': ['business', 'accounting', 'crm', 'marketing', 'sales', 'ecommerce', 'invoicing'],
  'Security': ['vpn', 'antivirus', 'security', 'privacy', 'password', 'encrypted', 'protection']
}

/**
 * Search known services by name with fuzzy matching
 * @param {string} query - Search query
 * @param {number} limit - Max results to return
 * @returns {Array} Matching services
 */
export function searchServices(query, limit = 10) {
  if (!query || query.length < 2) return []
  
  const normalizedQuery = query.toLowerCase().trim()
  const results = []
  
  for (const [key, service] of Object.entries(knownServices)) {
    const name = service.name.toLowerCase()
    const keywords = service.keywords.join(' ').toLowerCase()
    
    // Exact match gets highest score
    if (name === normalizedQuery) {
      results.push({ ...service, key, score: 1.0 })
      continue
    }
    
    // Starts with query
    if (name.startsWith(normalizedQuery)) {
      results.push({ ...service, key, score: 0.9 })
      continue
    }
    
    // Contains query
    if (name.includes(normalizedQuery)) {
      results.push({ ...service, key, score: 0.7 })
      continue
    }
    
    // Key matches
    if (key.includes(normalizedQuery)) {
      results.push({ ...service, key, score: 0.6 })
      continue
    }
    
    // Keyword matches
    if (keywords.includes(normalizedQuery)) {
      results.push({ ...service, key, score: 0.4 })
      continue
    }
    
    // Fuzzy match - check if characters appear in order
    const fuzzyScore = fuzzyMatch(normalizedQuery, name)
    if (fuzzyScore > 0.3) {
      results.push({ ...service, key, score: fuzzyScore * 0.5 })
    }
  }
  
  // Sort by score and return top results
  return results
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
}

/**
 * Simple fuzzy matching algorithm
 * @param {string} needle - Search string
 * @param {string} haystack - String to search in
 * @returns {number} Match score between 0 and 1
 */
function fuzzyMatch(needle, haystack) {
  let needleIdx = 0
  let matches = 0
  
  for (let i = 0; i < haystack.length && needleIdx < needle.length; i++) {
    if (haystack[i] === needle[needleIdx]) {
      matches++
      needleIdx++
    }
  }
  
  if (needleIdx !== needle.length) return 0
  return matches / Math.max(needle.length, haystack.length)
}

/**
 * Detect category from service name and description using keywords
 * @param {string} serviceName - Service name
 * @param {string} description - Optional description
 * @returns {string|null} Detected category or null
 */
export function detectCategoryByKeywords(serviceName, description = '') {
  const text = `${serviceName} ${description}`.toLowerCase()
  
  let bestCategory = null
  let bestScore = 0
  
  for (const [category, keywords] of Object.entries(categoryKeywords)) {
    const matchCount = keywords.filter(kw => text.includes(kw)).length
    if (matchCount > bestScore) {
      bestScore = matchCount
      bestCategory = category
    }
  }
  
  return bestCategory
}

/**
 * Get service data by exact name match
 * @param {string} serviceName - Service name to lookup
 * @returns {Object|null} Service data or null
 */
export function getServiceByName(serviceName) {
  if (!serviceName) return null
  
  const normalized = serviceName.toLowerCase().trim()
  
  // Direct match
  if (knownServices[normalized]) {
    return { ...knownServices[normalized], key: normalized }
  }
  
  // Try matching against service names
  for (const [key, service] of Object.entries(knownServices)) {
    if (service.name.toLowerCase() === normalized) {
      return { ...service, key }
    }
  }
  
  return null
}

export default knownServices
