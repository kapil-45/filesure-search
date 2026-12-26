I need to build this FileSure company search assignment. I've attached the actual CSV.
Inspect the dataset and the assignment requirements. Then give me:

Dataset structure and important fields.
Potential search edge cases, especially old names, typos, CIN and similar company names.
Recommended search implementation and why.
A practical project architecture using React, Vite and Tailwind CSS.
A concise implementation plan.

Don't write code yet. Avoid generic explanations. Base your recommendations on the actual CSV and focus on decisions that will affect implementation.

I'll start by profiling the actual CSV and checking whether the requirements came with it.

Your upload contains only companies.csv, not the assignment brief. Everything below is based on the data, so please paste the requirements before we code.

1. Dataset structure

600 rows, 7 columns. old_name is the only column with blanks.

Field	What's in it	Implementation effect
company_number	21-character CIN, all unique and well-formed	Primary key and React key
name	424 distinct values	Main search field, not an identifier
old_name	Filled in 90 rows (15%), one former name each	Second search field
state	10 states	Filter and disambiguator
incorporated	YYYY-MM-DD, 1985–2024	Disambiguator; keep as a string to avoid timezone shifts
status	Active 339, Amalgamated 91, Strike Off 85, Under Liquidation 85	Badge and filter
paid_up_capital_inr	₹2 lakh to ₹4.99 crore	Convert to a number; format with en-IN

In every row, the CIN's state code and year match state and incorporated. PTC (506) and PLC (94) match the "Private Limited" and "Limited" suffixes.

2. Search edge cases

Similar names are the biggest problem

308 rows share their exact current name with another row.
After removing "Private", "Limited" and "India", 517 rows collide, with up to 7 per name. "Manthan Logistics" returns 7.
Even name + state isn't unique, so every result needs its CIN visible.

Old names

In 30 rows, the old name is exactly another company's current name. For example, "Harbourly Electricals Private Limited" is a current company in Rajasthan and the former name of a Telangana company now called Manthan Logistics.
Show both, current match first, and label the other "Formerly …".
35 old names use "Pvt Ltd", while no current name does.

Typos and formatting

Likely inputs include Vasundhara for Vasundhra, Harborly for Harbourly and Manthan Logistcs.
Handle split words (blue peak, lotus field) and reversed order (logistics manthan).
20 rows contain (India) in brackets, while others have plain "India".
"India" can't be discarded entirely, since it separates otherwise similar names. Use it for ranking, not for exclusion.
A suffix-only query such as pvt ltd should prompt for more, not return nearly everything.

CIN

Accept lowercase, spaces and hyphens.
Any two CINs differ in at least 5 positions, so a one-character substitution can safely produce a "Did you mean" suggestion.
The last 6 digits are also unique, so they can work as a shortcut.
3. Recommended search

Use client-side search with a small custom ranker. At 61 KB and 600 rows, a backend or search service adds nothing.

I'd choose this over Fuse.js because the hard part here is ordering near-identical names predictably. The names also use a tiny vocabulary (37 words across current and old names, all at least 3 edits apart), so word-level typo matching is reliable.

Route the query first. If it looks like a CIN (L or U followed by a digit) or is 6 digits, search identifiers only. Otherwise, search names.

Name ranking, best first:

Exact current name
Exact old name
All query words match the current name (exact or prefix)
All query words match the old name
Typo match on the current name
Typo match on the old name
Typos: use Damerau-Levenshtein, allowing 0 edits for words up to 3 letters, 1 for 4–6 and 2 for 7 or more. Prefer the smallest distance.
Matching: every meaningful word must match. Also compare with spaces removed to catch split words.
Ties: suffix or "India" agreement, then Active status, then newest incorporation, then CIN. The Active and newest preferences are my product choice, so check them against the brief.
4. Architecture

React, Vite, Tailwind and TypeScript, with Papa Parse for the CSV and Vitest for tests.

text
public/companies.csv
src/
  data/loadCompanies.ts     parse, type, precompute search index
  search/normalize.ts       case, punctuation, suffixes
  search/cin.ts             detect, exact, prefix, suggestion
  search/fuzzy.ts           edit distance
  search/rank.ts            tiers and tie-breaks
  components/               SearchBar, Filters, ResultList,
                            ResultCard, CompanyDetail
  App.tsx
