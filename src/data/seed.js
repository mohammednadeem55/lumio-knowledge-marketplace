import { BRAND } from '../brand'
export const CATEGORIES = ['Marketing', 'Productivity', 'Business', 'Startups', 'Engineering']

// Demo accounts (password: demo1234). Passwords are hashed even in this prototype.
export const DEMO_USERS = [
  { id: 'u_buyer', name: 'Jordan Reyes', email: 'jordan@example.com', role: 'buyer', hash: '86934377dbbefed24bace59f3c9b33908c666fb96ed0cba819a9a0e96f50ddd6' },
  { id: 'u_avery', name: 'Avery Lin', email: 'avery@example.com', role: 'creator', hash: '6df370df19b236ff145f01a760f8e064536ee0eddf944b00cdbb86b931c4cf1d' },
]

export const CREATORS = {
  u_mara: { id: 'u_mara', name: 'Mara Voss', bio: 'Growth marketer. Ten years writing outbound for B2B teams.' },
  u_dev: { id: 'u_dev', name: 'Dev Okafor', bio: 'Staff engineer who documents what he automates.' },
  u_lena: { id: 'u_lena', name: 'Lena Hart', bio: 'Pricing consultant for early-stage software companies.' },
  u_avery: { id: 'u_avery', name: 'Avery Lin', bio: 'Independent consultant helping freelancers charge what they are worth.' },
}

export const TYPES = {
  text: { label: 'Text', hint: `Write the content directly in ${BRAND.name}.` },
  link: { label: 'Link', hint: 'Share a protected link, such as a template or document.' },
  audio: { label: 'Audio', hint: 'Share a talk or recording by link, or upload an audio file.' },
  video: { label: 'Video', hint: 'Share a video by URL (YouTube, Vimeo or a direct .mp4).' },
  files: { label: 'Files', hint: 'Upload downloadable files.' },
}

export const FILE_LIMITS = { count: 5, each: 1_500_000, total: 3_000_000 }

const sampleFile = (name, text) => ({
  name,
  size: text.length,
  type: 'text/plain',
  data: `data:text/plain;base64,${btoa(text)}`,
})

export const PRICE_LIMITS = { min: 1, max: 500, currency: 'USD' }
export const PLATFORM_FEE = 0.1

const day = 86_400_000
const ago = (n) => Date.now() - n * day

const RAW = [
  {
    id: 'l_cold-email',
    type: 'text',
    sellerId: 'u_mara',
    title: 'The Cold Email Playbook',
    category: 'Marketing',
    price: 12,
    status: 'published',
    sales: 148,
    createdAt: ago(40),
    teaser:
      'Most cold emails fail in the first line. This guide covers the three-sentence structure that lifted one team from a 2% to an 11% reply rate, starting with how to choose who to write to.',
    body: `Start with the list, not the copy. A tight list of 200 people who share one problem will out-reply a list of 5,000 every time. Define the problem in one sentence, then find people who have publicly said they have it.\n\nThe first sentence earns the second. Reference something specific and recent: a post, a launch, a hire. Never compliment in general terms. The goal is to prove you wrote this for one person.\n\nThe second sentence states the problem you solve, in their words. The third makes a small, low-effort ask. "Worth a look?" beats "Can we schedule 30 minutes?" by a wide margin.\n\nFollow up twice, three days apart, adding one new piece of value each time. Stop after the third message.`,
  },
  {
    id: 'l_notion-crm',
    type: 'link',
    url: 'https://example.com/templates/lightweight-crm',
    sellerId: 'u_dev',
    title: 'A Lightweight CRM in Notion',
    category: 'Productivity',
    price: 8,
    status: 'published',
    sales: 96,
    createdAt: ago(31),
    teaser:
      'Set up a CRM that your team will actually keep updated: five properties, two views, and one weekly review that takes ten minutes.',
    body: `Most CRMs fail because they ask for too much. Limit every contact to five properties: stage, owner, next step, next step date, and source.\n\nBuild two views only. A board grouped by stage for the daily pipeline, and a table filtered to "next step date is before today" for the overdue list.\n\nThe weekly review is a single question for each overdue row: do we still want this deal? If yes, set a date. If no, archive it.`,
  },
  {
    id: 'l_pricing-saas',
    type: 'text',
    sellerId: 'u_lena',
    title: 'Pricing Your First SaaS Product',
    category: 'Business',
    price: 19,
    status: 'published',
    sales: 212,
    createdAt: ago(24),
    teaser:
      'A practical walkthrough of value-based pricing for software with fewer than 100 customers, including the five interview questions that surface willingness to pay.',
    body: `Cost-plus pricing leaves money on the table. Price against the value the customer receives, then check the result against the alternatives they would otherwise use.\n\nRun five customer interviews before you set a price. Ask what they do today, what it costs them in time or money, what they have already tried, what a good outcome is worth, and what they would expect to pay.\n\nTier on the dimension that tracks value, such as seats, projects or volume, not on features. Three tiers are enough. Make the middle one the obvious choice.`,
  },
  {
    id: 'l_founder-talk',
    type: 'audio',
    url: 'https://example.com/talks/pricing-interview',
    sellerId: 'u_lena',
    title: 'Talk: Raising Prices Without Losing Customers',
    category: 'Business',
    price: 14,
    status: 'published',
    sales: 33,
    createdAt: ago(12),
    teaser:
      'A 40-minute recorded talk on how three software companies raised prices by 20 to 40 percent, what they said to existing customers, and what churn actually did.',
    body: 'Chapters: 00:00 Why prices stay too low. 11:30 The announcement email. 24:00 Handling pushback. 34:00 Q and A.',
  },
  {
    id: 'l_seed-decks',
    type: 'video',
    url: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
    sellerId: 'u_mara',
    title: 'Seed Deck Teardown: Ten Decks That Raised',
    category: 'Startups',
    price: 15,
    status: 'published',
    sales: 74,
    createdAt: ago(17),
    teaser:
      'What ten successful seed decks have in common: slide order, the one metric on the traction slide, and how long each spent on the market.',
    body: `Nine of the ten decks opened with the problem in a single sentence and showed the product by slide four. None spent more than one slide on market size.\n\nThe traction slide always carried exactly one headline number, usually month-over-month growth, with a chart behind it. The ask sat on the final slide with a stated use of funds.\n\nThe weakest decks buried the team at the end. The strongest put one line about founder-market fit on the second slide.`,
  },
  {
    id: 'l_python-automation',
    type: 'files',
    files: [
      sampleFile('file_organiser.py', "import shutil, pathlib\n# Moves files into dated folders. Starter script.\n"),
      sampleFile('config.json', '{\n  "watch": "~/Downloads"\n}\n'),
    ],
    sellerId: 'u_dev',
    title: 'Weekend Python Automation Projects',
    category: 'Engineering',
    price: 9,
    status: 'published',
    sales: 61,
    createdAt: ago(9),
    teaser:
      'Four small scripts that pay for themselves: a file organiser, a report emailer, a price watcher and a backup tool. Each can be built in an afternoon.',
    body: `Keep every script to one file and one job. Read configuration from a small JSON file so you can change behaviour without editing code.\n\nThe file organiser watches a folder and moves items into dated subfolders. The report emailer runs a query on a schedule and sends the result as a table.\n\nSchedule with cron or Task Scheduler. Log to a file, and send yourself a message only when something fails.`,
  },
  {
    id: 'l_rate-guide',
    type: 'text',
    sellerId: 'u_avery',
    title: 'Setting Your Freelance Rate',
    category: 'Business',
    price: 6,
    status: 'published',
    sales: 42,
    createdAt: ago(4),
    teaser:
      'A simple formula for an hourly or project rate that covers tax, downtime and the work nobody pays for, with a worked example.',
    body: `Start with the income you want after tax. Add business costs and the days you will not bill: holidays, sickness, admin and sales.\n\nDivide the total by the hours you can realistically bill. Most freelancers bill 50 to 60 percent of their working hours.\n\nQuote projects, not hours, once you know how long similar work takes. Add a buffer of 20 percent for revisions.`,
  },
  {
    id: 'l_landing-teardown',
    type: 'text',
    sellerId: 'u_avery',
    title: 'Landing Page Teardown',
    category: 'Marketing',
    price: 9,
    status: 'draft',
    sales: 0,
    createdAt: ago(1),
    teaser: '',
    body: 'Notes on the six sections every landing page needs.',
  },
]

