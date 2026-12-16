ShePlaysUK
ShePlaysUK helps women and girls discover sports clubs, participation pathways and opportunities to watch women's sport across the United Kingdom.

Live website: sheplaysuk.co.uk
Current functionality
The directory currently focuses on women's football. Its central database is designed to support additional sports as the platform expands.
- Search clubs by name or county.
- Filter by league, county, age group, beginner friendliness and youth teams.
- Find nearby clubs using a UK postcode or outward postcode and a search radius.
- Sort results by league, name, location or distance (when a postcode search is active).
- Explore club locations on an interactive map with marker clustering.
- View club details, logos, grounds, websites and social links where available.
- Browse a responsive directory on desktop and mobile.
Technology
- HTML, CSS and vanilla JavaScript
- Leaflet and Leaflet.markercluster for interactive mapping
- OpenStreetMap map tiles
- Postcodes.io for postcode lookups
- Google Sheets as the master club database
- Python 3.12 (standard library) for data synchronisation
- GitHub Actions and GitHub Pages for automated deployment
Project structure
sheplaysuk.github.io/
├── .github/
│   └── workflows/
│       └── sync-clubs.yml
├── css/
│   └── style.css
├── data/
│   └── clubs.json
├── images/                 # Club logos and brand assets
├── js/
│   └── main.js
├── scripts/
│   └── sync_clubs.py
├── .gitignore
├── CNAME
├── index.html
└── README.md
This is the intended structure following repository housekeeping. Legacy databases should be backed up before removal. Local editor settings may also be present.
Database management
Google Sheets is the source of truth. Do not routinely edit data/clubs.json manually: the synchronisation script regenerates it from the published Clubs worksheet.
Spreadsheet columns
Column	Purpose
id	Unique positive whole-number club ID, across all sports
sport	Sport name
name	Club name
league	Current league
tier	Positive whole-number league tier; blank if unknown
validated	Yes to display; No or blank to hide
age_group	Age category
logo	Repository-relative image path or supported image URL
county	County or location label
stadium	Regular home ground
postcode	Ground postcode
latitude, longitude	Decimal coordinates for mapping and distance search
website, social_link	Public club links
beginner_friendly, youth_teams, join_method	Participation information
Keep IDs stable when updating club information. Use new, unique IDs for new clubs. Leave unknown information blank rather than guessing. Check ground details against reliable sources and update coordinates when a ground changes.

Only clubs explicitly marked Yes in validated appear in the directory. Unvalidated records remain in the generated JSON. Both the published CSV and deployed JSON are public: never store private contact details, credentials or other confidential information in them.
Data safeguards
The Python script checks required columns, duplicate IDs, missing club names, coordinate ranges, positive integer tiers and empty datasets. If an existing central database is present, it rejects updates that remove more than 10% of existing club IDs. It writes to a temporary file before replacing the JSON.

These checks protect data integrity; they do not independently verify that club information is factually correct.
Synchronisation and deployment
Google Sheets (published Clubs CSV)
    -> scripts/sync_clubs.py
    -> data/clubs.json
    -> GitHub Actions
    -> GitHub Pages
    -> sheplaysuk.co.uk
The Sync Clubs and Deploy Website workflow runs:
- Daily at 04:17 UTC (04:17 GMT / 05:17 BST), subject to GitHub scheduling delays.
- When changes are pushed to main.
- When manually triggered from the Actions tab.
The workflow generates and validates the JSON, commits database changes if necessary, prepares the static website files and deploys them to GitHub Pages.

For an urgent spreadsheet update, open the Actions tab, select Sync Clubs and Deploy Website, choose Run workflow on main, and wait for both jobs to succeed. Refresh the website afterwards. Published Google Sheets CSV updates may take a short time to propagate.
Local development
Clone the repository (if not already cloned):
git clone https://github.com/sheplaysuk/sheplaysuk.github.io.git
cd sheplaysuk.github.io
Start a local HTTP server from the repository root using Python:
python -m http.server 8000
Open http://localhost:8000/ in a browser. Use a local server rather than opening index.html directly, as browsers may restrict JSON requests from local files. Internet access is required for external mapping libraries, tiles and postcode lookups.

To regenerate the database locally, if needed:
python scripts/sync_clubs.py
python -m json.tool data/clubs.json
Publishing code changes
Pull the latest changes before editing, because automated database updates may have created new commits.
git pull --ff-only
After editing and testing, stage only the intended files, commit and push to the production repository's main branch. For a direct clone, the remote is normally origin; for a fork-based setup it may be upstream. Check with git remote -v.
git add README.md
git commit -m "Update project documentation"
git push origin main
The commands above illustrate a documentation-only change. Use the correct remote and file paths for other changes. Check both workflow jobs after pushing.
Regression testing
- Validated clubs appear; unvalidated clubs remain hidden.
- Club details, logos and links display correctly.
- Search, filters, sorting and pagination work.
- Map markers, clustering and overlapping locations work.
- Postcode and radius searches return expected results.
- Desktop and mobile layouts remain usable.
- Synchronisation and deployment complete successfully.
Development roadmap
- Multi-sport selection and sport-specific league filters.
- Tier-based league sorting.
- Sport-specific marker colours and a dynamic map legend.
- Additional sports and richer club profiles.
- Club submissions and verification processes.
- Spectator discovery, fixtures and participation pathways.
- Search engine optimisation and analytics.
These are planned improvements, not a statement that they are already implemented.
External services and privacy
Postcode searches send the entered postcode to Postcodes.io. Distances are approximate straight-line distances, not road or travel distances. Map tiles and external resources are provided by third parties. Club logos and other third-party branding remain subject to their respective owners' rights.