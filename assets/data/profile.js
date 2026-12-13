/* Who I am and what I have built, for everything a search engine or a no-JavaScript reader sees.

   scripts/build-pages.mjs reads this and assets/data/experience.js (work history) and writes the no-JavaScript
   fallback and search data in index.html, llms.txt and sitemap.xml. After any change:

     node scripts/build-pages.mjs
     node --test "tests/*.test.mjs"

   The Workshop and Quick view rooms keep their own copy of the project facts; tests/drift.test.mjs says where. */
window.JRM_PROFILE = {
  name: 'Joseph Rejo Mathew',
  alternateNames: ['Joseph R.M', 'Joseph R M', 'Joseph RM', 'Joseph Rejo M'],
  headline: 'Full-stack developer and AI/ML student',
  city: 'Bengaluru',
  gradYear: '2027',
  roles: ['Full-stack developer'],
  availability: 'Open to internships and full-time roles.',
  education: {
    school: 'RV College of Engineering',
    degree: 'B.E. in Artificial Intelligence and Machine Learning',
    start: 'Aug 2023',
    end: 'Jul 2027 (expected)',
    cgpa: '9.16/10'
  },
  coreStack: 'Next.js, Node.js, MongoDB and Cloudflare, with strong Java and SQL',
  skills: ['Next.js', 'Node.js', 'MongoDB', 'Cloudflare', 'Java', 'SQL', 'React', 'React Native', 'Express.js', 'Python', 'C', 'JavaScript', 'TypeScript', 'HTML', 'CSS', 'Flask', 'FastAPI', 'Spring Boot', 'SQLite', 'Firebase', 'AWS', 'Railway', 'Vercel', 'Git', 'Figma', 'MATLAB'],
  links: {
    email: 'joseph25rejo@gmail.com',
    linkedin: 'https://www.linkedin.com/in/joseph-r-m-12514229b',
    github: 'https://github.com/Joseph25Rejo',
    medium: 'https://medium.com/@joseph25rejo',
    instagram: 'https://www.instagram.com/joseph_r__m/',
    resume: 'assets/JOSEPH_FINAL_RESUME_2026.pdf'
  },
  portrait: 'assets/people/joseph.webp',
  recognition: [
    'Winner, WhiteHack 1.0 (with Hatch), July 2025',
    'Finalist, Mindscape Hackathon, July 2025',
    'Top five, Ctrl + Alt + Compete Hackathon, June 2025',
    'Patent application, ORION, filed March 2026',
    'Publication: AI-Driven Pathogen Profiling in Scientific Literature using NLP, January 2025'
  ],
  projects: [
    {
      slug: 'quarksfinance',
      name: 'QuarksFinance',
      kind: 'Algorithmic stock trading platform',
      line: 'An algorithmic stock trading platform that brings backtesting, live signals and sentiment into one place.',
      part: 'Integrated the yFinance API with a Flask and SQLite backend, with a React and Next.js frontend deployed on Vercel. Designed modular strategy pipelines for comparative backtesting.',
      features: ['Real-time market data through the yFinance API', 'Sentiment analysis alongside the price data', 'Backtesting of trading algorithms on historical market data', 'Live signals from the same strategy pipelines'],
      numbers: ['12 trading strategies benchmarked, including RSI, MACD and Bollinger Bands', 'About 1.3 s for a one-year backtest, over 74,000+ price records across 30 NIFTY stocks', 'About 420 ms average API response time for live price queries'],
      stack: ['Python', 'Flask', 'SQLite', 'React', 'Next.js', 'CPanel', 'Render', 'Vercel'],
      live: 'https://quarks-nu.vercel.app',
      repo: 'https://github.com/Joseph25Rejo/QuarksFinance',
      doc: '',
      image: { src: 'assets/projects/Quarks/quarks-finance-cover.webp', width: 1920, height: 1080 },
      arch: { src: 'assets/projects/Quarks/quarksfinance-arch.png', width: 1006, height: 858 }
    },
    {
      slug: 'hatch',
      name: 'Hatch',
      kind: 'Hackathon management platform',
      line: 'Runs the whole life of a hackathon in one platform: events, teams, submissions and judging. It won WhiteHack 1.0, a national online web development hackathon, in July 2025.',
      part: 'Delivered the full-stack platform with Flask and MongoDB across 5 workflows. Built Flask APIs and admin panels that cut manual coordination effort by 40%.',
      features: ['Event registration', 'Team formation', 'Project submissions', 'Evaluations and judging', 'Event management through admin panels'],
      numbers: ['13 pages and 24 REST API endpoints for registration, submissions, judging and results', 'A GitHub plagiarism check using MinHash, Locality-Sensitive Hashing and Jaccard similarity over 3-gram shingles'],
      stack: ['Next.js', 'TypeScript', 'Flask', 'MongoDB', 'Firebase Firestore', 'SQLite', 'CPanel'],
      live: 'https://hatch-iota.vercel.app/',
      repo: 'https://github.com/AdityaKaushik295/Hatch',
      doc: '',
      image: { src: 'assets/projects/hatch/hatch-cover.webp', width: 1920, height: 1080 },
      arch: { src: 'assets/projects/hatch/hatch-arch.png', width: 875, height: 370 }
    },
    {
      slug: 'parkngo',
      name: 'ParkNGo',
      kind: 'Smart parking with dynamic pricing',
      line: 'A smart parking platform covering booking, entry and exit, and billing, with prices that respond to demand.',
      part: 'Engineered the platform across React Native, Express.js, FastAPI and MongoDB, with Cloudinary integration. Implemented JWT authentication and role-based access control across 3 roles.',
      features: ['Real-time booking', 'QR-based entry and exit', 'Automated billing', 'Dynamic pricing with ML-based demand prediction', 'Role-based access for users, managers and owners'],
      numbers: ['60+ REST endpoints and 8 data models', 'A 6-state booking lifecycle, driven by signed QR-token entry and exit checks', 'Demand prediction with H3 indexing, with a fallback so a booking does not fail'],
      stack: ['React Native', 'Node.js', 'Express.js', 'FastAPI', 'MongoDB Atlas', 'Cloudinary', 'RazorPay', 'HuggingFace', 'Google Maps'],
      live: '',
      repo: 'https://github.com/Joseph25Rejo/ParknGo-appln',
      doc: '',
      image: { src: 'assets/projects/Parkngo/parkngo-cover.jpg', width: 1920, height: 1080 },
      arch: { src: 'assets/projects/Parkngo/parkngo-arch.png', width: 949, height: 726 }
    },
    {
      slug: 'orion',
      name: 'ORION',
      kind: 'Retail inventory and demand intelligence',
      line: 'A bidirectional retail intelligence system that links consumer consumption behaviour with inventory control in a closed feedback loop, through demand forecasting, depletion prediction, personalised recommendation, behavioural segmentation and anomaly detection.',
      part: 'Co-inventor on the patent application for ORION (India No. 202641030238), filed in March 2026 and published in the Patent Office Journal on 29 May 2026. Inventors: Somesh Nandi, B. Sathish Babu, Chirag H and Joseph Rejo Mathew.',
      features: ['Demand forecasting', 'Depletion prediction', 'Personalised recommendations', 'Behavioural segmentation', 'Anomaly detection', 'Role-specific alerts'],
      numbers: ['Patent application with 9 claims, filed and published, not yet granted'],
      stack: ['HTML', 'CSS', 'JavaScript', 'FastAPI', 'Kubernetes', 'Scikit-learn', 'Pandas', 'MongoDB'],
      live: '',
      repo: '',
      doc: './assets/CERTIFICATES/Patent_ORION.pdf#page=3',
      image: { src: 'assets/projects/ORION/orion-cover.png', width: 2968, height: 1618 },
      arch: { src: 'assets/projects/ORION/orion-arch.png', width: 1393, height: 715 }
    }
  ]
};