tests/search.test.ts
Keep search/ as plain TypeScript with no React, so it's easy to test.
Each result carries matchedOn and matchType, so the UI can explain why it appeared.
Keep the query and filters in the URL. No router or state library is needed.
Show the total count and paginate. A query like chemicals matches dozens of rows.
useDeferredValue should be enough for responsive typing.
5. Implementation plan
Confirm requirements: backend or API, detail page, filters, deployment and grading criteria.
Data layer: load, type and index the CSV, with loading and error states.
Search engine: build CIN routing, then exact and prefix matching, then typo matching.
Tests from real rows: the Harbourly collision, the 7 Manthan Logistics results, the typos above and a CIN with one wrong digit.
UI: search, results with CIN/state/status/year, "Formerly" label, filters and detail view.
Finish: empty states, keyboard access, mobile layout and a README explaining the ranking decisions.

Okay, let's start building the project now.
I think we should first complete the search functionality because that's the main part of this assignment.
Let's use React, Vite, TypeScript and Tailwind CSS. For reading the CSV, we can use Papa Parse.
I want the search to work properly for:

Company names
Previous company names
CIN numbers
Spelling mistakes
Partial names and different word orders

Also, make sure companies with similar names are not missed. CIN, state and status should be clearly available in the results.
Let's keep the search logic separate from the UI so it's easier to understand and test.
Please start by setting up the project and implementing the data loading and search functionality. Add some tests using the actual company data.
Don't build the UI yet. First make sure the search is working correctly.
Work on the actual project files and run the tests after implementation. If something fails, fix it before moving ahead.

I'll set up the project, build the data loading and search layer with no UI, and test it against your CSV.

The last failure is a real data case: one company is written "(India)" and another "India", and they are otherwise identical. Both should still be returned, with the spelling you typed ranked first.

Data loading and search are working and packaged in filesure-search.zip. All 51 tests pass against your CSV, and the typecheck and production build are clean. The only UI is a one-line placeholder.

text
src/data/      types, CSV parsing and validation, loading
src/search/    normalize, query, fuzzy, cin, search (ranking)
tests/         search.test.ts

What the tests cover

Every company is found by CIN and by current name, and every old name finds its company.
Similarly named companies all come back, including the 7 for "Manthan Logistics".
Reversed word order works for every company name.
Every single-letter deletion and adjacent swap in words of 5+ letters still finds the right companies.

Bugs the tests caught, now fixed

"Lotusfield" and "Limited" were treated as CINs because of how they start.
"Indrayani Packaging (India)" ranked below its "India" twin even when typed with brackets.

Behaviour to check against your brief

Extra words return nothing. manthan logistics mumbai gives 0 results because every meaningful word must match a name. State is better handled as a filter.
Short words get no typo tolerance. Words of 3 letters or fewer must be correct or the start of a word.
CIN guesses are labelled. A wrong digit returns cin-suggestion, so the UI can show "Did you mean" rather than present it as an exact match.
Active companies rank first among otherwise equal matches. This was my choice.

To run it, unzip, then npm install and npm test. The exhaustive typo test makes the run take about half a minute.

Next is the UI: search box, result cards with CIN, state and status, a "Formerly" label and pagination. If the assignment brief asks for a backend or specific filters, send it before we start that.

Filesure search
ZIP

The search functionality is ready. Now let's build the actual frontend.
I want the website to look like a professional company information platform, something that could actually be used by CAs, lawyers and business owners.
Keep the design clean and modern. Don't make it look like a college project or a generic admin dashboard.
Here is what I need:

A simple navbar with FileSure branding.
A heading and a prominent company search bar.
A short description explaining what users can search.
State and company status filters.
Show the total number of matching companies.
Display results with company name, CIN, state, incorporation date, status and paid-up capital.
Show previous company names with a clear "Formerly known as" label.
Highlight the matching search text where possible.
Add pagination so the results don't become too long.
Proper empty states when no results are found, including a useful suggestion to change the search.
A clear button to reset the search and filters.