const VIEWS = {
  'l_cold-email': 2310,
  'l_notion-crm': 1480,
  'l_pricing-saas': 3120,
  'l_founder-talk': 690,
  'l_seed-decks': 1260,
  'l_python-automation': 980,
  'l_rate-guide': 1260,
  'l_landing-teardown': 0,
}

export const SEED = RAW.map((l) => ({ ...l, views: VIEWS[l.id] ?? 0 }))

const review = (id, listingId, author, rating, text, daysAgo) => ({
  id, listingId, author, authorId: null, rating, text, verified: true, at: ago(daysAgo),
})

export const SEED_REVIEWS = [
  review('r1', 'l_cold-email', 'Priya N.', 5, 'The list-first advice alone changed our reply rate. Short, specific and immediately usable.', 21),
  review('r2', 'l_cold-email', 'Marcus T.', 4, 'Great structure. I would have liked a couple more example emails.', 14),
  review('r3', 'l_pricing-saas', 'Elena G.', 5, 'The interview questions were gold. We raised prices the same week.', 18),
  review('r4', 'l_pricing-saas', 'Tom H.', 5, 'Clear, practical, and no fluff.', 9),
  review('r5', 'l_pricing-saas', 'Aisha K.', 4, 'Solid framework for a small customer base.', 5),
  review('r6', 'l_notion-crm', 'Sven L.', 4, 'Simple setup, and the weekly review habit actually stuck.', 12),
  review('r7', 'l_seed-decks', 'Dana R.', 5, 'Seeing the slide order side by side was worth the price.', 8),
  review('r8', 'l_python-automation', 'Chen W.', 4, 'Good starter scripts. Easy to adapt.', 6),
  review('r9', 'l_rate-guide', 'Noah B.', 5, 'Finally a rate formula that accounts for unpaid time.', 3),
  review('r10', 'l_founder-talk', 'Imani O.', 5, 'The announcement email section is worth the whole talk.', 4),
]

// Historical sales for the demo creator so analytics have something to show.
// Sales per day, oldest to newest (the last entry is today).
const DAILY_SALES = [1, 2, 0, 1, 3, 1, 0, 2, 1, 0, 2, 3, 1, 1]
export const SEED_ORDERS = DAILY_SALES.flatMap((n, d) =>
  Array.from({ length: n }, (_, k) => ({
    id: `ZZ-SEED${d}${k}`,
    userId: 'u_seed',
    listingId: 'l_rate-guide',
    title: 'Setting Your Freelance Rate',
    price: 6,
    listPrice: 6,
    at: Date.now() - (DAILY_SALES.length - 1 - d) * day - (k + 1) * 3_600_000,
  })),
)

export const SEED_COUPONS = [
  { id: 'c1', listingId: 'l_rate-guide', code: 'WELCOME20', percent: 20, active: true },
]

export const COUPON_PERCENTS = [10, 20, 30, 50]
