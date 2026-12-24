# FileSure Company Search

    npm install
    npm test        # search tests against public/companies.csv
    npm run dev     # start the app

## Usage
    const index = buildIndex(await loadCompanies());
    const { kind, results } = search(index, 'vasundhara chemicals');

`kind`: empty, too-generic, cin, name. `results` is complete and ordered; paginate in the UI.

## Ranking
CIN exact, partial, suggestion. Names: exact current, exact old, all words current,
all words old, typo current, typo old. Ties: fewer typos, fewer partial words,
suffix / "India" / spelling agreement, Active first, newest, CIN.

Every meaningful query word must match. Typos allowed: none up to 3 letters,
1 for 4-6, 2 for 7 or more. Correctly spelt words are never "corrected".