Make it responsive for both laptop and mobile screens.
Use the existing search functionality. Don't rewrite the search engine unnecessarily.
Please keep the components organized and the code easy to understand. Use proper spacing, typography, subtle borders and a professional colour combination.
Also handle CSV loading errors properly.
Once done, run the production build and existing tests. Fix any issues you find.

Reading the frontend design guidelines.

I'll build the UI on top of the existing search, then run the tests, the build and a browser check.

The frontend is built on your existing search engine, which I didn't change. The typecheck, all 54 tests and the production build pass. To run the updated filesure-search.zip, use npm install and then npm run dev.

I also checked the built app in a browser at laptop (1280px) and mobile (375px) widths. Search, the state filter, the no-results state, reset, pagination and the CSV error screen with retry all worked, with no page errors or sideways scrolling. I visually inspected only the mobile screenshot, using fallback serif type for headings, so look over the laptop layout yourself.

All 11 items on your list are in. The design uses a navy header, white register-style result rows (not dashboard cards), a serif for headings and company names, and coloured status labels.

Choices you might want to change:

Before any search, all 600 companies are listed alphabetically, so the filters also work for browsing.
Pagination shows 10 results per page.
Close-spelling and CIN guesses carry a visible notice, so nobody mistakes them for an exact match. This matters for CAs and lawyers.

Not included: a company detail page, and search or filters saved in the URL (I had suggested this in the plan). If your brief asks for shareable searches, add the URL support before submitting.

Filesure search
ZIP

The project is ready. Now guide me step by step on how to run it on my Windows laptop.

Checking the Node version requirements for the tools.

I'll quickly confirm the minimum Node.js version the project needs, so your setup doesn't fail at install.

1. Install Node.js

Download the LTS Windows installer from nodejs.org and keep the default options. Then open a new PowerShell window and check:

powershell
node -v
npm -v

You need Node 22.12 or newer. If yours is older, install the current LTS.

2. Extract the project

Download filesure-search.zip, right-click it and choose Extract All. Don't run it from inside the zip.

3. Open the folder in a terminal

Open the extracted filesure-search folder in File Explorer, click the address bar, type powershell and press Enter. Run dir; you should see package.json.

4. Install dependencies
powershell
npm install

You need internet for this, and only the first time.

5. Start the app
powershell
npm run dev

Open the address it prints, usually http://localhost:5173. Keep the terminal open while using the app, and press Ctrl + C to stop it. Don't open index.html by double-clicking, as the app won't run that way.

6. Check that it works
Search for	Expected
Manthan Logistics	Several similar companies, including renamed ones
harborly electricals	Close-spelling notice
U16488TG1997PTC100685	Exactly one company
zzzzzz	"No companies found"
7. Before submitting
powershell
npm test
npm run build
npm run preview

The tests should show 54 passed. preview serves the production build at the address it prints, usually http://localhost:4173.

If something fails
Problem	Fix
"running scripts is disabled on this system"	Use npm.cmd install and npm.cmd run dev, or use Command Prompt instead of PowerShell
"node is not recognized"	Close all terminals and reopen; if it persists, reinstall Node.js
"Could not read package.json"	You're in the wrong folder; repeat step 3
A different port appears	5173 is busy; use the address shown

If you hit any other error, paste the full terminal output here.

I tested the search and company name search is working fine, even with wrong spelling. But when I search using CIN number, it only works with the exact number. If I enter half of the CIN or make a small mistake in it, it shows no results.
Can you improve this? I want CIN search to work with partially typed numbers and small mistakes also. If the exact CIN is entered, it should show that company first. Also make sure it doesn't show unrelated companies.
Please keep the existing company name search working. After making changes, test everything and fix any issues.

I'll reproduce the failures first, then fix them and run the full test suite.

CIN search now works with partial numbers and small mistakes. All 64 tests pass, including the company name tests, and the production build succeeds.

You type	What happens
The exact CIN	Only that company
Part of it (U16488TG19, 16488TG, 100685)	Companies whose CIN contains it
A small mistake (U16488TG1998)	Closest match, with a notice
A shared fragment (TG1997)	All 4 companies that contain it

I tested one wrong character at every position of both the first 11 characters and the full CIN, for all 600 companies. The intended company was never missed, and no search returned more than 2 results.

To avoid unrelated results, there are limits:

Under 8 characters: the fragment must be exact.
8 to 13 characters: one mistake is allowed.
14 or more: up to two are allowed.
Fragments without a leading L or U: include at least 4 digits, or they are treated as a company name.

To update on your laptop

Stop the running app with Ctrl + C.
Download the new filesure-search.zip and extract it to a new folder.
Open PowerShell in that folder and run:
powershell
npm install
npm run dev

Then try the examples in the table. npm test now takes about two minutes because of the extra CIN checks.

Filesure search
ZIP

I want to improve the UI of my project. Currently, the design doesn't match the actual FileSure website.
Please visit https://careers.filesure.in/ and carefully check its design, colours, fonts, layout, spacing and overall style.
Now redesign my company search website so it feels like an actual FileSure product.
I want:

Modern, clean and professional UI.
Colours and design style matching the actual FileSure website.
Good typography and proper spacing.
A beautiful and simple search bar that stands out.
Company results should look clean and easy to read.
Filters should be simple and well organised.
Nice hover effects and subtle animations.
Responsive design for mobile and desktop.
A polished empty search state and no-results screen.

Don't just copy the careers website layout. Make a company search page that follows the same branding and design style.
Most importantly, keep all my existing search functionality working, including company name search, spelling mistakes, partial CIN and incorrect CIN search.
I want the final result to look like a real product made by FileSure, not a generic dashboard or college project.
After completing it, run all tests and the production build. Fix any issues you find.

Planning how to fetch the careers page.

I'll look at the FileSure careers site first, so the redesign follows its real branding.

The page text loaded but not its styling, so I'll check the logo and product screenshots for the real colours and type.

I've redesigned the search page using FileSure's listed colours, but I can't promise it matches the real site. I could only read the careers page as text, so its fonts, spacing and layout are unverified.

What changed

Branding: midnight blue, light blue and a warm brown accent, with a two-part headline and the tagline "Instant access to business intelligence" from the careers page.
Search: a large rounded search bar with three clickable example searches underneath.
Results: separate cards with clearer hierarchy, a gentle hover lift and a short fade-in (motion is off for users who prefer reduced motion).
Filters and empty states: simpler rounded controls, and a no-results screen with a "Start a new search" button.

The search logic is unchanged. All 64 tests and the production build pass. In the browser, name, misspelt, partial CIN, wrong CIN, filter and pagination checks worked at laptop and mobile widths, with no sideways scrolling. I visually reviewed the laptop screenshot only, with web fonts turned off.

To get an exact match, send me a screenshot of careers.filesure.in. I can then correct the colours, type and spacing against it.

The logo is currently a text wordmark. If you're allowed to use the official logo, send me the file and I'll add it.

To run it, extract the new filesure-search.zip into a new folder, then npm install and npm run dev.

Filesure search
ZIP

It's not matching the actual company UI, i liked this text style but is total different theme and color from company. i shared with u the original theme of the company's sites in a screenshot. apply this purple theme and black footer.

I'll take the colours straight from your screenshot, keep the text style you liked, and switch to the purple theme with a black footer.

I've applied the purple theme and black footer, using colours sampled from your screenshot. The blue and brown I used before came from a brand directory and were wrong.

Kept: the text style, including the two-line headline with the italic second line.
Theme: purple buttons, highlights and focus ring, dark navy text and a soft lavender hero.
From the company site: the rounded stats bar, the orange small-caps label, squarer buttons and the header with its divider.
Footer: black, with the purple wordmark, tagline and FileSure links. I left out the copyright and company CIN line, so your assignment doesn't pose as an official site.

The search logic is unchanged. All 64 tests and the production build pass, and the search checks in the browser worked at laptop and mobile widths.

One visible difference remains: the logo. The header and footer show "FILESURE" as plain text, without the icon beside it. If you have permission to use the official logo file, upload it and I'll add it.

To run it, extract the new filesure-search.zip into a new folder, then run npm install and npm run dev.

Filesure search
ZIP